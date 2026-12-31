import { spawn } from 'node:child_process'
import { z } from 'zod'
import type { Config } from '../config.ts'
import type { Completion, Effort } from './types.ts'

const COMMAND = 'claude'
const ERROR_LIMIT = 400

/** Documents are written by strangers, so the model gets no tools and no project settings. The user settings hold the sign-in. */
const LOCKED_DOWN = ['--tools', '', '--strict-mcp-config', '--setting-sources', 'user', '--no-session-persistence']

const OutputSchema = z.object({ is_error: z.boolean().optional(), result: z.string().optional(), structured_output: z.unknown().optional() })

const runClaude = (args: string[], prompt: string, timeoutMs: number): Promise<string> =>
  new Promise((resolve, reject) => {
    const child = spawn(COMMAND, args, { stdio: ['pipe', 'pipe', 'pipe'], timeout: timeoutMs })
    const out: Buffer[] = []
    const err: Buffer[] = []
    child.stdout.on('data', (chunk: Buffer) => out.push(chunk))
    child.stderr.on('data', (chunk: Buffer) => err.push(chunk))
    child.on('error', reject)
    child.on('close', (code) => {
      const text = Buffer.concat(out).toString()
      if (code === 0) resolve(text)
      else reject(new Error(`Claude Code stopped (${code}): ${(Buffer.concat(err).toString() || text).slice(0, ERROR_LIMIT)}`))
    })
    child.stdin.end(prompt)
  })

export const createClaudeCode = (config: Config): Completion => {
  const models: Record<Effort, string> = { fast: config.LLM_FAST_MODEL, smart: config.LLM_SMART_MODEL }
  return async ({ system, prompt, jsonSchema, effort }) => {
    const args = [
      '-p', '--output-format', 'json', '--model', models[effort], '--system-prompt', system,
      '--json-schema', JSON.stringify(jsonSchema), ...LOCKED_DOWN,
    ]
    const output = OutputSchema.parse(JSON.parse(await runClaude(args, prompt, config.LLM_TIMEOUT_MS)))
    if (output.is_error) throw new Error(`Claude Code: ${output.result?.slice(0, ERROR_LIMIT) ?? 'unknown error'}`)
    return output.structured_output ?? output.result
  }
}
