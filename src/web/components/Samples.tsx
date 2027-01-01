import { BriefcaseBusiness, GraduationCap, House, Landmark, type LucideIcon, Mountain } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { EXAMPLE_IDS, type ExampleId } from '../../shared/constants/examples.ts'
import { UI } from '../copy/en.ts'
import { SampleCard, type SampleState } from './SampleCard.tsx'

type Props = {
  /** Papers that are already there are only replaced after a question. */
  deskIsEmpty: boolean
  /** Shown at the end of the heading line. */
  aside: ReactNode
  onOpenSchool: () => void
  onUse: (example: ExampleId) => Promise<void>
}
type Step = { kind: 'offer' | 'failed' } | { kind: Exclude<SampleState, 'idle'>; example: ExampleId }

const ICONS: Record<ExampleId, LucideIcon> = { 'us-tax': Landmark, 'flat-move': House, 'mountain-trek': Mountain, 'new-job': BriefcaseBusiness }
const LINK = 'underline decoration-1 underline-offset-4'

/** Papers of invented people, for someone who wants to see what VoiceDeck does before finding their own. */
export const Samples = ({ deskIsEmpty, aside, onOpenSchool, onUse }: Props) => {
  const [step, setStep] = useState<Step>({ kind: 'offer' })
  const working = step.kind === 'working'

  const use = async (example: ExampleId): Promise<void> => {
    setStep({ kind: 'working', example })
    try {
      await onUse(example)
      setStep({ kind: 'ready', example })
    } catch (error) {
      console.error('The ready papers did not arrive:', error)
      setStep({ kind: 'failed' })
    }
  }

  const heading = (): ReactNode => {
    if (step.kind === 'chosen') {
      return (
        <>
          <span className="font-medium">{UI.samples.question(UI.samples.sets[step.example].name)}</span>
          <button type="button" className={`${LINK} font-semibold`} onClick={() => void use(step.example)}>{UI.samples.yes}</button>
          <button type="button" autoFocus className={`${LINK} text-on-stage/85`} onClick={() => setStep({ kind: 'offer' })}>{UI.samples.no}</button>
        </>
      )
    }
    if (step.kind === 'working') return <span className="font-medium">{UI.samples.working(UI.samples.sets[step.example].name)}</span>
    if (step.kind === 'failed') return <span className="font-medium">{UI.samples.failed}</span>
    if (step.kind === 'ready' && !deskIsEmpty) return <span className="font-medium">{UI.samples.ready(UI.samples.sets[step.example].name)}</span>
    return <><span className="text-lead font-semibold">{UI.samples.title}</span><span className="text-on-stage/85">{UI.samples.about}</span></>
  }

  const stateOf = (example: ExampleId): SampleState => {
    if (!('example' in step) || step.example !== example) return 'idle'
    return step.kind === 'ready' && deskIsEmpty ? 'idle' : step.kind
  }

  return (
    <section aria-label={UI.samples.title} className="rounded-3xl bg-linear-to-br from-stage to-stage-far p-5 text-on-stage shadow-lift">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-7 gap-y-2 text-body">
        <div role="status" className="flex flex-wrap items-baseline gap-x-3 gap-y-1">{heading()}</div>
        {aside}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-[1.45fr_1fr_1fr_1fr_1fr]">
        <SampleCard first icon={GraduationCap} {...UI.samples.school} disabled={working} onPress={onOpenSchool} />
        {EXAMPLE_IDS.map((example) => (
          <SampleCard
            key={example} icon={ICONS[example]} {...UI.samples.sets[example]} state={stateOf(example)} disabled={working}
            onPress={() => { if (deskIsEmpty) void use(example); else setStep({ kind: 'chosen', example }) }}
          />
        ))}
      </div>
    </section>
  )
}
