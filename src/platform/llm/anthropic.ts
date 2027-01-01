import { z } from 'zod'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { HttpError, request } from '../http.ts'
import { OutOfUsage } from './out-of-usage.ts'
import { type Completion, tiersOf } from './types.ts'

const MESSAGES_PATH = '/v1/messages'
const API_VERSION = '2023-06-01'
const PAYMENT_REQUIRED = 402
const TOO_MANY_REQUESTS = 429
/** A linked account without money left, or at its spending cap, gets a 402. A key is refused like any bad request, and only the words tell. */
const SAYS_SPENT = /usage limit|spend limit|credit balance/i
const MAX_TOKENS = 16_000
const TOOL_NAME = 'answer'

/** These models choose their own tool, so the prompt has to ask for it. */
const ANSWER_WITH_TOOL = `Give your answer only by calling the tool "${TOOL_NAME}", exactly once.`

const ResponseSchema = z.object({ content: z.array(z.object({ type: z.string(), input: z.unknown().optional() })) })

/** Says what really went wrong. There is no other provider to turn to, on purpose. */
export const explainRefusal = (error: unknown): unknown => {
  if (!(error instanceof HttpError)) return error
  if (error.status === PAYMENT_REQUIRED || (error.status !== TOO_MANY_REQUESTS && SAYS_SPENT.test(error.message))) return new OutOfUsage(null, true)
  return error.status === TOO_MANY_REQUESTS ? new OutOfUsage(null) : error
}

export const createAnthropic = async (config: Config): Promise<Completion> => {
  const base = await findConnector(config, 'anthropic')
  const tiers = tiersOf(config)
  return async ({ system, prompt, jsonSchema, effort }) => {
    const { model, timeoutMs } = tiers[effort]
    const response = await request(base + MESSAGES_PATH, {
      method: 'POST',
      timeoutMs,
      headers: { 'content-type': 'application/json', 'anthropic-version': API_VERSION },
      body: JSON.stringify({
        model, max_tokens: MAX_TOKENS, system: `${system}\n\n${ANSWER_WITH_TOOL}`, messages: [{ role: 'user', content: prompt }],
        tools: [{ name: TOOL_NAME, description: 'Give the answer.', strict: true, input_schema: jsonSchema }],
        tool_choice: { type: 'auto' },
      }),
    }).catch((error: unknown) => {
      throw explainRefusal(error)
    })
    const { content } = ResponseSchema.parse(await response.json())
    return content.find((block) => block.type === 'tool_use')?.input
  }
}
