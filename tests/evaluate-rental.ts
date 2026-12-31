import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAnalyst } from '../src/agents/analyst/handlers.ts'
import { readConfig } from '../src/platform/config.ts'
import { createLlm } from '../src/platform/llm/index.ts'
import { createDiskStore } from '../src/platform/store/disk.ts'
import { loadGraph } from '../src/platform/store/state.ts'
import { MEDIA_TYPES } from '../src/shared/constants/media.ts'
import { PACKAGES } from '../src/shared/constants/packages.ts'
import { FILE_KINDS, FOLDER_OF } from '../src/shared/constants/uploads.ts'
import { quiet } from './support/world.ts'
import { renderRental } from './support/rental.ts'

/** Reads papers that have nothing to do with a school with the real model, and prints every box for a person to judge. */
const store = createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-rental-')))
const papers = await renderRental()
for (const kind of FILE_KINDS) for (const [name, bytes] of papers[kind]) await store.write(`${FOLDER_OF[kind]}/${name}`, bytes, MEDIA_TYPES.pdf)

const started = Date.now()
const { changeSet } = await createAnalyst(store, await createLlm(readConfig()), PACKAGES.own.about).complete({}, quiet)
const { fields, facts, forms } = await loadGraph(store)
console.log(`Read in ${((Date.now() - started) / 1000).toFixed(1)} s. Left out: ${forms.map(({ id, leftOut }) => `${id} ${leftOut}`).join(', ')}`)
for (const field of fields) {
  const { state, value } = changeSet.changes.find(({ fieldId }) => fieldId === field.id)?.to ?? { state: 'empty', value: '' }
  console.log(`${field.formId.padEnd(20)} ${field.section} / ${field.label}  [${field.factId}]  ${state}: ${value}`)
}
const used = new Set(fields.map(({ factId }) => factId))
console.log(`Not used:\n${facts.filter(({ id }) => !used.has(id)).map(({ id, candidates }) => `  ${id} = ${candidates.map(({ value }) => value).join(' / ')}`).join('\n')}`)
