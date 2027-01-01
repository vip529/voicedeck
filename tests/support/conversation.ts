import { createAnalyst } from '../../src/agents/analyst/handlers.ts'
import { createOutage } from '../../src/agents/conductor/outage/index.ts'
import { createVoice } from '../../src/agents/conductor/session/voice.ts'
import { createVigil } from '../../src/platform/awake.ts'
import { createSession } from '../../src/agents/conductor/session/index.ts'
import { createEditor } from '../../src/agents/editor/handlers.ts'
import { readConfig } from '../../src/platform/config.ts'
import type { Llm } from '../../src/platform/llm/index.ts'
import type { Speech } from '../../src/platform/speech/deepgram.ts'
import type { TaskClient } from '../../src/platform/tasks/client.ts'
import { PACKAGES } from '../../src/shared/constants/packages.ts'
import type { Graph } from '../../src/shared/contracts/document.ts'
import type { SessionState, SpokenLine } from '../../src/shared/contracts/session.ts'
import { type TaskInput, type TaskKind, TASKS } from '../../src/shared/contracts/task.ts'
import { scriptedLlm } from './scripted-llm.ts'
import { createWorld, quiet } from './world.ts'

const mute: Speech = { hear: async () => ({ text: '', language: 'en', other: null }), speak: async () => new Uint8Array() }

export type Seen = { state: SessionState; graph: Graph; lines: SpokenLine[] }

/** A whole conversation on one machine: real agents, a scripted model, and no sound. `llm` takes another model to understand what is said. */
export const startConversation = async (llm: Llm = scriptedLlm) => {
  const { store } = await createWorld()
  const handlers = { ...createAnalyst({ store, llm: scriptedLlm, about: PACKAGES.school.about }), ...createEditor(store) }
  const tasks: TaskClient = {
    run: async (kind, input, onProgress = quiet) => {
      const handler = handlers[kind] as (input: TaskInput<TaskKind>, report: typeof onProgress) => Promise<unknown>
      return TASKS[kind].output.parse(await handler(input, onProgress)) as never
    },
  }
  const session = await createSession({ id: 'school', store, tasks, llm, speech: mute, voice: createVoice(mute), vigil: createVigil(1), outage: await createOutage(store, null), config: readConfig({}) })
  const seen: Partial<Seen> = {}
  session.listen((event) => {
    if (event.type === 'state') seen.state = event.state
    if (event.type === 'graph') seen.graph = event.graph
    if (event.type === 'say') seen.lines = event.lines
  })
  const now = (): Seen => {
    const { state, graph, lines = [] } = seen
    if (!state || !graph) throw new Error('Nothing was sent yet.')
    return { state, graph, lines }
  }
  const spoken = (): string => now().lines.map(({ text }) => text).join(' ')
  return { store, session, now, spoken, say: async (...sentences: string[]) => { for (const sentence of sentences) await session.tell(sentence) } }
}
