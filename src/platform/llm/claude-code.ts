import { spawn } from 'node:child_process'
import type { Config } from '../config.ts'
import { readClaudeEvents } from './claude-events.ts'
import { type Completion, tiersOf } from './types.ts'

const COMMAND = 'claude'
const ERROR_LIMIT = 400

/** Documents are written by strangers, so the model gets no tools and no project settings. The user settings hold the sign-in. */
const LOCKED_DOWN = ['--tools', '', '--strict-mcp-config', '--setting-sources', 'user', '--no-session-persistence']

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
      // Its own events say best what went wrong, so they are used even when it stopped with an error.
      if (text.trim() !== '') resolve(text)
      else reject(new Error(`Claude Code stopped (${code}): ${Buffer.concat(err).toString().slice(0, ERROR_LIMIT)}`))
    })
    child.stdin.end(prompt)
  })

export const createClaudeCode = (config: Config): Completion => {
  const tiers = tiersOf(config)
  return async ({ system, prompt, jsonSchema, effort }) => {
    const { model, timeoutMs } = tiers[effort]
    const args = [
      '-p', '--output-format', 'stream-json', '--verbose', '--model', model, '--system-prompt', system,
      '--json-schema', JSON.stringify(jsonSchema), ...LOCKED_DOWN,
    ]
    return readClaudeEvents(await runClaude(args, prompt, timeoutMs))
  }
}
