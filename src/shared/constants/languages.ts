import type { Language } from '../contracts/session.ts'

export const DEVANAGARI = /\p{Script=Devanagari}/u

/** Small words that only one of the languages has. The name of a person or a place has none of them, however it was heard. */
export const MARKERS: Record<Language, ReadonlySet<string>> = {
  en: new Set([
    'the', 'is', 'are', 'was', 'my', 'me', 'i', 'it', 'its', 'this', 'that', 'these', 'those', 'them', 'both', 'all', 'everything', 'everywhere',
    'what', 'whats', 'where', 'wheres', 'which', 'who', 'why', 'how', 'and', 'but', 'not', 'dont', 'in', 'of', 'for', 'from', 'with', 'left',
    'show', 'change', 'make', 'write', 'put', 'use', 'leave', 'take', 'give', 'explain', 'tell', 'say', 'open', 'go', 'next', 'back', 'again',
  ]),
  hi: new Set([
    'हां', 'हाँ', 'नहीं', 'नही', 'जी', 'ठीक', 'है', 'हैं', 'हूं', 'हूँ', 'था', 'थी', 'का', 'की', 'के', 'को', 'से', 'में', 'पर', 'और', 'या', 'भी', 'तो', 'ही',
    'मेरा', 'मेरी', 'मेरे', 'मुझे', 'मैं', 'मैंने', 'आप', 'अब', 'सब', 'कुछ', 'यह', 'ये', 'वह', 'वो', 'वही', 'यही', 'इसे', 'उसे',
    'क्या', 'कहां', 'कहाँ', 'कौन', 'कैसे', 'क्यों', 'कितना', 'कर', 'करो', 'करना', 'दो', 'दीजिए', 'कीजिए', 'भर', 'भरो', 'लिखो', 'बोलो', 'बताओ', 'बदलो', 'हटाओ', 'मिटाओ', 'मत', 'वापस', 'फिर',
  ]),
}

/** Saying one of these asks for a language, whatever language it is said in. */
export const LANGUAGE_NAMES: ReadonlySet<string> = new Set(['hindi', 'english', 'हिंदी', 'हिन्दी', 'अंग्रेजी', 'अंग्रेज़ी', 'इंग्लिश'])
