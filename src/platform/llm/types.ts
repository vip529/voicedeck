import type { ZodType } from 'zod'
import type { Config } from '../config.ts'

export const EFFORTS = ['fast', 'smart'] as const
export type Effort = (typeof EFFORTS)[number]

export type Ask<T> = { system: string; prompt: string; schema: ZodType<T>; effort: Effort }
export type Llm = { ask: <T>(ask: Ask<T>) => Promise<T> }

/** What a provider has to supply. Parsing and retries are shared. */
export type Completion = (input: { system: string; prompt: string; jsonSchema: object; effort: Effort }) => Promise<unknown>

/** A person waits for a "fast" answer, so it also gives up sooner. */
export const tiersOf = (config: Config): Record<Effort, { model: string; timeoutMs: number }> => ({
  fast: { model: config.LLM_FAST_MODEL, timeoutMs: config.LLM_FAST_TIMEOUT_MS },
  smart: { model: config.LLM_SMART_MODEL, timeoutMs: config.LLM_SMART_TIMEOUT_MS },
})
