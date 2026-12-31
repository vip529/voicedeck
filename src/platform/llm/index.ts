import { z } from 'zod'
import type { Config } from '../config.ts'
import { createAnthropic } from './anthropic.ts'
import { createClaudeCode } from './claude-code.ts'
import type { Completion, Llm } from './types.ts'

export type { Llm } from './types.ts'

const PROVIDERS: Record<Config['LLM'], (config: Config) => Promise<Completion>> = {
  'claude-code': async (config) => createClaudeCode(config),
  anthropic: createAnthropic,
}

const ATTEMPTS = 2

const parseLoose = (value: unknown): unknown => {
  if (typeof value !== 'string') return value
  const start = value.indexOf('{')
  const end = value.lastIndexOf('}')
  return JSON.parse(value.slice(start, end + 1))
}

export const createLlm = async (config: Config): Promise<Llm> => {
  const complete = await PROVIDERS[config.LLM](config)
  return {
    ask: async ({ system, prompt, schema, effort }) => {
      const jsonSchema = z.toJSONSchema(schema, { target: 'draft-7' })
      let problem = ''
      for (let attempt = 1; ; attempt += 1) {
        const output = await complete({ system, prompt: prompt + problem, jsonSchema, effort })
        try {
          return schema.parse(parseLoose(output))
        } catch (error) {
          if (attempt >= ATTEMPTS) throw error
          problem = `\n\nYour last answer was not valid: ${error instanceof Error ? error.message : String(error)}`
        }
      }
    },
  }
}
