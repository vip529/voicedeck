import type { Config } from '../../platform/config.ts'
import type { Llm } from '../../platform/llm/index.ts'
import { storeAt } from '../../platform/store/desks.ts'
import type { FileStore } from '../../platform/store/types.ts'
import { createWorker } from '../../platform/tasks/worker.ts'
import { PACKAGES } from '../../shared/constants/packages.ts'
import { createAnalyst } from './handlers.ts'
import { createReadings } from './read/readings.ts'

type Parts = { store: FileStore; llm: Llm; config: Config; exampleShas: ReadonlySet<string> }

/** Papers that nobody can change are as ready as the ones that come with the code. */
export const createAnalystWorker = ({ store, llm, config, exampleShas }: Parts) => createWorker('analyst', (place) => {
  const { about, editable } = PACKAGES[place.packageId]
  const readings = createReadings(store, place.packageId, ({ sha }) => !editable || exampleShas.has(sha))
  return createAnalyst({ store: storeAt(store, place), llm, about, readings })
}, store, config)
