import assert from 'node:assert/strict'
import { it } from 'node:test'
import { settleLanguage } from '../src/agents/conductor/session/language.ts'
import { findReflex } from '../src/agents/conductor/session/reflexes.ts'
import { choose } from '../src/platform/speech/choose.ts'
import { joinSpokenDigits } from '../src/shared/utils/digits.ts'

/** What the real speech service wrote down for voices with an Indian accent. */
it('believes the ears that understood the sentence', () => {
  assert.equal(choose({ en: 'Right hoodie. Bangalore.', hi: 'Right खुदी, बैंगलोर.' }).text, 'Right hoodie. Bangalore.')
  assert.equal(choose({ en: 'Hoodie.', hi: 'खुदी' }).language, 'en')
  assert.equal(choose({ en: 'Hang.', hi: 'हां.' }).text, 'हां.')
  assert.equal(choose({ en: 'Application information', hi: 'मुझे application fill कर दो मेरे information के हिसाब से.' }).language, 'hi')
  assert.equal(choose({ en: '', hi: 'क्या बाकी है?' }).other, null)
  assert.equal(choose({ en: 'Use that 1.', hi: 'Use that 1' }).other, null)
})

it('understands short commands with a few words around them', () => {
  assert.deepEqual(findReflex('Okay. Redo everything.')?.command, { action: 'redo', everything: true })
  assert.deepEqual(findReflex('Yes, use that 1.')?.command, { action: 'confirm' })
  assert.deepEqual(findReflex('Okay, stop.')?.command, { action: 'cancel' })
  assert.equal(findReflex('Okay. And do everything.'), null)
})

it('reads Hindi digits as a number', () => {
  assert.equal(joinSpokenDigits('नंबर नौ आठ चार पांच शून्य एक दो तीन चार पांच कर दो'), 'नंबर 9845012345 कर दो')
  assert.equal(joinSpokenDigits('एक दो बार'), 'एक दो बार')
})

it('follows the language spoken last, also for short commands', () => {
  for (const command of ['Redo.', 'Undo that.', 'Go ahead.', 'Okay, redo.', 'Yes.']) assert.equal(findReflex(command)?.language, 'en')
  assert.equal(findReflex('हां, कर दो।')?.language, 'hi')
  assert.equal(findReflex('Okay.')?.language, null)
  assert.equal(findReflex('Yeah.', 'हां.')?.language, null)
  for (const sentence of ['Show me both.', "What's left?", 'Use the newest.']) assert.equal(settleLanguage(sentence, 'en', 'hi'), 'en')
  assert.equal(settleLanguage('क्या बाकी है?', 'hi', 'en'), 'hi')
  assert.equal(settleLanguage('mera number badal dijiye', 'hi', 'en'), 'hi')
  assert.equal(settleLanguage('Speak Hindi', 'hi', 'en'), 'hi')
})

it('does not let a name or a misheard word change the language', () => {
  for (const heard of ['होड़ी', 'हुड़ी बैंगलोर', 'Right खुदी, बैंगलोर.', 'Hoodi Bangalore', 'Show me both.']) assert.equal(settleLanguage(heard, 'hi', 'en'), 'en')
  for (const heard of ['Hoodi, Bangalore.', 'HSR Layout Sector 2']) assert.equal(settleLanguage(heard, 'en', 'hi'), 'hi')
})
