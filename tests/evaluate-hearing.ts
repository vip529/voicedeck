import { findReflex } from '../src/agents/conductor/session/reflexes.ts'
import { termsFor } from '../src/agents/conductor/session/terms.ts'
import { loadConfig } from '../src/platform/config.ts'
import { createDeepgram } from '../src/platform/speech/deepgram.ts'
import { EMPTY_GRAPH } from '../src/platform/store/state.ts'
import type { Language } from '../src/shared/contracts/session.ts'
import { plainWords } from '../src/shared/utils/words.ts'

/** Voices with an Indian accent, other than the ones VoiceDeck speaks with. */
const VOICES: Record<Language, readonly string[]> = { en: ['flux-rohan-en', 'flux-naveen-en', 'flux-deepak-en'], hi: ['flux-rahul-hi', 'flux-ajay-hi'] }

const SENTENCES: Record<Language, readonly string[]> = {
  en: [
    'Fill my forms.',
    'Okay. Undo everything.', 'Undo that.', 'Sorry, redo.', 'Okay, redo everything.', 'Clear everything.', 'Go ahead.', 'Use that one.', 'Skip that.', 'Okay, stop.',
    'Show me both.', 'Where do I have to do the first signature?', 'What is left?', 'Write Hoodi, Bangalore.', 'HSR Layout Sector 2, opposite the park.',
    'My phone number is now 9 0 0 0 0, 7 7 1 2 3. Change it everywhere, but leave the emergency contact unchanged.',
  ],
  hi: [
    'हाँ', 'हाँ, कर दो।', 'नहीं, रहने दो।', 'मेरे सारे फॉर्म भर दो।', 'मुझे application fill कर दो मेरे information के हिसाब से।', 'पहला signature कहाँ करना है?',
    'मेरा phone number 9 8 4 5 0, 1 2 3 4 5 कर दो।', 'सब वापस कर दो।', 'क्या बाकी है?',
  ],
}

/** Speaks real sentences and listens to them with the real speech service. Costs speech credit, so it is not part of the tests. */
const config = loadConfig()
const terms = termsFor(EMPTY_GRAPH)
for (const language of ['en', 'hi'] as const) {
  for (const sentence of SENTENCES[language]) {
    console.log(`\n${sentence}`)
    await Promise.all(VOICES[language].map(async (voice) => {
      const speech = await createDeepgram({ ...config, VOICE_EN: voice, VOICE_HI: voice })
      const heard = await speech.hear(await speech.speak(sentence, language), terms)
      const same = plainWords(heard.text).join(' ') === plainWords(sentence).join(' ')
      const command = (findReflex(heard.text) ?? findReflex(heard.other ?? ''))?.command.action ?? ''
      console.log(`  ${same ? 'same' : 'DIFF'} [${heard.language}] ${heard.text} | ${heard.other ?? ''} ${command && `→ ${command}`}`)
    }))
  }
}
