import { z } from 'zod'
import type { Config } from './config.ts'
import { request } from './http.ts'

/** `names` are the connectors that can do the job, best first. Claude can be billed to a linked account, or run on an API key. */
const PROVIDERS = {
  box: { setting: 'BOX_URL', names: ['box'] },
  deepgram: { setting: 'DEEPGRAM_URL', names: ['deepgram'] },
  anthropic: { setting: 'ANTHROPIC_URL', names: ['claude', 'anthropic'] },
  resend: { setting: 'RESEND_URL', names: ['resend'] },
} as const satisfies Record<string, { setting: keyof Config; names: readonly string[] }>

export type Provider = keyof typeof PROVIDERS

const ListingSchema = z.object({
  connections: z.array(z.object({ provider: z.string(), gateway_base_url: z.string().nullish() })),
})

const LIST_PATH = '/v1/gateway/list'

/** Finds a Sprites connector. The credential stays with Fly.io; this process only ever sees a URL. */
export const findConnector = async (config: Config, provider: Provider): Promise<string> => {
  const { setting, names } = PROVIDERS[provider]
  const override = config[setting]
  if (override) return override
  const listing = ListingSchema.parse(await (await request(config.GATEWAY_HOST + LIST_PATH)).json())
  const url = names.flatMap((name) => listing.connections.filter((item) => item.provider === name)).find((item) => item.gateway_base_url)?.gateway_base_url
  if (!url) throw new Error(`This Sprite has no access to a connector for ${provider}: ${names.join(' or ')}.`)
  return url
}
