import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { z } from 'zod'

export const AGENTS = ['conductor', 'analyst', 'editor'] as const
export type AgentName = (typeof AGENTS)[number]

export const STORE_KINDS = ['box', 'disk'] as const
export const DESK_MODES = ['one', 'everyone'] as const
export const LLM_KINDS = ['claude-code', 'anthropic'] as const

const ENV_FILE = '.env'

const ConfigSchema = z.object({
  PORT: z.coerce.number().int().default(8080),
  /** `one` desk for its owner, or a private one for `everyone` who visits. A visitor cannot reach the desk of the owner. */
  DESKS: z.enum(DESK_MODES).default('one'),
  /** Sentences and papers from one visitor. Only there to stop a machine. */
  REQUESTS_PER_HOUR: z.coerce.number().int().positive().default(400),
  /** A desk nobody looks at is put away, and comes back from Box when it is needed. */
  DESK_IDLE_MINUTES: z.coerce.number().positive().default(20),
  EXAMPLES_ROOT: z.string().default('examples'),

  STORE: z.enum(STORE_KINDS).default('box'),
  STORE_ROOT: z.string().default('VoiceDeck'),
  DISK_ROOT: z.string().default('.data'),

  LLM: z.enum(LLM_KINDS).default('claude-code'),
  /** Understands sentences. */
  LLM_FAST_MODEL: z.string().default('claude-haiku-5-5'),
  /** Reads papers. */
  LLM_SMART_MODEL: z.string().default('claude-sonnet-5-5'),
  LLM_FAST_TIMEOUT_MS: z.coerce.number().default(15_000),
  LLM_SMART_TIMEOUT_MS: z.coerce.number().default(120_000),

  GATEWAY_HOST: z.string().default('http://sprite.internal'),
  BOX_URL: z.string().optional(),
  DEEPGRAM_URL: z.string().optional(),
  ANTHROPIC_URL: z.string().optional(),
  RESEND_URL: z.string().optional(),

  /** Who hears about it when the Claude account has no money left. Nobody, if it is empty. */
  ALERT_EMAIL: z.string().optional(),
  ALERT_FROM: z.string().default('VoiceDeck <onboarding@resend.dev>'),

  STT_MODEL: z.string().default('nova-3'),
  /** Every sentence is heard with both. One ear for all languages takes an Indian accent for Telugu or Bengali. */
  STT_EN: z.string().default('en-IN'),
  STT_HI: z.string().default('hi'),
  VOICE_EN: z.string().default('flux-priya-en'),
  VOICE_HI: z.string().default('flux-shreya-hi'),

  WEB_ROOT: z.string().default('dist'),

  ANALYST_BELL: z.string().default('http://http--voicedeck-analyst--default.sprite.internal/ring'),
  EDITOR_BELL: z.string().default('http://http--voicedeck-editor--default.sprite.internal/ring'),
  POLL_MS: z.coerce.number().default(700),
  WATCH_MS: z.coerce.number().default(6_000),
  /** For saying when something happens. */
  TIME_ZONE: z.string().default('Asia/Kolkata'),
  AWAKE_MINUTES: z.coerce.number().default(20),
  TASK_TIMEOUT_MS: z.coerce.number().default(300_000),
})

export type Config = z.infer<typeof ConfigSchema>

/** For the agents. Settings can also be in a file, and what is set outside of it wins. */
export const loadConfig = (): Config => {
  if (existsSync(ENV_FILE)) loadEnvFile(ENV_FILE)
  return readConfig()
}

export const readConfig = (env: NodeJS.ProcessEnv = process.env): Config => ConfigSchema.parse(env)
