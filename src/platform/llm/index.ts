import { z } from 'zod'
import type { Config } from '../config.ts'
import { createAnthropic } from './anthropic.ts'
import { createClaudeCode } from './claude-code.ts'
import { OutOfUsage } from './out-of-usage.ts'
import { toStrictSchema } from './strict-schema.ts'
import type { Completion, Llm } from './types.ts'

export { OutOfUsage } from './out-of-usage.ts'
export type { Llm } from './types.ts'

const PROVIDERS: Record<Config['LLM'], (config: Config) => Promise<Completion>> = {
  'claude-code': async (config) => createClaudeCode(config),
  anthropic: createAnthropic,
}

const ATTEMPTS = 3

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
      const jsonSchema = toStrictSchema(schema)
      let problem = ''
      for (let attempt = 1; ; attempt += 1) {
        try {
          return schema.parse(parseLoose(await complete({ system, prompt: prompt + problem, jsonSchema, effort })))
        } catch (error) {
          console.warn('The model did not give a usable answer:', error)
          if (attempt >= ATTEMPTS || error instanceof OutOfUsage) throw error
          problem = error instanceof z.ZodError ? `\n\nYour last answer was not valid: ${error.message}` : ''
        }
      }
    },
  }
}
