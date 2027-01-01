import type { Finding } from '../../../shared/graph/facts.ts'
import type { Source } from '../../../shared/contracts/document.ts'
import { idFromName } from '../../../shared/utils/files.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { openPdf, readLines, readPageSizes, type TextLine } from '../../../platform/pdf/read.ts'
import type { StoredFile } from '../../../platform/store/types.ts'
import { describeSource, READ_SOURCE, SourceReadingSchema } from '../prompts/read-source.ts'
import { titleOf } from './layout.ts'

const ROW_TOLERANCE = 3

type Row = readonly TextLine[]

const plain = (text: string): string => text.replace(/\s+/g, ' ')
const textOf = (row: Row): string => plain(row.map(({ text }) => text).join(' '))

/** Models sometimes name the line before or after, and running text can break a value over two lines. */
const locate = (rows: readonly Row[], line: number, value: string): { row: Row; found: TextLine } | null => {
  const wanted = plain(value)
  const nearest = rows.map((row, index) => ({ row, index })).sort((a, b) => Math.abs(a.index - line) - Math.abs(b.index - line))
  for (const { row } of nearest) {
    const found = row.find(({ text }) => plain(text).includes(wanted))
    if (found) return { row, found }
  }
  for (const { row, index } of nearest) {
    const [found] = row
    const both = [...row, ...rows[index + 1] ?? []]
    if (found && textOf(both).includes(wanted)) return { row: both, found }
  }
  return null
}

export const readSource = async (llm: Llm, about: string, file: StoredFile, bytes: Uint8Array): Promise<{ source: Source; findings: Finding[] }> => {
  const document = openPdf(bytes)
  const lines = readLines(document)
  // A label and its value sit side by side, so the model sees them as one row.
  const rows = lines.map((line) => lines
    .filter((other) => other.page === line.page && Math.abs(other.rect.y + other.rect.height - line.rect.y - line.rect.height) < ROW_TOLERANCE)
    .sort((a, b) => a.rect.x - b.rect.x))
  const unique = rows.filter((row, index) => rows.findIndex((other) => other[0] === row[0]) === index)
  const reading = await llm.ask({
    system: `${READ_SOURCE}\n${about}`, schema: SourceReadingSchema, effort: 'smart',
    prompt: describeSource(file.name, unique.map((row) => row.map((line) => line.text).join('  |  '))),
  })
  const source: Source = {
    id: idFromName(file.name), title: titleOf(lines, '', reading.title), path: file.path, sha: file.sha, date: reading.date, pages: readPageSizes(document),
  }
  const findings = reading.facts.flatMap(({ line, value, ...key }) => {
    // A value that is not in the document was made up, so it is dropped.
    const place = locate(unique, line, value)
    if (!place) return []
    // Something that is not on the list and has no name could be anything.
    if (key.attribute === 'other' && key.detail === '') return []
    const evidence = {
      documentId: source.id, documentName: source.title, documentDate: source.date,
      page: place.found.page, rect: place.found.rect, quote: place.row.map((item) => item.text).join(' '),
    }
    return [{ ...key, value, evidence }]
  })
  return { source, findings }
}
