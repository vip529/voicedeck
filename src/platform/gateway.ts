import { z } from 'zod'
import type { Config } from './config.ts'
import { request } from './http.ts'

const PROVIDERS = { box: 'BOX_URL', deepgram: 'DEEPGRAM_URL', anthropic: 'ANTHROPIC_URL', resend: 'RESEND_URL' } as const satisfies Record<string, keyof Config>

export type Provider = keyof typeof PROVIDERS

const ListingSchema = z.object({
  connections: z.array(z.object({ provider: z.string(), gateway_base_url: z.string().nullish() })),
})

const LIST_PATH = '/v1/gateway/list'

/** Finds a Sprites connector. The credential stays with Fly.io; this process only ever sees a URL. */
export const findConnector = async (config: Config, provider: Provider): Promise<string> => {
  const override = config[PROVIDERS[provider]]
  if (override) return override
  const listing = ListingSchema.parse(await (await request(config.GATEWAY_HOST + LIST_PATH)).json())
  const url = listing.connections.find((item) => item.provider === provider)?.gateway_base_url
  if (!url) throw new Error(`This Sprite has no access to the ${provider} connector.`)
  return url
}
