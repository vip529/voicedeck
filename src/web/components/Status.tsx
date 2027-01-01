import { LoaderCircle } from 'lucide-react'
import { UI } from '../copy/en.ts'

export type TalkState = keyof typeof UI.status

const LOOK: Record<TalkState, { text: string; dot: string }> = {
  listening: { text: 'text-sure', dot: 'bg-sure' },
  hearing: { text: 'text-active', dot: 'bg-active animate-pulse' },
  thinking: { text: 'text-quiet', dot: '' },
  reading: { text: 'text-quiet', dot: '' },
  writing: { text: 'text-quiet', dot: '' },
  speaking: { text: 'text-quiet', dot: 'bg-ink' },
  paused: { text: 'text-quiet', dot: 'bg-faint' },
  outOfMoney: { text: 'text-unsure', dot: 'bg-unsure' },
  muted: { text: 'text-unsure', dot: 'bg-unsure' },
}

/** Whose turn it is, in words. */
export const Status = ({ state }: { state: TalkState }) => {
  const { text, dot } = LOOK[state]
  return (
    <p role="status" className={`flex items-center gap-2 text-note font-medium transition-colors ${text}`}>
      {dot ? <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} /> : <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />}
      {UI.status[state]}
    </p>
  )
}
