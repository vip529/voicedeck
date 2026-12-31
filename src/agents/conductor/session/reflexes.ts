import type { Command } from '../prompts/command.ts'
import type { Language } from '../../../shared/contracts/session.ts'

type Reflex = { command: Command; words: Record<Language, readonly string[]> }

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
    words: {
      en: ['yes', 'yes please', 'yeah', 'yep', 'sure', 'ok', 'okay', 'go ahead', 'yes go ahead', 'do it', 'yes do it', 'please do', 'confirm', 'use that', 'yes use that', 'apply'],
      hi: ['हाँ', 'हां', 'जी', 'जी हाँ', 'जी हां', 'हाँ जी', 'हां जी', 'ठीक है', 'कर दो', 'हाँ कर दो', 'हां कर दो', 'haan', 'haan ji', 'theek hai', 'kar do', 'haan kar do'],
    },
  },
  {
    command: { action: 'cancel' },
    words: { en: ['no', 'nope', 'cancel', 'stop', 'no thanks', 'dont', 'never mind'], hi: ['नहीं', 'नही', 'मत करो', 'रहने दो', 'nahi', 'nahin', 'rehne do'] },
  },
  {
    command: { action: 'undo' },
    words: { en: ['undo', 'undo that', 'undo the last change', 'undo it', 'take it back'], hi: ['वापस करो', 'वापस कर दो', 'wapas karo', 'undo karo', 'undo कर दो', 'undo करो'] },
  },
  {
    command: { action: 'redo' },
    words: { en: ['redo', 'redo that', 'do it again', 'apply it again', 'redo it'], hi: ['फिर से करो', 'दोबारा करो', 'phir se karo'] },
  },
  {
    command: { action: 'playback', what: 'repeat' },
    words: { en: ['repeat', 'repeat that', 'say that again', 'pardon'], hi: ['फिर से बोलो', 'दोबारा बोलो', 'phir se bolo'] },
  },
]

const plain = (sentence: string): string => sentence.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim()

export const findReflex = (sentence: string): { command: Command; language: Language } | null => {
  const text = plain(sentence)
  for (const { command, words } of REFLEXES) {
    if (words.en.includes(text)) return { command, language: 'en' }
    if (words.hi.includes(text)) return { command, language: 'hi' }
  }
  return null
}
