import { type PackageId, PACKAGES } from '../../../shared/constants/packages.ts'
import { FOLDER_OF, type FileKind, LIMITS, type Refusal } from '../../../shared/constants/uploads.ts'
import { MEDIA_TYPES } from '../../../shared/constants/media.ts'
import type { ExampleId } from '../../../shared/constants/examples.ts'
import { FILES } from '../../../shared/constants/paths.ts'
import { LANGUAGES } from '../../../shared/constants/domain.ts'
import { type Language, type PackageSummary, PreferencesSchema, ReadySetSchema, type View } from '../../../shared/contracts/session.ts'
import { questionsNow } from '../../../shared/graph/facts.ts'
import type { Vigil } from '../../../platform/awake.ts'
import type { Paper } from '../../../platform/examples.ts'
import type { Config } from '../../../platform/config.ts'
import { type Llm, OutOfUsage } from '../../../platform/llm/index.ts'
import type { Speech } from '../../../platform/speech/deepgram.ts'
import { refusalFor } from '../../../platform/pdf/check.ts'
import { readJson, writeJson } from '../../../platform/store/json.ts'
import { keepOnly, setAside, takeBack } from '../../../platform/store/papers.ts'
import { EMPTY_GRAPH, EMPTY_WORKSPACE, loadGraph, loadWorkspace } from '../../../platform/store/state.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import type { TaskClient } from '../../../platform/tasks/client.ts'
import { COPY } from '../copy/index.ts'
import { describeSituation, INTERPRET, type Interpretation, InterpretationSchema } from '../prompts/command.ts'
import type { Outage } from '../outage/index.ts'
import { bundleForms } from './bundle.ts'
import { createChannel, type Draft } from './channel.ts'
import { createCommands } from './commands.ts'
import { loadLibrary } from './library.ts'
import { settleLanguage } from './language.ts'
import { findReflex } from './reflexes.ts'
import { spokenMoment } from './spoken.ts'
import { termsFor } from './terms.ts'
import type { Voice } from './voice.ts'

const DEFAULTS = { language: 'en', rate: 1 } as const

type Parts = { id: PackageId; store: FileStore; tasks: TaskClient; llm: Llm; speech: Speech; voice: Voice; vigil: Vigil; outage: Outage; config: Config }

/** One conversation. Sentences are handled strictly one after another. */
export const createSession = async ({ id, store, tasks, llm, speech, voice, vigil, outage, config }: Parts) => {
  const settings = PACKAGES[id]
  const [listed, graph, workspace, remembered, known] = await Promise.all([
    loadLibrary(store), loadGraph(store), loadWorkspace(store), readJson(store, FILES.preferences, PreferencesSchema), readJson(store, FILES.readySet, ReadySetSchema),
  ])
  let readySet = known
  let preferences = remembered ?? DEFAULTS
  const channel = createChannel({ library: listed, graph, workspace, rate: preferences.rate, questionsLeft: questionsNow(graph, workspace).length })
  const { saved, isClarifying, obey, reread, restart: forget, refreshQuestions, setActivity } = createCommands({ channel, store, tasks, llm, voice, settings }, {
    onUnsaved: () => say(preferences.language, [{ text: COPY[preferences.language].notSaved }]),
    clear: () => clear(),
  })
  const close = outage.listen((outOfMoney) => channel.update({ outOfMoney }))
  const noticed = new Set<string>()
  let queue = Promise.resolve()

  LANGUAGES.forEach((language) => voice.prepare(language, [COPY[language].reading, COPY[language].shallI, COPY[language].cancelled]))

  const remember = (language: Language): void => {
    const next = { language, rate: channel.state().rate }
    if (next.language === preferences.language && next.rate === preferences.rate) return
    preferences = next
    writeJson(store, FILES.preferences, next).catch((error: unknown) => console.warn('Preferences were not saved:', error))
  }

  /** Every line is turned into sound at once, so that the second one is ready when the first one ends. */
  const say = (language: Language, drafts: readonly Draft[]): void => {
    if (drafts.length > 0) voice.prepare(language, channel.say(language, drafts).map(({ text }) => text))
  }

  /** Something is on screen that a yes or a no belongs to, whatever was said since. */
  const isWaiting = (): boolean => {
    const { preview, share, startingOver } = channel.state()
    return startingOver || preview !== null || share !== null
  }

  /** `other` is a second way to hear the same sentence. */
  const interpret = async (sentence: string, other: string | null): Promise<Interpretation> => {
    const found = findReflex(sentence) ?? (other === null ? null : findReflex(other))
    // After a question of the model's own, only the model knows what a "yes" means.
    const reflex = found?.plain && isClarifying() && !isWaiting() ? null : found
    // A bare "yes" says nothing about which language to answer in when it is English, so keep the current one.
    if (reflex) return { command: reflex.command, language: reflex.language === 'hi' ? 'hi' : preferences.language }
    const prompt = describeSituation(sentence, { other, graph: channel.graph(), workspace: channel.state().workspace, state: channel.state(), speaker: settings.speaker, said: channel.latest().map(({ text }) => text).join(' ') })
    const { command, language } = await llm.ask({ system: INTERPRET, prompt, schema: InterpretationSchema, effort: 'fast' })
    return { command, language: settleLanguage(sentence, language, preferences.language) }
  }

  const apology = (error: unknown, language: Language): string => {
    const copy = COPY[language]
    if (!(error instanceof OutOfUsage)) return copy.failed
    return error.outOfMoney ? copy.outOfMoney : copy.outOfUsage(spokenMoment(error.resumesAt, language, config.TIME_ZONE))
  }

  const enqueue = (work: () => Promise<void>): Promise<void> => {
    queue = queue.then(async () => {
      channel.update({ busy: true })
      try {
        await work()
      } catch (error) {
        console.error('A request failed:', error)
        const { language } = preferences
        say(language, [{ text: apology(error, language) }])
        if (error instanceof OutOfUsage && error.outOfMoney) void outage.begin()
      } finally {
        setActivity({ conductor: 'idle' })
        channel.update({ busy: false })
      }
    })
    return queue
  }

  const tell = (sentence: string, other: string | null = null): Promise<void> => {
    vigil.extend()
    channel.update({ heard: sentence })
    return enqueue(async () => {
      setActivity({ conductor: 'thinking' })
      const { language, command } = await interpret(sentence, other)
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
    const { text, other } = await speech.hear(wav, termsFor(channel.graph()))
    if (text !== '') void tell(text, other)
    return text
  }

  const refreshLibrary = async (): Promise<void> => {
    const library = await loadLibrary(store)
    if (JSON.stringify(channel.library()) === JSON.stringify(library)) return
    channel.setLibrary(library)
    refreshQuestions()
  }

  /** Looks at Box now and then. A new document leads to a preview, never to a silent change. */
  const watch = async (): Promise<void> => {
    if (!channel.hasListeners()) return
    vigil.extend()
    if (channel.state().busy) return
    await refreshLibrary()
    const { sources } = channel.graph()
    const read = new Set([...sources.map(({ sha }) => sha), ...noticed])
    const arrived = channel.library().documents.filter(({ sha }) => !read.has(sha))
    if (sources.length === 0 || arrived.length === 0) return
    arrived.forEach(({ sha }) => noticed.add(sha))
    await enqueue(async () => {
      const { language } = preferences
      say(language, await reread(arrived.map(({ path }) => path), { language, copy: COPY[language] }))
    })
  }

  const nameReadySet = async (next: ExampleId | null): Promise<void> => {
    if (next === readySet) return
    await writeJson(store, FILES.readySet, next)
    readySet = next
  }

  /** Only packages that belong to the person can be changed here. The rest are changed in Box. */
  const add = async (kind: FileKind, name: string, bytes: Uint8Array): Promise<Refusal | null> => {
    if (!settings.editable) throw new Error(`${id} cannot be changed.`)
    const files = channel.library()[kind]
    const refusal = files.length >= LIMITS.files[kind] && !files.some((file) => file.name === name) ? 'tooMany' : refusalFor(kind, bytes)
    if (refusal) return refusal
    await nameReadySet(null)
    await takeBack(store, await store.write(`${FOLDER_OF[kind]}/${name}`, bytes, MEDIA_TYPES.pdf))
    await refreshLibrary()
    return null
  }

  const remove = async (kind: FileKind, fileId: string): Promise<void> => {
    const file = channel.library()[kind].find((item) => item.id === fileId)
    if (!settings.editable || !file) return
    await nameReadySet(null)
    await setAside(store, file)
    await refreshLibrary()
  }

  const clear = async (): Promise<void> => {
    await forget()
    await Promise.all([writeJson(store, FILES.graph, EMPTY_GRAPH), writeJson(store, FILES.workspace, EMPTY_WORKSPACE)])
    noticed.clear()
    channel.restart(EMPTY_GRAPH, EMPTY_WORKSPACE)
  }

  /** Back to blank forms that nobody has read yet. The papers themselves stay. */
  const restart = (): Promise<void> => enqueue(clear)

  /** A ready set takes the place of whatever is on the desk, so that two people's papers never mix. */
  const replaceWith = (example: ExampleId, papers: readonly Paper[]): Promise<void> => enqueue(async () => {
    if (!settings.editable) throw new Error(`${id} cannot be changed.`)
    await clear()
    await keepOnly(store, await Promise.all(papers.map(({ kind, name, bytes }) => store.write(`${FOLDER_OF[kind]}/${name}`, bytes, MEDIA_TYPES.pdf))))
    await nameReadySet(example)
    await refreshLibrary()
  })

  const openFile = (kind: FileKind, fileId: string): Promise<Uint8Array | null> => {
    const file = channel.library()[kind].find((item) => item.id === fileId)
    return file ? store.read(file.path) : Promise.resolve(null)
  }

  const download = async (): Promise<Uint8Array | null> => {
    await saved()
    return bundleForms(store, channel.graph(), channel.state().workspace)
  }

  const isIdle = (): boolean => !channel.hasListeners() && !channel.state().busy

  const summary = async (): Promise<PackageSummary> => {
    await refreshLibrary()
    return { id, library: channel.library(), started: channel.state().busy || channel.graph().sources.length + channel.graph().fields.length > 0, readySet }
  }

  /** The browser reports what is on screen, so that "the next one" means something. */
  const look = (view: View): void => channel.update({ view })

  const speechFor = async (lineId: string): Promise<Uint8Array | null> => {
    const line = channel.line(lineId)
    return line ? voice.speak(line.text, line.language) : null
  }

  return { editable: settings.editable, tell, hear, watch, look, speechFor, add, remove, restart, replaceWith, openFile, download, summary, isIdle, close, listen: channel.listen }
}

export type Session = Awaited<ReturnType<typeof createSession>>
