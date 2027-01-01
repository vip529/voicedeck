import { ArrowLeft, Download } from 'lucide-react'
import type { SessionState } from '../../shared/contracts/session.ts'
import type { AgentName } from '../../platform/config.ts'
import { UI } from '../copy/en.ts'
import { type Box, countBoxes } from '../lib/boxes.ts'
import { FRAME } from '../layout/constants.ts'
import { useClient } from '../state/client.ts'
import { CountUp } from './CountUp.tsx'

type Props = { state: SessionState; boxes: readonly Box[]; connected: boolean; back: { label: string; go: () => void } }

const NAMES = Object.keys(UI.agents) as AgentName[]

const Progress = ({ boxes, questions }: { boxes: readonly Box[]; questions: number }) => (
  <p className="flex items-baseline gap-5 text-body whitespace-nowrap">
    <span><CountUp value={countBoxes(boxes, 'filled')} className="text-lead font-semibold" /> <span className="text-quiet">/ {boxes.length} {UI.boxes}</span></span>
    {questions > 0 && <span className="hidden text-unsure sm:inline">{UI.toAnswer(questions)}</span>}
    {countBoxes(boxes, 'manual') > 0 && <span className="hidden text-quiet lg:inline">{UI.toSign(countBoxes(boxes, 'manual'))}</span>}
  </p>
)

export const TopBar = ({ state, boxes, connected, back }: Props) => {
  const { filledUrl } = useClient()
  const filled = countBoxes(boxes, 'filled')
  return (
    <header className="absolute inset-x-0 top-0 z-20 grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center bg-desk px-5 md:px-14" style={{ height: FRAME.top }}>
      <div className="flex items-center gap-5">
        <h1 className="text-lead font-semibold tracking-[-0.01em] max-sm:sr-only">{UI.name}</h1>
        <button type="button" onClick={back.go} className="flex h-9 items-center gap-2 rounded-full bg-sheet pr-4 pl-3 text-body font-medium whitespace-nowrap text-neutral-900 shadow-sheet transition-shadow hover:shadow-lift">
          <ArrowLeft aria-hidden="true" className="size-4 text-active" />{back.label}
        </button>
        {filled > 0 && (
          <a href={filledUrl} download aria-label={UI.download.title} title={UI.download.title} className="-ml-1 flex h-9 items-center gap-2 rounded-full px-3 text-body whitespace-nowrap text-quiet transition-colors hover:bg-sheet hover:text-neutral-900">
            <Download aria-hidden="true" className="size-4" /><span className="max-lg:hidden">{UI.download.action}</span>
          </a>
        )}
      </div>
      <div aria-live="polite">{state.workspace.revision > 0 && <Progress boxes={boxes} questions={state.questionsLeft} />}</div>
      <ul className="hidden justify-end gap-5 text-note lg:flex">
        {NAMES.map((name) => {
          const activity = UI.activity[state.activity[name]]
          return (
            <li key={name} className={`flex items-center gap-2 transition-colors ${activity ? 'text-ink' : 'text-quiet'}`}>
              <span aria-hidden="true" className={`size-1.5 rounded-full transition-colors ${activity ? 'animate-pulse bg-active' : 'bg-faint'}`} />
              {UI.agents[name]} {activity}
            </li>
          )
        })}
        {!connected && <li className="text-unsure">{UI.offline}</li>}
      </ul>
    </header>
  )
}
