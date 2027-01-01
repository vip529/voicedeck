import { z } from 'zod'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import type { Language } from '../../shared/contracts/session.ts'
import { joinSpokenDigits } from '../../shared/utils/digits.ts'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { request } from '../http.ts'
import { choose, type Heard } from './choose.ts'

const LISTEN_PATH = '/v1/listen'
const SPEAK_PATH = '/v2/speak'

const TranscriptSchema = z.object({
  results: z.object({
    channels: z.array(z.object({
      alternatives: z.array(z.object({ transcript: z.string() })).min(1),
    })).min(1),
  }),
})

export type Speech = {
  /** `terms` are words that are likely to be said, such as the names in the papers. */
  hear: (wav: Uint8Array, terms: readonly string[]) => Promise<Heard>
  speak: (text: string, language: Language) => Promise<Uint8Array>
}

export const createDeepgram = async (config: Config): Promise<Speech> => {
  const base = await findConnector(config, 'deepgram')
  const voices: Record<Language, string> = { en: config.VOICE_EN, hi: config.VOICE_HI }
  const ears: Record<Language, string> = { en: config.STT_EN, hi: config.STT_HI }

  const listen = async (wav: Uint8Array, language: Language, terms: readonly string[]): Promise<string> => {
    // Deepgram's own formatting is off, because it turns ten spoken digits into an American phone number.
    const query = new URLSearchParams([
      ['model', config.STT_MODEL], ['language', ears[language]], ['punctuate', 'true'], ['numerals', 'true'], ...terms.map((term) => ['keyterm', term]),
    ])
    const response = await request(`${base}${LISTEN_PATH}?${query}`, {
      method: 'POST', headers: { 'content-type': MEDIA_TYPES.wav }, body: Buffer.from(wav),
    })
    const best = TranscriptSchema.parse(await response.json()).results.channels[0]?.alternatives[0]
    return joinSpokenDigits(best?.transcript.trim() ?? '')
  }

  return {
    hear: async (wav, terms) => {
      const [en, hi] = await Promise.all([listen(wav, 'en', terms), listen(wav, 'hi', terms)])
      return choose({ en, hi })
    },
    speak: async (text, language) => {
      const response = await request(`${base}${SPEAK_PATH}?${new URLSearchParams({ model: voices[language] })}`, {
        method: 'POST', headers: { 'content-type': MEDIA_TYPES.json }, body: JSON.stringify({ text }),
      })
      return new Uint8Array(await response.arrayBuffer())
    },
  }
}
