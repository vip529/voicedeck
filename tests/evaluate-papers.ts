import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAnalyst } from '../src/agents/analyst/handlers.ts'
import { createEditor } from '../src/agents/editor/handlers.ts'
import { loadConfig } from '../src/platform/config.ts'
import { createLlm } from '../src/platform/llm/index.ts'
import { createDiskStore } from '../src/platform/store/disk.ts'
import { loadGraph } from '../src/platform/store/state.ts'
import { MEDIA_TYPES } from '../src/shared/constants/media.ts'
import { PACKAGES } from '../src/shared/constants/packages.ts'
import { FOLDERS } from '../src/shared/constants/paths.ts'
import { FILE_KINDS, FOLDER_OF } from '../src/shared/constants/uploads.ts'
import { quiet } from './support/world.ts'
import type { PaperSet } from './support/papers/types.ts'
import { isPaperSetId, PAPER_SET_IDS, PAPER_SETS, renderPapers } from './support/papers/index.ts'

const LAST_PART = /([^.]+?)\[\d+\]$/

/** Reads one of the test sets with the real model, and prints every box for a person to judge. */
const setId = process.argv[2]
if (!isPaperSetId(setId)) throw new Error(`Name one of the test sets: ${PAPER_SET_IDS.join(', ')}`)
const folder = await mkdtemp(join(tmpdir(), 'voicedeck-papers-'))
const store = createDiskStore(folder)
const papers = await renderPapers(PAPER_SETS[setId])
for (const kind of FILE_KINDS) for (const [name, bytes] of papers[kind]) await store.write(`${FOLDER_OF[kind]}/${name}`, bytes, MEDIA_TYPES.pdf)

const started = Date.now()
const { changeSet } = await createAnalyst({ store, llm: await createLlm(loadConfig()), about: PACKAGES.own.about }).complete({}, quiet)
const { fields, facts, forms } = await loadGraph(store)
console.log(`Read in ${((Date.now() - started) / 1000).toFixed(1)} s. Left out: ${forms.map(({ id, leftOut }) => `${id} ${leftOut}`).join(', ')}`)
for (const field of fields) {
  const { state, value } = changeSet.changes.find(({ fieldId }) => fieldId === field.id)?.to ?? { state: 'empty', value: '' }
  console.log(`${field.formId.padEnd(20)} ${field.section} / ${field.label}  [${[field.factId, field.part, field.need].join(' ')}]  ${state}: ${value}`)
}
await createEditor(store).apply(changeSet, quiet)
console.log(`Filled forms are in ${join(folder, FOLDERS.completed)}`)
const { answers } = PAPER_SETS[setId] as PaperSet
if (answers) {
  const boxes = fields.map((field) => {
    const right = answers[field.formId]?.[field.pdfName.match(LAST_PART)?.[1] ?? ''] ?? ''
    const written = changeSet.changes.find(({ fieldId }) => fieldId === field.id)?.to.value ?? ''
    return { field, right, written }
  })
  const wrong = boxes.filter(({ right, written }) => written !== '' && written !== right)
  const empty = boxes.filter(({ right, written }) => written === '' && right !== '')
  console.log(`${boxes.length} boxes, ${boxes.filter(({ right, written }) => right !== '' && right === written).length} right, ${wrong.length} wrong, ${empty.length} left empty that the documents answer`)
  for (const { field, right, written } of [...wrong, ...empty]) console.log(`  ${field.pdfName}: "${written}" instead of "${right}"`)
}
const used = new Set(fields.map(({ factId }) => factId))
console.log(`Not used:\n${facts.filter(({ id }) => !used.has(id)).map(({ id, candidates }) => `  ${id} = ${candidates.map(({ value }) => value).join(' / ')}`).join('\n')}`)
