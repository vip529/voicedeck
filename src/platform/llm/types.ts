import type { ZodType } from 'zod'

export const EFFORTS = ['fast', 'smart'] as const
export type Effort = (typeof EFFORTS)[number]

export type Ask<T> = { system: string; prompt: string; schema: ZodType<T>; effort: Effort }
export type Llm = { ask: <T>(ask: Ask<T>) => Promise<T> }

/** What a provider has to supply. Parsing and retries are shared. */
export type Completion = (input: { system: string; prompt: string; jsonSchema: object; effort: Effort }) => Promise<unknown>
