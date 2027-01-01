import type { Language } from '../../../shared/contracts/session.ts'
import type { Speech } from '../../../platform/speech/deepgram.ts'

/** Shared by every desk, because most sentences are the same everywhere. */
const REMEMBERED_SOUNDS = 400

/** Turns sentences into sound, and remembers them. A sentence prepared in advance is heard without a pause. */
export const createVoice = (speech: Speech) => {
  const sounds = new Map<string, Promise<Uint8Array>>()

  const speak = (text: string, language: Language): Promise<Uint8Array> => {
    const key = `${language}:${text}`
    const sound = sounds.get(key) ?? speech.speak(text, language)
    // Setting it again moves it to the end, so the sentences used least are forgotten first.
    sounds.delete(key)
    sounds.set(key, sound)
    for (const old of [...sounds.keys()].slice(0, -REMEMBERED_SOUNDS)) sounds.delete(old)
    sound.catch(() => sounds.delete(key))
    return sound
  }

  const prepare = (language: Language, sentences: readonly string[]): void => sentences.forEach((text) => void speak(text, language).catch(() => undefined))

  return { speak, prepare }
}

export type Voice = ReturnType<typeof createVoice>
