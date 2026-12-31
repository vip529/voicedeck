import { Gauge, LayoutGrid, type LucideIcon, Mic, MicOff, Pause, Play, Repeat, Undo2 } from 'lucide-react'
import type { RefObject } from 'react'
import { UI } from '../copy/en.ts'
import type { TalkState } from './Status.tsx'
import { Typing } from './Typing.tsx'
import { Waveform } from './Waveform.tsx'

type Props = {
  status: TalkState
  /** Whether the microphone is on, also while it waits for VoiceDeck to finish speaking. */
  listens: boolean
  analyser: RefObject<AnalyserNode | null>
  asking: boolean
  /** Nothing has been read yet, so there is one obvious thing to do. */
  fresh: boolean
  slow: boolean
  canUndo: boolean
  onTell: (sentence: string) => void
  onMute: () => void
  onPause: () => void
  onOverview: () => void
}

const LIVE: readonly TalkState[] = ['listening', 'hearing', 'speaking']

const Tool = ({ icon: Icon, label, onPress, disabled = false, pressed }: { icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; pressed?: boolean }) => (
  <button
    type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onPress}
    className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-desk disabled:opacity-35 disabled:hover:bg-transparent ${pressed ? 'text-active' : 'text-quiet hover:text-ink'}`}
  >
    <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
  </button>
)

/** Everything here can also be said. The buttons are for people who would rather press. */
export const Dock = ({ status, listens, analyser, asking, fresh, slow, canUndo, onTell, onMute, onPause, onOverview }: Props) => {
  const talking = status === 'speaking' || status === 'paused'
  return (
    <div className="flex min-h-[3.75rem] w-full max-w-[46rem] items-center gap-x-4 gap-y-2 max-sm:flex-wrap max-sm:py-2.5 rounded-[1.875rem] bg-sheet pr-3.5 pl-2.5 text-neutral-900 shadow-lift">
      <button
        type="button" onClick={onMute} aria-label={listens ? UI.dock.mute : UI.dock.unmute} title={listens ? UI.dock.mute : UI.dock.unmute}
        className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors ${listens ? 'bg-active text-on-active' : 'bg-desk text-quiet'}`}
      >
        {listens ? <Mic aria-hidden="true" className="size-[18px]" /> : <MicOff aria-hidden="true" className="size-[18px]" />}
      </button>
      <span className="hidden sm:block"><Waveform analyser={analyser} live={LIVE.includes(status)} color={status === 'hearing' ? 'text-active' : 'text-quiet'} /></span>
      <Typing onTell={onTell} />
      {asking && (
        <span className="ml-auto flex shrink-0 gap-1.5 whitespace-nowrap max-sm:w-full max-sm:justify-end">
          <button type="button" onClick={() => onTell(UI.phrases.no)} className="h-9 rounded-full px-4 text-body font-medium text-quiet hover:bg-desk hover:text-ink">{UI.decline}</button>
          <button type="button" onClick={() => onTell(UI.phrases.yes)} className="h-9 rounded-full bg-active px-5 text-body font-medium text-on-active">{UI.approve}</button>
        </span>
      )}
      {!asking && fresh && (
        <button type="button" onClick={() => onTell(UI.phrases.begin)} className="h-10 shrink-0 rounded-full bg-active px-5 max-sm:w-full text-body font-medium whitespace-nowrap text-on-active">{UI.begin}</button>
      )}
      {!asking && !fresh && (
        <span className="hidden sm:flex">
          <Tool icon={LayoutGrid} label={UI.dock.overview} onPress={onOverview} />
          <Tool icon={Undo2} label={UI.dock.undo} disabled={!canUndo} onPress={() => onTell(UI.phrases.undo)} />
          <Tool icon={Repeat} label={UI.dock.repeat} onPress={() => onTell(UI.phrases.repeat)} />
          <Tool icon={status === 'paused' ? Play : Pause} label={status === 'paused' ? UI.dock.resume : UI.dock.pause} disabled={!talking} onPress={onPause} />
          <Tool icon={Gauge} label={slow ? UI.dock.normal : UI.dock.slower} pressed={slow} onPress={() => onTell(slow ? UI.phrases.normal : UI.phrases.slower)} />
        </span>
      )}
    </div>
  )
}
