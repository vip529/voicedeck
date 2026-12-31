import { z } from 'zod'
import { OutOfUsage } from './out-of-usage.ts'

const TOO_MANY_REQUESTS = 429
const REJECTED = 'rejected'
const SAYS_LIMIT = /\blimit\b/i

const LimitSchema = z.object({
  type: z.literal('rate_limit_event'),
  rate_limit_info: z.object({ status: z.string(), resetsAt: z.number().optional() }),
})
const ResultSchema = z.object({
  type: z.literal('result'),
  is_error: z.boolean().optional(),
  api_error_status: z.number().nullish(),
  result: z.string().optional(),
  structured_output: z.unknown().optional(),
})

const parseLine = (line: string): unknown => {
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}

const firstOf = <T>(events: readonly unknown[], schema: z.ZodType<T>, accept: (event: T) => boolean = () => true): T | undefined =>
  events.map((event) => schema.safeParse(event).data).find((event) => event !== undefined && accept(event))

/** Claude Code prints one JSON event per line. Returns the answer, or throws what really went wrong. */
export const readClaudeEvents = (output: string): unknown => {
  const events = output.split('\n').filter(Boolean).map(parseLine)
  const answer = firstOf(events, ResultSchema)
  if (answer && !answer.is_error) return answer.structured_output ?? answer.result

  const rejected = firstOf(events, LimitSchema, ({ rate_limit_info: { status } }) => status === REJECTED)
  const isLimit = answer?.api_error_status === TOO_MANY_REQUESTS || SAYS_LIMIT.test(answer?.result ?? '')
  if (rejected || isLimit) {
    const seconds = rejected?.rate_limit_info.resetsAt
    throw new OutOfUsage(seconds ? new Date(seconds * 1000).toISOString() : null)
  }
  throw new Error(answer?.result || 'It gave no answer.')
}
