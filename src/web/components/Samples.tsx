import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { EXAMPLE_IDS, type ExampleId } from '../../shared/constants/examples.ts'
import { UI } from '../copy/en.ts'

type Props = {
  /** Papers that are already there are only replaced after a question. */
  deskIsEmpty: boolean
  onOpenSchool: () => void
  onUse: (example: ExampleId) => Promise<void>
}
type Step = { kind: 'offer' | 'failed' } | { kind: 'asking' | 'working'; example: ExampleId }

const CHIP = 'flex h-10 items-center rounded-full border px-4.5 font-medium whitespace-nowrap transition-colors'
const LINK = 'underline decoration-1 underline-offset-4'

/** Papers of invented people, for someone who wants to see what VoiceDeck does before finding their own. */
export const Samples = ({ deskIsEmpty, onOpenSchool, onUse }: Props) => {
  const [step, setStep] = useState<Step>({ kind: 'offer' })

  const use = async (example: ExampleId): Promise<void> => {
    setStep({ kind: 'working', example })
    try {
      await onUse(example)
      setStep({ kind: 'offer' })
    } catch (error) {
      console.error('The ready papers did not arrive:', error)
      setStep({ kind: 'failed' })
    }
  }

  if (step.kind === 'working') {
    return (
      <p role="status" className="flex min-h-10 items-center gap-2.5 text-body text-quiet">
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />{UI.samples.working(UI.samples.names[step.example])}
      </p>
    )
  }
  if (step.kind === 'asking') {
    return (
      <p className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 text-body">
        <span>{UI.samples.question(UI.samples.names[step.example])}</span>
        <button type="button" className={`${LINK} font-medium text-active`} onClick={() => void use(step.example)}>{UI.samples.yes}</button>
        <button type="button" autoFocus className={`${LINK} text-quiet`} onClick={() => setStep({ kind: 'offer' })}>{UI.samples.no}</button>
      </p>
    )
  }
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-2.5 text-body">
      <p className="mr-1 text-quiet">{step.kind === 'failed' ? UI.samples.failed : UI.samples.title}</p>
      <button type="button" onClick={onOpenSchool} className={`${CHIP} gap-2 border-active/40 bg-active-wash text-active hover:border-active`}>
        {UI.samples.school}<ArrowRight aria-hidden="true" className="size-4" />
      </button>
      {EXAMPLE_IDS.map((example) => (
        <button
          key={example} type="button" onClick={() => { if (deskIsEmpty) void use(example); else setStep({ kind: 'asking', example }) }}
          className={`${CHIP} border-faint/70 hover:border-active hover:bg-active-wash`}
        >
          {UI.samples.names[example]}
        </button>
      ))}
    </div>
  )
}
