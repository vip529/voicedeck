import { readConfig } from '../../platform/config.ts'
import { createLlm } from '../../platform/llm/index.ts'
import { createStore } from '../../platform/store/index.ts'
import { forEveryPackage, packageStore } from '../../platform/store/scoped.ts'
import { serveBell } from '../../platform/tasks/bell.ts'
import { createWorker } from '../../platform/tasks/worker.ts'
import { PACKAGES } from '../../shared/constants/packages.ts'
import { createAnalyst } from './handlers.ts'

const config = readConfig()
const store = await createStore(config)
const llm = await createLlm(config)
const worker = createWorker('analyst', forEveryPackage((id) => createAnalyst(packageStore(store, id), llm, PACKAGES[id].about)), store, config)

serveBell(config.PORT, worker.ring)
await worker.check()
