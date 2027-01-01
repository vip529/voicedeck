import { termsFor } from '../src/agents/conductor/session/terms.ts'
import { loadConfig } from '../src/platform/config.ts'
import { createLlm } from '../src/platform/llm/index.ts'
import { createDeepgram } from '../src/platform/speech/deepgram.ts'
import type { Language } from '../src/shared/contracts/session.ts'
import { startConversation } from './support/conversation.ts'

/** `expected` is the language of the reply. */
type Turn = readonly [sentence: string, spokenIn: Language, expected: Language]

const VOICES: readonly Record<Language, string>[] = [
  { en: 'flux-rohan-en', hi: 'flux-rahul-hi' },
  { en: 'flux-naveen-en', hi: 'flux-ajay-hi' },
  { en: 'flux-deepak-en', hi: 'flux-rahul-hi' },
]

const TO_HINDI: Turn = ['पहला signature कहाँ करना है?', 'hi', 'hi']

const TURNS: readonly Turn[] = [
  ['Hoodi, Bangalore.', 'en', 'en'],
  ['Change my phone number to 9 0 0 0 0 7 7 1 2 3 everywhere.', 'en', 'en'],
  ['Go ahead.', 'en', 'en'],
  TO_HINDI, ['Undo that.', 'en', 'en'],
  TO_HINDI, ['Redo.', 'en', 'en'],
  TO_HINDI, ['What is left?', 'en', 'en'],
  TO_HINDI, ['क्या बाकी है?', 'hi', 'hi'], ['सब वापस कर दो।', 'hi', 'hi'], ['Redo everything.', 'en', 'en'],
  ['मेरा phone number 9 8 4 5 0, 1 2 3 4 5 कर दो।', 'hi', 'hi'], ['Go ahead.', 'en', 'en'],
  TO_HINDI, ['Okay.', 'en', 'hi'],
]

/** Goes back and forth between two languages aloud, with the real ears and the real model. Costs speech credit and model time, so it is not part of the tests. */
const config = loadConfig()
const llm = await createLlm(config)
for (const voices of VOICES) {
  const speech = await createDeepgram({ ...config, VOICE_EN: voices.en, VOICE_HI: voices.hi })
  const { session, say, now } = await startConversation(llm)
  await say('Fill my forms', 'use that one', 'use that one')
  console.log(`\n${voices.en}`)
  for (const [sentence, spokenIn, expected] of TURNS) {
    const heard = await speech.hear(await speech.speak(sentence, spokenIn), termsFor(now().graph))
    await session.tell(heard.text, heard.other)
    const [line] = now().lines
    console.log(`  ${line?.language === expected ? 'good' : 'WRONG'} [${line?.language}] ${sentence} | ${heard.text} | ${heard.other ?? ''} | ${line?.text}`)
  }
}
