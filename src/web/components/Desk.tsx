import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { MANUAL_ATTRIBUTES } from '../../shared/constants/domain.ts'
import type { PackageId } from '../../shared/constants/packages.ts'
import type { Library, SessionState, SpokenLine } from '../../shared/contracts/session.ts'
import { Caption } from './Caption.tsx'
import { CompareHeadings } from './CompareHeadings.tsx'
import { Dock } from './Dock.tsx'
import { Floor } from './Floor.tsx'
import { FormIndex } from './FormIndex.tsx'
import { MarginNote } from './MarginNote.tsx'
import { PackageLabels } from './PackageLabels.tsx'
import { Ripple } from './Ripple.tsx'
import { Stage } from './Stage.tsx'
import { StartGate } from './StartGate.tsx'
import { Status, type TalkState } from './Status.tsx'
import { TopBar } from './TopBar.tsx'
import { UI } from '../copy/en.ts'
import { FRAME, LONG_CAPTION, PAPER } from '../layout/constants.ts'
import { isCompact, layOut, packageFloor, type Pose } from '../layout/poses.ts'
import { boxesOf } from '../lib/boxes.ts'
import { pendingOf } from '../lib/pending.ts'
import { TooBusy } from '../lib/api.ts'
import { useClient } from '../state/client.ts'
import type { useAudio } from '../state/use-audio.ts'
import { useMicrophone } from '../state/use-microphone.ts'
import { usePapers } from '../state/use-papers.ts'
import { useScroll } from '../state/use-scroll.ts'
import { useScreen } from '../state/use-screen.ts'
import { useSession } from '../state/use-session.ts'
import { useSpeaker } from '../state/use-speaker.ts'
import { useView } from '../state/use-view.ts'
import { FADE } from '../theme/motion.ts'

const THREAD_START = 36
const NORMAL_RATE = 1
const SET_ASIDE = 0.28
const SILENCE: SpokenLine[] = []

/** Paper that has nothing to do with the question on screen steps back. */
const fadedPaths = ({ forms, documents }: Library, { preview, share, report }: SessionState): Map<string, number> => new Map([
  ...(preview || report ? documents.map(({ path }) => [path, 0] as const) : []),
  ...(share ? forms.filter(({ id }) => !share.formIds.includes(id)).map(({ path }) => [path, SET_ASIDE] as const) : []),
])

const dim = (poses: ReadonlyMap<string, Pose>, faded: ReadonlyMap<string, number>): Map<string, Pose> =>
  new Map([...poses].map(([path, pose]) => [path, { ...pose, opacity: Math.min(pose.opacity, faded.get(path) ?? 1) }]))

type Props = { sound: ReturnType<typeof useAudio>; packageId: PackageId; onLeave: () => void }

/** One package of papers. It moves by itself while someone talks. */
export const Desk = ({ packageId, sound, onLeave }: Props) => {
  const { sendText } = useClient()
  const [tooBusy, setTooBusy] = useState(false)
  const reportProblem = useCallback((error: unknown): void => {
    console.error('That did not reach VoiceDeck:', error)
    setTooBusy(error instanceof TooBusy)
  }, [])
  const tell = (sentence: string): void => {
    setTooBusy(false)
    void sendText(sentence).catch(reportProblem)
  }
  const { connected, library, graph, state, lines } = useSession()
  const screen = useScreen()
  const isAsking = Boolean(state?.preview ?? state?.share ?? state?.question) || (state?.startingOver ?? false)
  const [view, show] = useView(state?.view, isAsking)
  const { audio, analyser: microphone, unlock, addMicrophone, end } = sound
  const [muted, setMuted] = useState(false)

  const onLine = useCallback((line: SpokenLine): void => { if (line.view) show(line.view) }, [show])
  /** What was said before someone pressed Stop is not said again when they come back, unless it waits for an answer. */
  const [told, setTold] = useState<readonly SpokenLine[] | null>(null)
  const toSay = lines === told && !isAsking ? SILENCE : lines
  const speaker = useSpeaker({ lines: toSay, rate: state?.rate ?? NORMAL_RATE, enabled: audio !== null, context: audio?.context ?? null, onLine })
  const { hearing } = useMicrophone({ stream: audio?.stream ?? null, open: !muted && !speaker.speaking, onProblem: reportProblem })

  const papers = usePapers(library, graph)
  const boxes = useMemo(() => (graph && state ? boxesOf(graph, state) : []), [graph, state])
  const focused = view.mode === 'focus' ? boxes.find(({ field }) => field.id === view.fieldId) : undefined
  const compared = view.mode === 'compare' ? graph?.facts.find(({ id }) => id === view.factId) : undefined
  const resting = useMemo(
    () => (library ? layOut({ view, screen, library, target: focused?.field.rect ?? null, candidates: compared?.candidates ?? [], heightOf: (path) => papers.get(path)?.height ?? PAPER.height }) : new Map<string, Pose>()),
    [compared, focused, library, papers, screen, view],
  )
  const { poses, scrolled } = useScroll(view, resting)
  const showAll = useCallback((): void => show({ mode: 'package' }), [show])

  useEffect(() => {
    const onKey = ({ key }: KeyboardEvent): void => { if (key === 'Escape') showAll() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showAll])

  /** Without a microphone so far, the button asks for one. */
  const toggleMicrophone = (): void => {
    if (audio?.stream) setMuted((now) => !now)
    else void addMicrophone().catch(reportProblem)
  }

  const stop = (): void => {
    setTold(lines)
    end()
  }

  if (!library || !graph || !state) return null

  const status = ((): TalkState => {
    if (speaker.speaking) return speaker.paused ? 'paused' : 'speaking'
    if (hearing) return 'hearing'
    if (state.activity.analyst === 'reading') return 'reading'
    if (state.activity.editor === 'writing') return 'writing'
    if (state.busy) return 'thinking'
    if (state.outOfMoney) return 'outOfMoney'
    return muted || !audio?.stream ? 'muted' : 'listening'
  })()
  const floor = packageFloor(library.forms.length, screen)
  const changing = view.mode === 'package' && state.preview !== null
  const shownPoses = dim(poses, view.mode === 'package' ? fadedPaths(library, state) : new Map())
  const focusPose = view.mode === 'focus' ? poses.get(library.forms.find(({ id }) => id === view.formId)?.path ?? '') : undefined
  const waiting = state.busy && !speaker.speaking && state.heard !== null
  const caption = !audio ? { text: UI.start.hint, language: 'en' } : tooBusy ? { text: UI.tooBusy, language: 'en' } : waiting ? { text: UI.heard(state.heard ?? ''), language: '' } : speaker.line ?? lines.at(-1) ?? { text: UI.opening, language: 'en' }
  const fresh = (graph.fields.length === 0 || state.workspace.undo.length === 0) && !state.busy
  const pending = pendingOf(state)
  const long = caption.text.length > LONG_CAPTION

  return (
    <main className="relative h-full overflow-hidden" onClick={({ target, currentTarget }) => { if (target === currentTarget) showAll() }}>
      <Stage library={library} graph={graph} papers={papers} boxes={boxes} view={view} poses={shownPoses} scrolled={scrolled} onView={show} />
      <AnimatePresence>
        {view.mode === 'package' && <PackageLabels key="labels" library={library} papers={papers} state={state} boxes={boxes} poses={shownPoses} compact={isCompact(screen)} />}
        {view.mode === 'focus' && !isCompact(screen) && (
          <FormIndex key="index" library={library} papers={papers} state={state} boxes={boxes} openId={view.formId} screen={screen} onView={show} />
        )}
        {focused && focusPose && !isCompact(screen) && (
          <MarginNote key={focused.field.id} box={focused} fact={graph.facts.find(({ id }) => id === focused.field.factId)} pose={focusPose} screen={screen} onView={show} />
        )}
        {compared && !MANUAL_ATTRIBUTES.includes(compared.attribute) && <CompareHeadings key={compared.id} fact={compared} screen={screen} />}
      </AnimatePresence>
      {changing && (
        <Ripple boxes={boxes} poses={poses} screen={screen} from={{ x: screen.width / 2, y: floor + THREAD_START }} pathOf={(id) => library.forms.find((form) => form.id === id)?.path} />
      )}
      {view.mode === 'package' && <Floor state={state} boxes={boxes} library={library} top={floor} />}
      <TopBar state={state} boxes={boxes} connected={connected} back={view.mode === 'package' ? { label: UI.changePapers, go: onLeave } : { label: UI.allForms, go: showAll }} />
      <footer className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end gap-4 bg-desk px-5 pb-6 max-sm:gap-3 max-sm:pb-3" style={{ height: FRAME.bottom }}>
        {view.mode !== 'package' && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-full h-10 bg-linear-to-t from-desk to-transparent" />}
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          {audio && <Status state={status} />}
          <motion.div key={caption.text} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={FADE}>
            <Caption text={caption.text} language={caption.language} quiet={waiting} long={long} speaking={speaker.speaking} progress={speaker.progress} />
          </motion.div>
          {audio && pending && !waiting && <p className={`text-center text-body text-balance text-quiet ${long ? 'max-sm:hidden' : ''}`}>{UI.pending[pending].hint}</p>}
        </div>
        {audio
          ? (
              <Dock
                status={status} listens={!muted && Boolean(audio.stream)} analyser={speaker.speaking ? speaker.analyser : microphone} packageId={packageId} pending={pending} fresh={fresh} slow={state.rate < NORMAL_RATE}
                canUndo={state.workspace.undo.length > 0} onTell={tell} onMute={toggleMicrophone} onEnd={stop} onPause={speaker.togglePause}
                onOverview={showAll}
              />
            )
          : <StartGate onStart={unlock} />}
      </footer>
    </main>
  )
}
