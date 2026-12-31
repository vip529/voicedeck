import { readConfig } from '../../platform/config.ts'
import { createLlm } from '../../platform/llm/index.ts'
import { createStore } from '../../platform/store/index.ts'
import { serveBell } from '../../platform/tasks/bell.ts'
import { createWorker } from '../../platform/tasks/worker.ts'
import { createAnalyst } from './handlers.ts'

const config = readConfig()
const store = await createStore(config)
const worker = createWorker('analyst', createAnalyst(store, await createLlm(config)), store, config)

serveBell(config.PORT, worker.ring)
await worker.check()
