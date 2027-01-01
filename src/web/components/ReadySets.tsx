import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { EXAMPLE_IDS, type ExampleId } from '../../shared/constants/examples.ts'
import { UI } from '../copy/en.ts'

type Props = {
  /** Papers that are already there are only replaced after a question. */
  empty: boolean
  onUse: (example: ExampleId) => Promise<void>
}
type Step = { kind: 'offer' | 'failed' } | { kind: 'asking' | 'working'; example: ExampleId }

const LINK = 'underline decoration-1 underline-offset-4'

/** Papers of invented people, for someone who wants to see what VoiceDeck does before finding their own. */
export const ReadySets = ({ empty, onUse }: Props) => {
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
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />{UI.examples.working(UI.examples.names[step.example])}
      </p>
    )
  }
  if (step.kind === 'asking') {
    return (
      <p className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 text-body">
        <span>{UI.examples.question(UI.examples.names[step.example])}</span>
        <button type="button" className={`${LINK} font-medium text-active`} onClick={() => void use(step.example)}>{UI.examples.yes}</button>
        <button type="button" autoFocus className={`${LINK} text-quiet`} onClick={() => setStep({ kind: 'offer' })}>{UI.examples.no}</button>
      </p>
    )
  }
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-3 text-body">
      <p className="mr-1 text-quiet">{step.kind === 'failed' ? UI.examples.failed : empty ? UI.examples.title : UI.examples.another}</p>
      {EXAMPLE_IDS.map((example) => (
        <button
          key={example} type="button" onClick={() => { if (empty) void use(example); else setStep({ kind: 'asking', example }) }}
          className="h-10 rounded-full border border-faint/70 px-4.5 font-medium whitespace-nowrap transition-colors hover:border-active hover:bg-active-wash"
        >
          {UI.examples.names[example]}
        </button>
      ))}
    </div>
  )
}
