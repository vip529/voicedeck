import { readConfig } from '../platform/config.ts'
import { createStore } from '../platform/store/index.ts'
import { packageStore } from '../platform/store/scoped.ts'
import { writeJson } from '../platform/store/json.ts'
import { EMPTY_GRAPH, EMPTY_WORKSPACE } from '../platform/store/state.ts'
import { MEDIA_TYPES } from '../shared/constants/media.ts'
import { EXTENSIONS, FILES, FOLDERS } from '../shared/constants/paths.ts'
import { FAMILY } from './data/family.ts'
import { FORMS } from './data/forms.ts'
import { SOURCES, UPDATED_ADDRESS_PROOF } from './data/sources.ts'
import { renderForm } from './render/form.ts'
import { renderSource } from './render/source.ts'

const SWAP_FLAG = '--new-address-proof'

const store = packageStore(await createStore(readConfig()), 'school')
const swap = process.argv.includes(SWAP_FLAG)

if (!swap) {
  await Promise.all([writeJson(store, FILES.graph, EMPTY_GRAPH), writeJson(store, FILES.workspace, EMPTY_WORKSPACE)])
  for (const form of FORMS) {
    const bytes = await renderForm(form, FAMILY.school.name)
    await store.write(`${FOLDERS.forms}/${form.id}${EXTENSIONS.pdf}`, bytes, MEDIA_TYPES.pdf)
  }
}
for (const source of swap ? [UPDATED_ADDRESS_PROOF] : SOURCES) {
  await store.write(`${FOLDERS.documents}/${source.id}${EXTENSIONS.pdf}`, await renderSource(source), MEDIA_TYPES.pdf)
}
