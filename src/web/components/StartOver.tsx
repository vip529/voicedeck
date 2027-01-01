import { useState } from 'react'
import { UI } from '../copy/en.ts'

type Props = { offer: string; onConfirm: () => Promise<void> }

const LINK = 'text-body underline decoration-1 underline-offset-4'

/** Clearing every answer cannot be undone, so it asks once more. */
export const StartOver = ({ offer, onConfirm }: Props) => {
  const [step, setStep] = useState<'offer' | 'asking' | 'clearing'>('offer')
  if (step === 'offer') return <button type="button" className={`${LINK} opacity-75 hover:opacity-100`} onClick={() => setStep('asking')}>{offer}</button>
  if (step === 'clearing') return <p className="text-body opacity-75">{UI.startOver.clearing}</p>
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body">
      <span>{UI.startOver.question}</span>
      <button
        type="button" className={`${LINK} font-semibold`}
        onClick={() => {
          setStep('clearing')
          void onConfirm().finally(() => setStep('offer'))
        }}
      >
        {UI.startOver.yes}
      </button>
      <button type="button" autoFocus className={`${LINK} opacity-75 hover:opacity-100`} onClick={() => setStep('offer')}>{UI.startOver.no}</button>
    </p>
  )
}
