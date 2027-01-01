import { DEVANAGARI, MARKERS } from '../../shared/constants/languages.ts'
import type { Language } from '../../shared/contracts/session.ts'
import { plainWords } from '../../shared/utils/words.ts'

/** `other` is how the same sound was heard by the ears for the other language, if that is different. */
export type Heard = { text: string; language: Language; other: string | null }

const isHindi = (english: readonly string[], hindi: readonly string[]): boolean => {
  const written = hindi.filter((word) => DEVANAGARI.test(word))
  if (written.length === 0) return false
  // English ears skip the Hindi words, so what they heard is shorter.
  return written.some((word) => MARKERS.hi.has(word)) || english.length === 0 || (written.length > 1 && english.length < hindi.length)
}

/** Every sentence is heard twice, once with English ears and once with Hindi ears. One of them understood it. */
export const choose = (heard: Record<Language, string>): Heard => {
  const english = plainWords(heard.en)
  const hindi = plainWords(heard.hi)
  const language: Language = isHindi(english, hindi) || english.length === 0 ? 'hi' : 'en'
  const other = language === 'hi' ? heard.en : heard.hi
  return {
    text: heard[language],
    language: DEVANAGARI.test(heard[language]) ? 'hi' : 'en',
    other: other === '' || english.join(' ') === hindi.join(' ') ? null : other,
  }
}
