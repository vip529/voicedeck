import { z } from 'zod'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { request } from '../http.ts'
import type { Completion, Effort } from './types.ts'

const MESSAGES_PATH = '/v1/messages'
const API_VERSION = '2023-06-01'
const MAX_TOKENS = 8_000
const TOOL_NAME = 'answer'

const ResponseSchema = z.object({ content: z.array(z.object({ type: z.string(), input: z.unknown().optional() })) })

export const createAnthropic = async (config: Config): Promise<Completion> => {
  const base = await findConnector(config, 'anthropic')
  const models: Record<Effort, string> = { fast: config.LLM_FAST_MODEL, smart: config.LLM_SMART_MODEL }
  return async ({ system, prompt, jsonSchema, effort }) => {
    const response = await request(base + MESSAGES_PATH, {
      method: 'POST',
      timeoutMs: config.LLM_TIMEOUT_MS,
      headers: { 'content-type': 'application/json', 'anthropic-version': API_VERSION },
      body: JSON.stringify({
        model: models[effort], max_tokens: MAX_TOKENS, system, messages: [{ role: 'user', content: prompt }],
        tools: [{ name: TOOL_NAME, description: 'Give the answer.', input_schema: jsonSchema }],
        tool_choice: { type: 'tool', name: TOOL_NAME },
      }),
    })
    const { content } = ResponseSchema.parse(await response.json())
    return content.find((block) => block.type === 'tool_use')?.input
  }
}
