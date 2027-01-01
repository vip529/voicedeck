import { Gauge, LayoutGrid, type LucideIcon, Mic, MicOff, Pause, Play, Repeat, CircleStop, Undo2 } from 'lucide-react'
import type { RefObject } from 'react'
import type { PackageId } from '../../shared/constants/packages.ts'
import { UI } from '../copy/en.ts'
import type { Pending } from '../lib/pending.ts'
import { Decision } from './Decision.tsx'
import { Phrases } from './Phrases.tsx'
import type { TalkState } from './Status.tsx'
import { Typing } from './Typing.tsx'
import { Waveform } from './Waveform.tsx'

type Props = {
  status: TalkState
  /** Whether the microphone is on, also while it waits for VoiceDeck to finish speaking. */
  listens: boolean
  analyser: RefObject<AnalyserNode | null>
  packageId: PackageId
  pending: Pending | null
  /** Nothing has been read yet, so there is one obvious thing to do. */
  fresh: boolean
  slow: boolean
  canUndo: boolean
  onTell: (sentence: string) => void
  onMute: () => void
  onEnd: () => void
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
export const Dock = ({ status, listens, analyser, packageId, pending, fresh, slow, canUndo, onTell, onMute, onEnd, onPause, onOverview }: Props) => {
  const talking = status === 'speaking' || status === 'paused'
  return (
    <div className="relative flex min-h-[3.75rem] w-full max-w-[60rem] items-center gap-x-4 max-sm:gap-x-2 gap-y-2 max-sm:flex-wrap max-sm:py-2.5 rounded-[1.875rem] bg-sheet pr-3.5 pl-2.5 text-neutral-900 shadow-lift">
      <button
        type="button" onClick={onMute} aria-label={listens ? UI.dock.mute : UI.dock.unmute} title={listens ? UI.dock.mute : UI.dock.unmute}
        className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors ${listens ? 'bg-active text-on-active' : 'bg-desk text-quiet'}`}
      >
        {listens ? <Mic aria-hidden="true" className="size-[18px]" /> : <MicOff aria-hidden="true" className="size-[18px]" />}
      </button>
      <button type="button" onClick={onEnd} aria-label={UI.dock.end} title={UI.dock.end} className="-ml-2 flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-body text-quiet transition-colors hover:bg-desk hover:text-ink">
        <CircleStop aria-hidden="true" className="size-[18px]" strokeWidth={1.75} /><span className="max-sm:hidden">{UI.dock.stop}</span>
      </button>
      <span className="hidden sm:block"><Waveform analyser={analyser} live={LIVE.includes(status)} color={status === 'hearing' ? 'text-active' : 'text-quiet'} /></span>
      <Typing onTell={onTell} />
      {pending && <Decision pending={pending} onTell={onTell} />}
      {!pending && <Phrases packageId={packageId} fresh={fresh} onTell={onTell} />}
      {!pending && fresh && (
        <button type="button" onClick={() => onTell(UI.phrases.begin)} className="h-10 shrink-0 rounded-full bg-active px-5 max-sm:flex-1 text-body font-medium whitespace-nowrap text-on-active">{UI.begin}</button>
      )}
      {!pending && !fresh && (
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
