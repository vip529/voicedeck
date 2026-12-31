import { z } from 'zod'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { HttpError, request } from '../http.ts'
import { OutOfUsage } from './out-of-usage.ts'
import { type Completion, tiersOf } from './types.ts'

const MESSAGES_PATH = '/v1/messages'
const API_VERSION = '2023-06-01'
const TOO_MANY_REQUESTS = 429
const MAX_TOKENS = 8_000
const TOOL_NAME = 'answer'

const ResponseSchema = z.object({ content: z.array(z.object({ type: z.string(), input: z.unknown().optional() })) })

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
        model, max_tokens: MAX_TOKENS, system, messages: [{ role: 'user', content: prompt }],
        tools: [{ name: TOOL_NAME, description: 'Give the answer.', input_schema: jsonSchema }],
        tool_choice: { type: 'tool', name: TOOL_NAME },
      }),
    }).catch((error: unknown) => {
      throw error instanceof HttpError && error.status === TOO_MANY_REQUESTS ? new OutOfUsage(null) : error
    })
    const { content } = ResponseSchema.parse(await response.json())
    return content.find((block) => block.type === 'tool_use')?.input
  }
}
