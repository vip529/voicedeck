import type { PackageId } from '../../shared/constants/packages.ts'
import { FOLDERS } from '../../shared/constants/paths.ts'
import {
  type KindsFor, type Progress, type Result, ResultSchema, type TaskInput, type TaskOutput, TASKS, TaskSchema, type WorkerName,
} from '../../shared/contracts/task.ts'
import { createVigil } from '../awake.ts'
import type { Config } from '../config.ts'
import { OutOfUsage } from '../llm/out-of-usage.ts'
import { readJson, writeJson } from '../store/json.ts'
import type { FileStore } from '../store/types.ts'
import { resultPath, taskIdFor, taskPath } from './names.ts'

export type Report = (progress: Progress) => void
export type Handlers<W extends WorkerName> = {
  [K in KindsFor<W>]: (input: TaskInput<K>, report: Report) => Promise<TaskOutput<K>>
}
type AnyHandler = (input: unknown, report: Report) => Promise<unknown>

export const createWorker = <W extends WorkerName>(agent: W, packages: Record<PackageId, Handlers<W>>, store: FileStore, config: Config) => {
  const finished = new Set<string>()
  const vigil = createVigil(config.AWAKE_MINUTES)
  let running: Promise<void> | null = null
  let again = false
  let timer: NodeJS.Timeout | undefined

  const perform = async (id: string): Promise<void> => {
    const task = await readJson(store, taskPath(id, agent), TaskSchema)
    if (!task) return
    const progress: Progress[] = []
    let writing = Promise.resolve()
    const save = (patch: Partial<Result>): Promise<void> => {
      const result: Result = { taskId: id, status: 'working', progress: [...progress], output: null, error: null, outOfUsage: null, finishedAt: null, ...patch }
      writing = writing.then(() => writeJson(store, resultPath(id), result))
      return writing
    }
    const finish = (patch: Partial<Result>) => save({ ...patch, finishedAt: new Date().toISOString() })
    const report: Report = (step) => {
      progress.push(step)
      save({}).catch((error: unknown) => console.warn('Progress was not saved:', error))
    }
    const started = Date.now()
    try {
      const handlers = packages[task.packageId]
      const isKnown = (kind: string): kind is Extract<KindsFor<W>, string> => Object.hasOwn(handlers, kind)
      if (!isKnown(task.kind)) throw new Error(`${agent} cannot do "${task.kind}".`)
      const handler = handlers[task.kind] as AnyHandler
      const output = await handler(TASKS[task.kind].input.parse(task.input), report)
      await finish({ status: 'done', output })
    } catch (error) {
      console.error(`${task.kind} ${id} failed:`, error)
      await finish({
        status: 'failed', error: error instanceof Error ? error.message : String(error),
        outOfUsage: error instanceof OutOfUsage ? { resumesAt: error.resumesAt } : null,
      })
    }
    console.log(`${task.kind} ${id} took ${Date.now() - started} ms`)
  }

  /** A result marked "working" belongs to a worker that died, so the task is done again. */
  const isFinished = async (id: string, resultPaths: Set<string>): Promise<boolean> => {
    if (finished.has(id)) return true
    if (!resultPaths.has(resultPath(id))) return false
    const result = await readJson(store, resultPath(id), ResultSchema)
    return result !== null && result.status !== 'working'
  }

  const sweep = async (): Promise<void> => {
    const [tasks, done] = await Promise.all([store.list(FOLDERS.tasks), store.list(FOLDERS.results)])
    const ids = tasks.map((file) => taskIdFor(file.name, agent)).filter((id): id is string => id !== null && !finished.has(id)).sort()
    if (ids.length === 0) return
    const results = new Set(done.map((file) => file.path))
    for (const id of ids) {
      if (!(await isFinished(id, results))) await perform(id)
      finished.add(id)
    }
  }

  const check = (): Promise<void> => {
    if (running) {
      again = true
      return running
    }
    clearTimeout(timer)
    running = sweep()
      .catch((error: unknown) => console.error('Could not check for tasks:', error))
      .finally(() => {
        running = null
        if (again) {
          again = false
          void check()
        } else if (vigil.isAwake()) {
          timer = setTimeout(() => void check(), config.POLL_MS)
        }
      })
    return running
  }

  const ring = (): void => {
    vigil.extend()
    void check()
  }

  return { ring, check }
}
