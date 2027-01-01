import { loadConfig } from '../../platform/config.ts'
import { createExamples } from '../../platform/examples.ts'
import { createLlm } from '../../platform/llm/index.ts'
import { createStore } from '../../platform/store/index.ts'
import { serveBell } from '../../platform/tasks/bell.ts'
import { createAnalystWorker } from './worker.ts'

const config = loadConfig()
const [store, llm] = await Promise.all([createStore(config), createLlm(config)])
const worker = createAnalystWorker({ store, llm, config, exampleShas: await createExamples(config).shas() })

serveBell(config.PORT, worker.ring)
await worker.check()
