import { Mic } from 'lucide-react'
import { UI } from '../copy/en.ts'

type Props = { onStart: (withMicrophone: boolean) => Promise<void> }

/** Browsers need one press before a page may listen or speak. This is that press. */
export const StartGate = ({ onStart }: Props) => (
  <div className="flex h-14 items-center gap-6">
    <button type="button" autoFocus onClick={() => void onStart(true)} className="flex h-14 items-center gap-3 rounded-full bg-active px-7 text-lead font-medium text-on-active shadow-lift">
      <Mic aria-hidden="true" className="size-5" />{UI.start.action}
    </button>
    <button type="button" onClick={() => void onStart(false)} className="text-body text-quiet underline decoration-1 underline-offset-4 hover:text-ink">{UI.start.silent}</button>
  </div>
)
