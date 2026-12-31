import { Gauge, Keyboard, LayoutGrid, type LucideIcon, Mic, MicOff, Pause, Play, Repeat, SendHorizontal, Undo2 } from 'lucide-react'
import { type RefObject, useState } from 'react'
import { UI } from '../copy/en.ts'
import { Waveform } from './Waveform.tsx'

export type DockState = keyof Pick<typeof UI.dock, 'listening' | 'hearing' | 'thinking' | 'speaking' | 'paused' | 'muted'>

type Props = {
  status: DockState
  analyser: RefObject<AnalyserNode | null>
  asking: boolean
  slow: boolean
  canUndo: boolean
  onTell: (sentence: string) => void
  onMute: () => void
  onPause: () => void
  onOverview: () => void
}

const COLORS: Record<DockState, string> = {
  listening: 'text-quiet', hearing: 'text-active', thinking: 'text-faint', speaking: 'text-ink', paused: 'text-faint', muted: 'text-faint',
}

const Tool = ({ icon: Icon, label, onPress, disabled = false, pressed }: { icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; pressed?: boolean }) => (
  <button
    type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onPress}
    className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-desk disabled:opacity-35 disabled:hover:bg-transparent ${pressed ? 'text-active' : 'text-quiet hover:text-ink'}`}
  >
    <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
  </button>
)

const Typing = ({ onTell }: { onTell: (sentence: string) => void }) => {
  const [text, setText] = useState('')
  return (
    <form
      className="flex min-w-0 flex-1 items-center"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() === '') return
        onTell(text.trim())
        setText('')
      }}
    >
      <input
        autoFocus value={text} onChange={(event) => setText(event.target.value)} placeholder={UI.dock.placeholder} aria-label={UI.dock.placeholder}
        className="min-w-0 flex-1 bg-transparent px-2 text-body outline-none placeholder:text-quiet"
      />
      <button type="submit" aria-label={UI.dock.send} className="grid size-9 place-items-center rounded-full text-active"><SendHorizontal aria-hidden="true" className="size-[18px]" /></button>
    </form>
  )
}

/** Everything here can also be said. The buttons are for people who would rather press. */
export const Dock = ({ status, analyser, asking, slow, canUndo, onTell, onMute, onPause, onOverview }: Props) => {
  const [typing, setTyping] = useState(false)
  const talking = status === 'speaking' || status === 'paused'
  return (
    <div className="flex h-[3.75rem] w-full max-w-[42rem] items-center gap-4 rounded-full bg-sheet pr-3.5 pl-2.5 text-neutral-900 shadow-lift">
      <button
        type="button" onClick={onMute} aria-label={status === 'muted' ? UI.dock.unmute : UI.dock.mute} title={status === 'muted' ? UI.dock.unmute : UI.dock.mute}
        className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors ${status === 'muted' ? 'bg-desk text-quiet' : 'bg-active text-on-active'}`}
      >
        {status === 'muted' ? <MicOff aria-hidden="true" className="size-[18px]" /> : <Mic aria-hidden="true" className="size-[18px]" />}
      </button>
      {typing ? <Typing onTell={onTell} /> : (
        <>
          <span className={asking ? 'max-sm:hidden' : 'max-sm:mr-auto'}>
            <Waveform analyser={analyser} live={status === 'listening' || status === 'hearing' || status === 'speaking'} color={COLORS[status]} />
          </span>
          <span role="status" className="min-w-0 flex-1 truncate text-note text-quiet max-sm:sr-only">{UI.dock[status]}</span>
        </>
      )}
      {asking && !typing ? (
        <span className="ml-auto flex shrink-0 gap-1.5 whitespace-nowrap">
          <button type="button" onClick={() => onTell(UI.phrases.no)} className="h-9 rounded-full px-4 text-body font-medium text-quiet hover:bg-desk hover:text-ink">{UI.decline}</button>
          <button type="button" onClick={() => onTell(UI.phrases.yes)} className="h-9 rounded-full bg-active px-5 text-body font-medium text-on-active">{UI.approve}</button>
        </span>
      ) : (
        <span className="hidden sm:flex">
          <Tool icon={LayoutGrid} label={UI.dock.overview} onPress={onOverview} />
          <Tool icon={Undo2} label={UI.dock.undo} disabled={!canUndo} onPress={() => onTell(UI.phrases.undo)} />
          <Tool icon={Repeat} label={UI.dock.repeat} onPress={() => onTell(UI.phrases.repeat)} />
          <Tool icon={status === 'paused' ? Play : Pause} label={status === 'paused' ? UI.dock.resume : UI.dock.pause} disabled={!talking} onPress={onPause} />
          <Tool icon={Gauge} label={slow ? UI.dock.normal : UI.dock.slower} pressed={slow} onPress={() => onTell(slow ? UI.phrases.normal : UI.phrases.slower)} />
        </span>
      )}
      <Tool icon={Keyboard} label={UI.dock.type} pressed={typing} onPress={() => setTyping((now) => !now)} />
    </div>
  )
}
