import { FOLDERS } from '../../shared/constants/paths.ts'
import {
  type KindsFor, type Progress, type Result, ResultSchema, type TaskInput, type TaskOutput, TASKS, type Task, TaskSchema, type WorkerName,
} from '../../shared/contracts/task.ts'
import { createVigil } from '../awake.ts'
import type { Config } from '../config.ts'
import { OutOfUsage } from '../llm/out-of-usage.ts'
import { readJson, writeJson } from '../store/json.ts'
import type { Place } from '../store/desks.ts'
import type { FileStore } from '../store/types.ts'
import { resultPath, taskIdFor, taskPath, timeOfId } from './names.ts'

export type Report = (progress: Progress) => void
export type Handlers<W extends WorkerName> = {
  [K in KindsFor<W>]: (input: TaskInput<K>, report: Report) => Promise<TaskOutput<K>>
}
type AnyHandler = (input: unknown, report: Report) => Promise<unknown>

/** Tasks for one desk are done one after another. Desks do not wait for each other. */
export const createWorker = <W extends WorkerName>(agent: W, handlersAt: (place: Place) => Handlers<W>, store: FileStore, config: Config) => {
  const taken = new Set<string>()
  const lanes = new Map<string, Promise<void>>()
  const vigil = createVigil(config.AWAKE_MINUTES)
  let running: Promise<void> | null = null
  let again = false
  let timer: NodeJS.Timeout | undefined

  const perform = async (task: Task): Promise<void> => {
    const { id } = task
    const progress: Progress[] = []
    let writing = Promise.resolve()
    let latest: Result | null = null
    /** Each write takes Box a moment, so steps that come quicker than that are written together. */
    const save = (patch: Partial<Result>): Promise<void> => {
      const isWaiting = latest !== null
      latest = { taskId: id, status: 'working', progress: [...progress], output: null, error: null, outOfUsage: null, finishedAt: null, ...patch }
      if (!isWaiting) {
        writing = writing.then(() => {
          const result = latest
          latest = null
          return writeJson(store, resultPath(id), result)
        })
      }
      return writing
    }
    const finish = (patch: Partial<Result>) => save({ ...patch, finishedAt: new Date().toISOString() })
    const report: Report = (step) => {
      progress.push(step)
      save({}).catch((error: unknown) => console.warn('Progress was not saved:', error))
    }
    const started = Date.now()
    try {
      const handlers = handlersAt(task)
      const isKnown = (kind: string): kind is Extract<KindsFor<W>, string> => Object.hasOwn(handlers, kind)
      if (!isKnown(task.kind)) throw new Error(`${agent} cannot do "${task.kind}".`)
      const handler = handlers[task.kind] as AnyHandler
      const output = await handler(TASKS[task.kind].input.parse(task.input), report)
      await finish({ status: 'done', output })
    } catch (error) {
      console.error(`${task.kind} ${id} failed:`, error)
      await finish({
        status: 'failed', error: error instanceof Error ? error.message : String(error),
        outOfUsage: error instanceof OutOfUsage ? { resumesAt: error.resumesAt, outOfMoney: error.outOfMoney } : null,
      })
    }
    console.log(`${task.kind} ${id} took ${Date.now() - started} ms`)
  }

  /** A result marked "working" belongs to a worker that died, so the task is done again. */
  const isFinished = async (id: string, resultPaths: Set<string>): Promise<boolean> => {
    if (!resultPaths.has(resultPath(id))) return false
    const result = await readJson(store, resultPath(id), ResultSchema)
    return result !== null && result.status !== 'working'
  }

  const queue = (task: Task): void => {
    const lane = `${task.desk}/${task.packageId}`
    const work = (lanes.get(lane) ?? Promise.resolve()).then(() => perform(task))
      .catch((error: unknown) => console.error(`The result of ${task.id} was not saved:`, error))
      .finally(() => { if (lanes.get(lane) === work) lanes.delete(lane) })
    lanes.set(lane, work)
  }

  const sweep = async (): Promise<void> => {
    const [tasks, done] = await Promise.all([store.list(FOLDERS.tasks), store.list(FOLDERS.results)])
    // Nobody waits for an older task any more.
    const oldest = Date.now() - config.TASK_TIMEOUT_MS
    const ids = tasks.map((file) => taskIdFor(file.name, agent)).filter((id): id is string => id !== null && !taken.has(id) && timeOfId(id) > oldest).sort()
    if (ids.length === 0) return
    const results = new Set(done.map((file) => file.path))
    for (const id of ids) {
      const task = (await isFinished(id, results)) ? null : await readJson(store, taskPath(id, agent), TaskSchema)
      taken.add(id)
      if (task) queue(task)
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
          timer = setTimeout(() => void check(), config.POLL_MS).unref()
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
