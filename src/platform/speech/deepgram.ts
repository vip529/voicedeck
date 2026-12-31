import { z } from 'zod'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import type { Language } from '../../shared/contracts/session.ts'
import { joinSpokenDigits } from '../../shared/utils/digits.ts'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { request } from '../http.ts'

const LISTEN_PATH = '/v1/listen'
const SPEAK_PATH = '/v2/speak'
const HINDI = 'hi'

const TranscriptSchema = z.object({
  results: z.object({
    channels: z.array(z.object({
      alternatives: z.array(z.object({ transcript: z.string(), languages: z.array(z.string()).optional() })).min(1),
    })).min(1),
  }),
})

export type Heard = { text: string; language: Language }
export type Speech = {
  hear: (wav: Uint8Array) => Promise<Heard>
  speak: (text: string, language: Language) => Promise<Uint8Array>
}

export const createDeepgram = async (config: Config): Promise<Speech> => {
  const base = await findConnector(config, 'deepgram')
  const voices: Record<Language, string> = { en: config.VOICE_EN, hi: config.VOICE_HI }
  // Deepgram's own formatting is off, because it turns ten spoken digits into an American phone number.
  const listenQuery = new URLSearchParams({ model: config.STT_MODEL, language: config.STT_LANGUAGE, punctuate: 'true', numerals: 'true' })
  return {
    hear: async (wav) => {
      const response = await request(`${base}${LISTEN_PATH}?${listenQuery}`, {
        method: 'POST', headers: { 'content-type': MEDIA_TYPES.wav }, body: Buffer.from(wav),
      })
      const best = TranscriptSchema.parse(await response.json()).results.channels[0]?.alternatives[0]
      return { text: joinSpokenDigits(best?.transcript.trim() ?? ''), language: best?.languages?.[0] === HINDI ? 'hi' : 'en' }
    },
    speak: async (text, language) => {
      const response = await request(`${base}${SPEAK_PATH}?${new URLSearchParams({ model: voices[language] })}`, {
        method: 'POST', headers: { 'content-type': MEDIA_TYPES.json }, body: JSON.stringify({ text }),
      })
      return new Uint8Array(await response.arrayBuffer())
    },
  }
}
