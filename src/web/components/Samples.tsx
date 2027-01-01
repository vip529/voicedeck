import { BriefcaseBusiness, GraduationCap, House, Landmark, type LucideIcon, Mountain } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { EXAMPLE_IDS, type ExampleId } from '../../shared/constants/examples.ts'
import { UI } from '../copy/en.ts'
import { type SampleId, SCHOOL } from '../lib/samples.ts'
import { SampleCard, type SampleState } from './SampleCard.tsx'


type Props = {
  /** The set that is on the desk now. */
  onDesk: ExampleId | null
  /** The sets that were filled in before, and can be taken up again. */
  started: readonly SampleId[]
  /** Papers that someone added are only replaced after a question. */
  hasOwnPapers: boolean
  onContinue: (sample: SampleId) => void
  onFresh: (sample: SampleId) => Promise<void>
  onUse: (example: ExampleId) => Promise<void>
}
type Step = { kind: 'offer' | 'failed' } | { kind: 'started'; sample: SampleId } | { kind: 'chosen'; sample: ExampleId } | { kind: 'working'; sample: SampleId }

const ICONS: Record<ExampleId, LucideIcon> = { 'us-tax': Landmark, 'flat-move': House, 'mountain-trek': Mountain, 'new-job': BriefcaseBusiness }
const CHOICE = 'h-8 rounded-full px-4 font-semibold transition-colors'
const LINK = 'underline decoration-1 underline-offset-4'

const nameOf = (sample: SampleId): string => (sample === SCHOOL ? UI.samples.school : UI.samples.sets[sample]).name

/** Papers of invented people, for someone who wants to see what VoiceDeck does before finding their own. */
export const Samples = ({ onDesk, started, hasOwnPapers, onContinue, onFresh, onUse }: Props) => {
  const [step, setStep] = useState<Step>({ kind: 'offer' })
  const working = step.kind === 'working'

  const isStarted = (sample: SampleId): boolean => started.includes(sample)

  const open = async (sample: SampleId): Promise<void> => {
    setStep({ kind: 'working', sample })
    try {
      await (sample === SCHOOL || isStarted(sample) ? onFresh(sample) : onUse(sample))
      setStep({ kind: 'offer' })
    } catch (error) {
      console.error('The ready papers did not arrive:', error)
      setStep({ kind: 'failed' })
    }
  }

  const press = (sample: SampleId): void => {
    if (isStarted(sample)) setStep({ kind: 'started', sample })
    else if (sample !== SCHOOL && hasOwnPapers) setStep({ kind: 'chosen', sample })
    else void open(sample)
  }

  const heading = (): ReactNode => {
    if (step.kind === 'started') {
      return (
        <>
          <span className="font-medium">{UI.samples.started(nameOf(step.sample))}</span>
          <span className="flex gap-2">
            <button type="button" autoFocus className={`${CHOICE} bg-on-stage text-stage`} onClick={() => onContinue(step.sample)}>{UI.samples.carryOn}</button>
            <button type="button" className={`${CHOICE} bg-on-stage/15 hover:bg-on-stage/25`} onClick={() => void open(step.sample)}>{UI.samples.fresh}</button>
          </span>
        </>
      )
    }
    if (step.kind === 'chosen') {
      return (
        <>
          <span className="font-medium">{UI.samples.question(nameOf(step.sample))}</span>
          <button type="button" className={`${LINK} font-semibold`} onClick={() => void open(step.sample)}>{UI.samples.yes}</button>
          <button type="button" autoFocus className={`${LINK} text-on-stage/85`} onClick={() => setStep({ kind: 'offer' })}>{UI.samples.no}</button>
        </>
      )
    }
    if (step.kind === 'working') return <span className="font-medium">{UI.samples.working(nameOf(step.sample))}</span>
    if (step.kind === 'failed') return <span className="font-medium">{UI.samples.failed}</span>
    if (onDesk) return <span className="font-medium">{UI.samples.ready(nameOf(onDesk))}</span>
    return <><span className="text-lead font-semibold">{UI.samples.title}</span><span className="text-on-stage/85">{UI.samples.about}</span></>
  }

  const stateOf = (sample: SampleId): SampleState => {
    if ('sample' in step && step.sample === sample) return step.kind === 'started' ? 'chosen' : step.kind
    return onDesk === sample ? 'ready' : 'idle'
  }

  return (
    <section aria-label={UI.samples.title} className="rounded-3xl bg-linear-to-br from-stage to-stage-far p-5 text-on-stage shadow-lift">
      <div role="status" className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 text-body">{heading()}</div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-[1.45fr_1fr_1fr_1fr_1fr]">
        <SampleCard first icon={GraduationCap} {...UI.samples.school} state={stateOf(SCHOOL)} badge={isStarted(SCHOOL) ? UI.samples.inProgress : UI.samples.startHere} disabled={working} onPress={() => press(SCHOOL)} />
        {EXAMPLE_IDS.map((example) => (
          <SampleCard
            key={example} icon={ICONS[example]} {...UI.samples.sets[example]} state={stateOf(example)} disabled={working}
            onPress={() => press(example)}
          />
        ))}
      </div>
    </section>
  )
}
