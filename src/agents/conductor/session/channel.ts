import type { Graph, Workspace } from '../../../shared/contracts/document.ts'
import type { Language, Library, ServerEvent, SessionState, SpokenLine, View } from '../../../shared/contracts/session.ts'
import { createId } from '../../../platform/tasks/names.ts'

type Listener = (event: ServerEvent) => void

const REMEMBERED_LINES = 60
const SENTENCE_END = /(?<=[.?!।])\s+/

export type Draft = { text: string; view?: View | null }

/** Short lines are heard sooner and are easier to read. Only the first one moves the camera. */
const bySentence = ({ text, view = null }: Draft): Required<Draft>[] =>
  text.split(SENTENCE_END).filter((sentence) => sentence !== '').map((sentence, index) => ({ text: sentence, view: index === 0 ? view : null }))

/** Holds what every open browser should see and hear, and tells them when it changes. */
export const createChannel = (initial: { graph: Graph; workspace: Workspace; rate: number; questionsLeft: number }) => {
  const listeners = new Set<Listener>()
  const lines = new Map<string, SpokenLine>()
  let latest: SpokenLine[] = []
  let graph = initial.graph
  let library: Library = { forms: [], documents: [] }
  let state: SessionState = {
    workspace: initial.workspace, preview: null, share: null, question: null, questionsLeft: initial.questionsLeft, report: null,
    view: { mode: 'package' }, activity: { conductor: 'idle', analyst: 'idle', editor: 'idle' },
    read: { sources: [], forms: [] }, heard: null, rate: initial.rate, busy: false,
  }

  const send = (event: ServerEvent): void => listeners.forEach((listener) => listener(event))

  return {
    state: () => state,
    graph: () => graph,
    library: () => library,
    hasListeners: () => listeners.size > 0,
    line: (id: string) => lines.get(id),

    update: (patch: Partial<SessionState>): void => {
      state = { ...state, ...patch }
      send({ type: 'state', state })
    },
    setGraph: (next: Graph): void => {
      graph = next
      send({ type: 'graph', graph })
    },
    setLibrary: (next: Library): void => {
      library = next
      send({ type: 'library', library })
    },
    /** Each sentence is spoken in turn, and may move the camera when its turn comes. */
    say: (language: Language, drafts: readonly Draft[]): SpokenLine[] => {
      latest = drafts.flatMap(bySentence).map(({ text, view }) => ({ id: createId(), text, language, view }))
      latest.forEach((line) => lines.set(line.id, line))
      for (const id of [...lines.keys()].slice(0, -REMEMBERED_LINES)) lines.delete(id)
      send({ type: 'say', lines: latest })
      return latest
    },
    latest: () => latest,
    listen: (listener: Listener): (() => void) => {
      listener({ type: 'library', library })
      listener({ type: 'graph', graph })
      listener({ type: 'state', state })
      // Someone who comes back in the middle of a question hears it again.
      if (state.preview || state.share || state.question) listener({ type: 'say', lines: latest })
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export type Channel = ReturnType<typeof createChannel>
