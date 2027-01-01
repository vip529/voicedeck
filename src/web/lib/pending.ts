import type { SessionState } from '../../shared/contracts/session.ts'

/** What a yes would do right now. Each has its own words on the buttons. */
export const PENDING = ['clear', 'change', 'copy', 'answer'] as const
export type Pending = (typeof PENDING)[number]

/** In the order in which the Conductor takes a yes. */
export const pendingOf = ({ startingOver, preview, share, question }: SessionState): Pending | null => {
  if (startingOver) return 'clear'
  if (preview) return 'change'
  if (share) return 'copy'
  return question?.suggestion ? 'answer' : null
}
