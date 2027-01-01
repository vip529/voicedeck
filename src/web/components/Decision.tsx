import { UI } from '../copy/en.ts'
import type { Pending } from '../lib/pending.ts'

type Props = { pending: Pending; onTell: (sentence: string) => void }

/** Yes and no, in words that say what will happen. */
export const Decision = ({ pending, onTell }: Props) => {
  const { approve, decline, yes, no } = UI.pending[pending]
  return (
    <span className="ml-auto flex shrink-0 gap-1.5 whitespace-nowrap max-sm:w-full max-sm:justify-end">
      <button type="button" onClick={() => onTell(no)} className="h-9 rounded-full px-4 text-body font-medium text-quiet hover:bg-desk hover:text-neutral-900">{decline}</button>
      <button type="button" onClick={() => onTell(yes)} className="h-9 rounded-full bg-active px-5 text-body font-medium text-on-active">{approve}</button>
    </span>
  )
}
