import type { WorkerName } from '../../shared/contracts/task.ts'
import { EXTENSIONS, FOLDERS } from '../../shared/constants/paths.ts'

const ID_WIDTH = 14
let last = 0

/** Sorts by time, and never repeats within one process. */
export const createId = (): string => {
  last = Math.max(Date.now(), last + 1)
  return `${last.toString().padStart(ID_WIDTH, '0')}-${Math.random().toString(36).slice(2, 7)}`
}

/** When it was made, in milliseconds. */
export const timeOfId = (id: string): number => Number(id.slice(0, ID_WIDTH))

const suffix = (agent: WorkerName): string => `.${agent}${EXTENSIONS.json}`

export const taskPath = (id: string, agent: WorkerName): string => `${FOLDERS.tasks}/${id}${suffix(agent)}`
export const resultPath = (id: string): string => `${FOLDERS.results}/${id}${EXTENSIONS.json}`

export const taskIdFor = (name: string, agent: WorkerName): string | null =>
  name.endsWith(suffix(agent)) ? name.slice(0, -suffix(agent).length) : null
