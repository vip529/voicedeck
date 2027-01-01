import { Check, LoaderCircle, type LucideIcon } from 'lucide-react'

export type SampleState = 'idle' | 'chosen' | 'working' | 'ready'
type Props = {
  icon: LucideIcon
  name: string
  about: string
  /** The one to begin with stands out from the rest. */
  first?: boolean
  /** A word or two at the end of the card. */
  badge?: string
  state?: SampleState
  disabled?: boolean
  onPress: () => void
}

const LOOK = {
  first: { chosen: 'ring-3 ring-on-stage/45', card: 'max-lg:col-span-2 border-on-stage bg-on-stage text-stage', icon: 'bg-stage/10', about: 'text-stage/75' },
  other: { chosen: 'border-on-stage! bg-on-stage/25!', card: 'border-on-stage/25 bg-on-stage/10 enabled:hover:border-on-stage/60 enabled:hover:bg-on-stage/20', icon: 'bg-on-stage/15 max-sm:hidden', about: 'text-on-stage/85' },
} as const

/** One set of ready papers: what it is called and what is in it. */
export const SampleCard = ({ icon, name, about, first = false, badge, state = 'idle', disabled = false, onPress }: Props) => {
  const look = first ? LOOK.first : LOOK.other
  const Icon = state === 'working' ? LoaderCircle : state === 'ready' ? Check : icon
  return (
    <button
      type="button" disabled={disabled} onClick={onPress} aria-busy={state === 'working'}
      className={`flex min-h-16 items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition duration-200 enabled:hover:shadow-lift motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:translate-y-0 motion-safe:enabled:active:scale-[0.98] ${look.card} ${state === 'idle' ? '' : look.chosen} ${disabled && state === 'idle' ? 'opacity-50' : ''}`}
    >
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${look.icon}`}>
        <Icon aria-hidden="true" className={`size-4.5 ${state === 'working' ? 'animate-spin' : ''}`} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-tight font-semibold">{name}</span>
        <span className={`mt-1 block text-note leading-tight ${look.about}`}>{about}</span>
      </span>
      {badge && <span className="shrink-0 rounded-full bg-stage px-2.5 py-1 text-note leading-tight font-semibold whitespace-nowrap text-on-stage">{badge}</span>}
    </button>
  )
}
