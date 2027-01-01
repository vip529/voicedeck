import { LANGUAGES } from '../../../shared/constants/domain.ts'
import type { Command } from '../prompts/command.ts'
import type { Language } from '../../../shared/contracts/session.ts'
import { plainWords } from '../../../shared/utils/words.ts'

/** `plain` replies only make sense next to a question. The others say what they are about. */
type Reflex = { command: Command; plain?: boolean; words: Record<Language, readonly string[]> }

/** Short answers that need no model, so that "yes" feels instant. The whole sentence must match. */
const REFLEXES: readonly Reflex[] = [
  {
    command: { action: 'complete' },
    words: {
      en: ['fill my forms', 'fill in my forms', 'fill in all my forms', 'fill all my forms', 'complete my forms', 'complete all my forms'],
      hi: ['मेरे सारे फॉर्म भर दो', 'मेरे सारे फ़ॉर्म भर दो', 'सारे फॉर्म भर दो', 'सारे फ़ॉर्म भर दो', 'फॉर्म भर दो', 'फ़ॉर्म भर दो'],
    },
  },
  {
    command: { action: 'confirm' },
    words: { en: ['use that', 'yes use that', 'use that one', 'yes use that one'], hi: ['वही लिखो', 'यही लिखो', 'wahi likho', 'yahi likho'] },
  },
  {
    command: { action: 'cancel' },
    words: { en: ['skip', 'skip it', 'skip that', 'skip this one'], hi: ['छोड़ दो', 'इसे छोड़ दो', 'chhod do'] },
  },
  {
    command: { action: 'confirm' },
    plain: true,
    words: {
      en: ['yes', 'yes please', 'yeah', 'yep', 'sure', 'ok', 'okay', 'go ahead', 'yes go ahead', 'do it', 'yes do it', 'please do', 'confirm', 'save', 'save it', 'save changes', 'save the changes', 'apply'],
      hi: ['ok', 'okay', 'ओके', 'हाँ', 'हां', 'जी', 'जी हाँ', 'जी हां', 'हाँ जी', 'हां जी', 'ठीक है', 'कर दो', 'हाँ कर दो', 'हां कर दो', 'haan', 'haan ji', 'theek hai', 'kar do', 'haan kar do'],
    },
  },
  {
    command: { action: 'cancel' },
    plain: true,
    words: { en: ['no', 'nope', 'cancel', 'stop', 'no thanks', 'dont', 'never mind'], hi: ['नहीं', 'नही', 'मत करो', 'रहने दो', 'nahi', 'nahin', 'rehne do'] },
  },
  {
    command: { action: 'undo', everything: false },
    words: { en: ['undo', 'undo that', 'undo the last change', 'undo it', 'take it back'], hi: ['वापस करो', 'वापस कर दो', 'wapas karo', 'undo karo', 'undo कर दो', 'undo करो'] },
  },
  {
    command: { action: 'redo', everything: false },
    words: { en: ['redo', 'redo that', 'do it again', 'apply it again', 'redo it'], hi: ['फिर से करो', 'दोबारा करो', 'phir se karo'] },
  },
  {
    command: { action: 'redo', everything: true },
    words: { en: ['redo everything', 'redo all', 'redo it all'], hi: ['सब फिर से करो', 'sab phir se karo'] },
  },
  {
    command: { action: 'undo', everything: true },
    words: {
      en: ['undo everything', 'undo all', 'undo it all', 'undo all changes', 'undo all the changes', 'undo all of it'],
      hi: ['सब वापस करो', 'सब वापस कर दो', 'सब कुछ वापस करो', 'सब कुछ वापस कर दो', 'सब undo करो', 'सब undo कर दो', 'sab wapas karo', 'sab wapas kar do', 'sab undo karo', 'sab undo kar do'],
    },
  },
  {
    command: { action: 'startOver' },
    words: {
      en: [
        'clear', 'clear all', 'clear it', 'clear it all', 'clear everything', 'clear all the forms', 'clear all forms', 'clear the forms', 'clear my forms', 'clear every answer',
        'start over', 'start again', 'start afresh', 'start from scratch', 'start from the beginning', 'clear everything and start from scratch', 'clear everything and start over', 'reset', 'reset everything',
      ],
      hi: [
        'सब साफ करो', 'सब साफ़ करो', 'सब साफ कर दो', 'सब साफ़ कर दो', 'सब मिटा दो', 'सब कुछ मिटा दो', 'सब हटा दो', 'शुरू से करो', 'फिर से शुरू करो', 'नए सिरे से शुरू करो',
        'sab saaf karo', 'sab saaf kar do', 'sab mita do', 'sab clear karo', 'sab clear kar do', 'shuru se karo', 'phir se shuru karo',
      ],
    },
  },
  {
    command: { action: 'playback', what: 'repeat' },
    words: { en: ['repeat', 'repeat that', 'say that again', 'pardon'], hi: ['फिर से बोलो', 'दोबारा बोलो', 'phir se bolo'] },
  },
]

/** People put these in front of what they mean, as in "okay, redo". Alone, they may be the whole answer. */
const OPENINGS = new Set(['okay', 'ok', 'sorry', 'please', 'so', 'now', 'um', 'uh', 'hey', 'just', 'actually', 'alright', 'अच्छा', 'ओके'])
const CLOSINGS = new Set(['please', 'now', 'प्लीज', 'प्लीज़'])
/** The speech service writes "use that 1". */
const AS_A_WORD: Record<string, string> = { 1: 'one' }

const withoutOpening = (words: readonly string[]): readonly string[] => (words.length > 1 && OPENINGS.has(words[0] ?? '') ? withoutOpening(words.slice(1)) : words)
const withoutClosing = (words: readonly string[]): readonly string[] => (words.length > 1 && CLOSINGS.has(words.at(-1) ?? '') ? withoutClosing(words.slice(0, -1)) : words)

/** `language` is null for what is said the same way in both, such as "okay". */
type Found = { command: Command; language: Language | null; plain: boolean }

const lookUp = (text: string): Found | null => {
  for (const { command, words, plain = false } of REFLEXES) {
    const [language, another] = LANGUAGES.filter((each) => words[each].includes(text))
    if (language) return { command, language: another ? null : language, plain }
  }
  return null
}

const findIn = (sentence: string): Found | null => {
  const words = plainWords(sentence.replaceAll("'", '')).map((word) => AS_A_WORD[word] ?? word)
  return lookUp(words.join(' ')) ?? lookUp(withoutClosing(withoutOpening(words)).join(' '))
}

/** `other` is a second way to hear the same sentence. If each makes sense in its own language, the sound alone can't tell which one it was. */
export const findReflex = (sentence: string, other: string | null = null): Found | null => {
  const found = findIn(sentence)
  const second = other === null ? null : findIn(other)
  if (!found || !second) return found ?? second
  return { ...found, language: found.language === second.language ? found.language : null }
}
