import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAnalyst } from '../../src/agents/analyst/handlers.ts'
import { createEditor } from '../../src/agents/editor/handlers.ts'
import { createDiskStore } from '../../src/platform/store/disk.ts'
import { packageStore } from '../../src/platform/store/scoped.ts'
import type { FileStore } from '../../src/platform/store/types.ts'
import { FORMS } from '../../src/samples/data/forms.ts'
import { SOURCES } from '../../src/samples/data/sources.ts'
import { renderForm } from '../../src/samples/render/form.ts'
import { renderSource } from '../../src/samples/render/source.ts'
import { PACKAGES } from '../../src/shared/constants/packages.ts'
import { MEDIA_TYPES } from '../../src/shared/constants/media.ts'
import type { SourceSpec } from '../../src/samples/types.ts'
import { gradedLlm } from './graded-llm.ts'

export const putSource = async (store: FileStore, source: SourceSpec): Promise<void> => {
  await store.write(`documents/${source.id}.pdf`, await renderSource(source), MEDIA_TYPES.pdf)
}

export const createWorld = async (root?: FileStore) => {
  const store = root ? packageStore(root, 'school') : createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-')))
  for (const form of FORMS) await store.write(`forms/${form.id}.pdf`, await renderForm(form, 'School'), MEDIA_TYPES.pdf)
  for (const source of SOURCES) await putSource(store, source)
  return { store, analyst: createAnalyst({ store, llm: gradedLlm, about: PACKAGES.school.about }), editor: createEditor(store) }
}

export const quiet = (): void => undefined
