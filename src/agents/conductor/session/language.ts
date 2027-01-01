import { DEVANAGARI, LANGUAGE_NAMES, MARKERS } from '../../../shared/constants/languages.ts'
import type { Language } from '../../../shared/contracts/session.ts'
import { plainWords } from '../../../shared/utils/words.ts'

/** Hindi typed in English letters has no small words to go by, so it takes a few words to trust the model. */
const ENOUGH_WORDS = 3

const spokenLanguage = (words: readonly string[]): Language | null => {
  if (words.some((word) => MARKERS.hi.has(word))) return 'hi'
  return words.some((word) => MARKERS.en.has(word)) ? 'en' : null
}

/** The conversation follows the language spoken last. A name or a misheard word belongs to no language, so it changes nothing. */
export const settleLanguage = (sentence: string, wanted: Language, current: Language): Language => {
  const words = plainWords(sentence.replaceAll("'", ''))
  if (words.some((word) => LANGUAGE_NAMES.has(word))) return wanted
  const spoken = spokenLanguage(words)
  if (spoken !== null) return spoken === wanted ? wanted : current
  const isTyped = wanted === 'hi' && words.length >= ENOUGH_WORDS && !DEVANAGARI.test(sentence)
  return isTyped ? wanted : current
}
