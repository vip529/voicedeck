import { plainWords } from '../../shared/utils/words.ts'
import type { Language } from '../../shared/contracts/session.ts'

/** `other` is how the same sound was heard by the ears for the other language, if that is different. */
export type Heard = { text: string; language: Language; other: string | null }

const DEVANAGARI = /\p{Script=Devanagari}/u

/** Small words that only real Hindi has. A name that is merely written in Hindi letters has none of them. */
const HINDI_MARKERS = new Set([
  'हां', 'हाँ', 'नहीं', 'नही', 'जी', 'ठीक', 'है', 'हैं', 'हूं', 'हूँ', 'था', 'थी', 'का', 'की', 'के', 'को', 'से', 'में', 'पर', 'और', 'या', 'भी', 'तो', 'ही',
  'मेरा', 'मेरी', 'मेरे', 'मुझे', 'मैं', 'मैंने', 'आप', 'अब', 'सब', 'कुछ', 'यह', 'ये', 'वह', 'वो', 'वही', 'यही', 'इसे', 'उसे',
  'क्या', 'कहां', 'कहाँ', 'कौन', 'कैसे', 'क्यों', 'कितना', 'कर', 'करो', 'करना', 'दो', 'दीजिए', 'कीजिए', 'भर', 'भरो', 'लिखो', 'बोलो', 'बताओ', 'बदलो', 'हटाओ', 'मिटाओ', 'मत', 'वापस', 'फिर',
])

const isHindi = (english: readonly string[], hindi: readonly string[]): boolean => {
  const written = hindi.filter((word) => DEVANAGARI.test(word))
  if (written.length === 0) return false
  // English ears skip the Hindi words, so what they heard is shorter.
  return written.some((word) => HINDI_MARKERS.has(word)) || english.length === 0 || (written.length > 1 && english.length < hindi.length)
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
