import type { PackageId } from '../../shared/constants/packages.ts'
import { FOLDERS } from '../../shared/constants/paths.ts'
import { type Progress, ResultSchema, type TaskInput, type TaskKind, type TaskOutput, TASKS, type WorkerName } from '../../shared/contracts/task.ts'
import type { Config } from '../config.ts'
import { request, sleep } from '../http.ts'
import { OutOfUsage } from '../llm/out-of-usage.ts'
import { readJson, writeJson } from '../store/json.ts'
import type { FileStore } from '../store/types.ts'
import { createId, resultPath, taskPath } from './names.ts'

const RING_TIMEOUT_MS = 10_000

export type TaskClient = {
  run: <K extends TaskKind>(kind: K, input: TaskInput<K>, onProgress?: (progress: Progress) => void) => Promise<TaskOutput<K>>
}

/** `store` is the whole Box folder. Tasks of every package wait in one place, so one bell is enough. */
export const createTaskClient = (store: FileStore, config: Config, packageId: PackageId): TaskClient => {
  const bells: Record<WorkerName, string> = { analyst: config.ANALYST_BELL, editor: config.EDITOR_BELL }

  /** The bell carries no data. It only wakes the Sprite so that it looks in Box now. */
  const ring = async (agent: WorkerName): Promise<void> => {
    try {
      await request(bells[agent], { method: 'POST', timeoutMs: RING_TIMEOUT_MS })
    } catch (error) {
      console.warn(`Could not ring ${agent}:`, error instanceof Error ? error.message : error)
    }
  }

  const run: TaskClient['run'] = async (kind, input, onProgress) => {
    const { agent, output } = TASKS[kind]
    const id = createId()
    const path = resultPath(id)
    const awake = ring(agent)
    await writeJson(store, taskPath(id, agent), { id, packageId, kind, createdAt: new Date().toISOString(), input })
    await awake
    void ring(agent)

    const deadline = Date.now() + config.TASK_TIMEOUT_MS
    let seen = 0
    let sha = ''
    while (Date.now() < deadline) {
      const file = (await store.list(FOLDERS.results)).find((item) => item.path === path)
      const result = file && file.sha !== sha ? await readJson(store, path, ResultSchema) : null
      if (file && result) {
        sha = file.sha
        result.progress.slice(seen).forEach((step) => onProgress?.(step))
        seen = result.progress.length
        if (result.outOfUsage) throw new OutOfUsage(result.outOfUsage.resumesAt)
        if (result.status === 'failed') throw new Error(result.error ?? `${kind} failed`)
        if (result.status === 'done') return output.parse(result.output) as TaskOutput<typeof kind>
      }
      await sleep(config.POLL_MS)
    }
    throw new Error(`${agent} did not finish ${kind} in time.`)
  }

  return { run }
}
