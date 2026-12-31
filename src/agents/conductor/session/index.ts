import { FILES } from '../../../shared/constants/paths.ts'
import { type Language, PreferencesSchema, type SpokenLine, type View } from '../../../shared/contracts/session.ts'
import { openQuestions } from '../../../shared/graph/facts.ts'
import { createVigil } from '../../../platform/awake.ts'
import type { Config } from '../../../platform/config.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import type { Speech } from '../../../platform/speech/deepgram.ts'
import { readJson, writeJson } from '../../../platform/store/json.ts'
import { loadGraph, loadWorkspace } from '../../../platform/store/state.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import type { TaskClient } from '../../../platform/tasks/client.ts'
import { COPY } from '../copy/index.ts'
import { describeSituation, INTERPRET, type Interpretation, InterpretationSchema } from '../prompts/command.ts'
import { createChannel, type Draft } from './channel.ts'
import { createCommands } from './commands.ts'
import { loadLibrary } from './library.ts'
import { findReflex } from './reflexes.ts'

const DEFAULTS = { language: 'en', rate: 1 } as const

type Parts = { store: FileStore; tasks: TaskClient; llm: Llm; speech: Speech; config: Config }

/** One conversation. Sentences are handled strictly one after another. */
export const createSession = async ({ store, tasks, llm, speech, config }: Parts) => {
  const [graph, workspace, remembered] = await Promise.all([
    loadGraph(store), loadWorkspace(store), readJson(store, FILES.preferences, PreferencesSchema),
  ])
  let preferences = remembered ?? DEFAULTS
  const channel = createChannel({ graph, workspace, rate: preferences.rate, questionsLeft: openQuestions(graph, workspace).length })
  const { obey, reread, setActivity } = createCommands(channel, store, tasks, llm, () => {
    say(preferences.language, [{ text: COPY[preferences.language].notSaved }])
  })
  const audio = new Map<string, Promise<Uint8Array>>()
  const vigil = createVigil(config.AWAKE_MINUTES)
  let queue = Promise.resolve()

  channel.setLibrary(await loadLibrary(store))

  const remember = (language: Language): void => {
    const next = { language, rate: channel.state().rate }
    if (next.language === preferences.language && next.rate === preferences.rate) return
    preferences = next
    writeJson(store, FILES.preferences, next).catch((error: unknown) => console.warn('Preferences were not saved:', error))
  }

  const speakLine = (line: SpokenLine): Promise<Uint8Array> => {
    const ready = audio.get(line.id) ?? speech.speak(line.text, line.language)
    audio.set(line.id, ready)
    return ready
  }

  /** Every line is turned into sound at once, so that the second one is ready when the first one ends. */
  const say = (language: Language, drafts: readonly Draft[]): void => {
    if (drafts.length === 0) return
    audio.clear()
    for (const line of channel.say(language, drafts)) speakLine(line).catch(() => audio.delete(line.id))
  }

  const interpret = async (sentence: string): Promise<Interpretation> => {
    const reflex = findReflex(sentence)
    // A bare "yes" says nothing about which language to answer in when it is English, so keep the current one.
    if (reflex) return { command: reflex.command, language: reflex.language === 'hi' ? 'hi' : preferences.language }
    const prompt = describeSituation(sentence, { graph: channel.graph(), workspace: channel.state().workspace, state: channel.state(), speaker: config.SPEAKER })
    return llm.ask({ system: INTERPRET, prompt, schema: InterpretationSchema, effort: 'fast' })
  }

  const enqueue = (work: () => Promise<void>): Promise<void> => {
    queue = queue.then(async () => {
      channel.update({ busy: true })
      try {
        await work()
      } catch (error) {
        console.error('A request failed:', error)
        say(preferences.language, [{ text: COPY[preferences.language].failed }])
      } finally {
        setActivity({ conductor: 'idle' })
        channel.update({ busy: false })
      }
    })
    return queue
  }

  const tell = (sentence: string): Promise<void> => {
    vigil.extend()
    channel.update({ heard: sentence })
    return enqueue(async () => {
      setActivity({ conductor: 'thinking' })
      const { language, command } = await interpret(sentence)
      setActivity({ conductor: 'idle' })
      const spoken = command.action === 'explain' ? command.language : language
      const drafts = channel.graph().fields.length === 0 && command.action !== 'complete' && command.action !== 'clarify'
        ? [{ text: COPY[language].startFirst }]
        : await obey(command, language)
      say(spoken, drafts)
      remember(language)
    })
  }

  const hear = async (wav: Uint8Array): Promise<string> => {
    const { text } = await speech.hear(wav)
    if (text !== '') void tell(text)
    return text
  }

  /** Looks at Box now and then. A replaced document leads to a preview, never to a silent change. */
  const watch = async (): Promise<void> => {
    if (channel.hasListeners()) vigil.extend()
    if (!channel.hasListeners() || channel.state().busy) return
    const before = channel.library()
    const library = await loadLibrary(store)
    if (JSON.stringify(before) === JSON.stringify(library)) return
    channel.setLibrary(library)
    if (channel.graph().sources.length === 0) return
    const known = new Set(channel.graph().sources.map((source) => source.sha))
    for (const file of library.documents.filter(({ sha }) => !known.has(sha))) {
      await enqueue(async () => {
        const { language } = preferences
        say(language, await reread(file.path, file.id, { language, copy: COPY[language] }))
      })
    }
  }

  /** The browser reports what is on screen, so that "the next one" means something. */
  const look = (view: View): void => channel.update({ view })

  const speechFor = async (lineId: string): Promise<Uint8Array | null> => {
    const line = channel.line(lineId)
    return line ? speakLine(line) : null
  }

  return { tell, hear, watch, look, speechFor, listen: channel.listen, library: channel.library }
}

export type Session = Awaited<ReturnType<typeof createSession>>
