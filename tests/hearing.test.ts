import assert from 'node:assert/strict'
import { it } from 'node:test'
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
