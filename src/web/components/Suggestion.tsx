import { UI } from '../copy/en.ts'

type Props = { sentence: string; onSay: () => void }

/** One thing worth trying next, for someone who does not know what to say. */
export const Suggestion = ({ sentence, onSay }: Props) => (
  <p className="flex max-w-full items-baseline gap-2 text-body text-quiet">
    <span className="shrink-0">{UI.suggestions.title}</span>
    <button type="button" onClick={onSay} className="min-w-0 text-left font-medium text-balance text-active underline decoration-1 underline-offset-4 max-sm:line-clamp-2">“{sentence}”</button>
  </p>
)
