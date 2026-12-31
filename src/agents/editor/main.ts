import { readConfig } from '../../platform/config.ts'
import { createStore } from '../../platform/store/index.ts'
import { serveBell } from '../../platform/tasks/bell.ts'
import { createWorker } from '../../platform/tasks/worker.ts'
import { createEditor } from './handlers.ts'

const config = readConfig()
const store = await createStore(config)
const worker = createWorker('editor', createEditor(store), store, config)

serveBell(config.PORT, worker.ring)
await worker.check()
