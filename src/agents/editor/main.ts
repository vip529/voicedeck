import { loadConfig } from '../../platform/config.ts'
import { createStore } from '../../platform/store/index.ts'
import { storeAt } from '../../platform/store/desks.ts'
import { serveBell } from '../../platform/tasks/bell.ts'
import { createWorker } from '../../platform/tasks/worker.ts'
import { createEditor } from './handlers.ts'

const config = loadConfig()
const store = await createStore(config)
const worker = createWorker('editor', (place) => createEditor(storeAt(store, place)), store, config)

serveBell(config.PORT, worker.ring)
await worker.check()
