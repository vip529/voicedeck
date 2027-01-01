import { FIELD_NEEDS, FIELD_PARTS, OWNER_OF } from '../../../shared/constants/domain.ts'
import type { Field, Form } from '../../../shared/contracts/document.ts'
import { idFromName } from '../../../shared/utils/files.ts'
import { factId } from '../../../shared/utils/facts.ts'
import { inParts } from '../../../shared/utils/lists.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { openPdf, type PdfField, readForm as readBoxes, readLines, readPageSizes, readTitle } from '../../../platform/pdf/read.ts'
import type { StoredFile } from '../../../platform/store/types.ts'
import { describeForm, type FormBox, FormReadingSchema, READ_FORM } from '../prompts/read-form.ts'
import { describePage, PageReadingSchema, READ_PAGE } from '../prompts/read-page.ts'
import { describeBoxes, isUnclear, titleOf } from './layout.ts'
import { sketchPage } from './sketch.ts'

type Meaning = Omit<Field, 'id' | 'formId' | 'pdfName' | 'page' | 'rect' | 'factId'>
type Box = FormBox & { field: PdfField }
type Read = readonly (readonly [name: string, meaning: Meaning])[]

const [ASK] = FIELD_NEEDS
const [WHOLE] = FIELD_PARTS

/** A long form is read in parts at the same time, which is faster and loses nothing. A box on a drawn page needs a longer answer. */
const BOXES_AT_ONCE = { labels: 24, page: 12 } as const

const sameRow = (box: Box, before: Box): boolean => box.field.rect.y === before.field.rect.y

export const readForm = async (llm: Llm, about: string, file: StoredFile, bytes: Uint8Array): Promise<{ form: Form; fields: Field[] }> => {
  const document = openPdf(bytes)
  const lines = readLines(document)
  const pages = readPageSizes(document)
  const { fields: pdfFields, leftOut } = readBoxes(document)
  const formId = idFromName(file.name)
  const title = titleOf(lines, readTitle(document), formId)
  const boxes = describeBoxes(pdfFields, lines).flatMap((box, index): Box[] => {
    const field = pdfFields[index]
    return field ? [{ ...box, field }] : []
  })

  /** Boxes with clear labels need only those labels. */
  const readLabels = async (part: readonly Box[]): Promise<Read> => {
    const { fields } = await llm.ask({ system: `${READ_FORM}\n${about}`, schema: FormReadingSchema, effort: 'smart', prompt: describeForm(title, part) })
    return part.flatMap(({ name, label, section }) => {
      const read = fields.find((field) => field.name === name)
      return read ? [[name, { ...read, label, section, part: WHOLE, need: ASK }] as const] : []
    })
  }

  /** On a page with tables and columns the whole page is needed to tell what a box is for. */
  const readPage = async (part: readonly Box[], sketch: string): Promise<Read> => {
    const { fields } = await llm.ask({
      system: `${READ_PAGE}\n${about}`, schema: PageReadingSchema, effort: 'smart', prompt: describePage(title, sketch, part.map(({ name }) => name)),
    })
    return fields.map(({ name, ...meaning }) => [name, meaning] as const)
  }

  const byPage = Map.groupBy(boxes, ({ field }) => field.page)
  const unclear = [...byPage.keys()].filter((page) => byPage.get(page)?.some((box) => isUnclear(box, box.field)))
  const plain = boxes.filter(({ field }) => !unclear.includes(field.page))
  const readings = await Promise.all([
    ...inParts(plain, BOXES_AT_ONCE.labels).map(readLabels),
    ...unclear.flatMap((page) => {
      const own = byPage.get(page) ?? []
      const size = pages[page]
      if (!size) return []
      const sketch = sketchPage(lines.filter((line) => line.page === page), own.map(({ name, field }) => ({ name, rect: field.rect })), size)
      return inParts(own, BOXES_AT_ONCE.page, sameRow).map((part) => readPage(part, sketch))
    }),
  ])
  const meanings = new Map(readings.flat())

  const fields = boxes.map(({ name: boxName, label, section, field: { name, page, rect, kind } }): Field => {
    const id = `${formId}:${name}`
    const read = meanings.get(boxName)
    // Two boxes nobody understands are not the same question, so each one is named after itself.
    const unnamed = !read || (read.attribute === 'other' && read.detail === '')
    const attribute = kind === 'signature' ? 'signature' : read?.attribute ?? 'other'
    const owner = OWNER_OF[attribute] ?? read?.entity ?? 'other'
    const meaning: Meaning = {
      variant: 'none', purpose: 'general', label, section, part: WHOLE, need: ASK, ...read,
      entity: owner, attribute, detail: unnamed ? id : read.detail,
    }
    return { ...meaning, id, formId, pdfName: name, page, rect, factId: factId(meaning) }
  })
  return { form: { id: formId, title, path: file.path, sha: file.sha, pages, leftOut }, fields }
}
