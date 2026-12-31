import { z } from 'zod'
import { ENTITIES } from '../shared/constants/domain.ts'

export const AGENTS = ['conductor', 'analyst', 'editor'] as const
export type AgentName = (typeof AGENTS)[number]

export const STORE_KINDS = ['box', 'disk'] as const
export const LLM_KINDS = ['claude-code', 'anthropic'] as const

const ConfigSchema = z.object({
  PORT: z.coerce.number().int().default(8080),
  STORE: z.enum(STORE_KINDS).default('box'),
  STORE_ROOT: z.string().default('VoiceDeck'),
  DISK_ROOT: z.string().default('.data'),

  LLM: z.enum(LLM_KINDS).default('claude-code'),
  LLM_FAST_MODEL: z.string().default('sonnet'),
  LLM_SMART_MODEL: z.string().default('sonnet'),
  LLM_FAST_TIMEOUT_MS: z.coerce.number().default(15_000),
  LLM_SMART_TIMEOUT_MS: z.coerce.number().default(60_000),

  GATEWAY_HOST: z.string().default('http://sprite.internal'),
  BOX_URL: z.string().optional(),
  DEEPGRAM_URL: z.string().optional(),
  ANTHROPIC_URL: z.string().optional(),

  STT_MODEL: z.string().default('nova-3'),
  STT_LANGUAGE: z.string().default('multi'),
  VOICE_EN: z.string().default('flux-priya-en'),
  VOICE_HI: z.string().default('flux-shreya-hi'),

  SPEAKER: z.enum(ENTITIES).default('father'),
  WEB_ROOT: z.string().default('dist'),

  ANALYST_BELL: z.string().default('http://http--voicedeck-analyst--default.sprite.internal/ring'),
  EDITOR_BELL: z.string().default('http://http--voicedeck-editor--default.sprite.internal/ring'),
  POLL_MS: z.coerce.number().default(700),
  WATCH_MS: z.coerce.number().default(6_000),
  AWAKE_MINUTES: z.coerce.number().default(20),
  TASK_TIMEOUT_MS: z.coerce.number().default(180_000),
})

export type Config = z.infer<typeof ConfigSchema>

export const readConfig = (env: NodeJS.ProcessEnv = process.env): Config => ConfigSchema.parse(env)
