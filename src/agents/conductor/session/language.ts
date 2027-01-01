import type { Language } from '../../../shared/contracts/session.ts'
import { plainWords } from '../../../shared/utils/words.ts'

/** "Okay, use that" is said in every language, and a name belongs to none. Only a real sentence changes the language of the conversation. */
const ENOUGH_WORDS: Record<Language, number> = { en: 4, hi: 2 }

export const settleLanguage = (sentence: string, wanted: Language, current: Language): Language =>
  plainWords(sentence).length >= ENOUGH_WORDS[wanted] ? wanted : current
