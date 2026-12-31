import assert from 'node:assert/strict'
import { it } from 'node:test'
import { joinSpokenDigits } from '../src/shared/utils/digits.ts'

it('joins digits that were said one by one', () => {
  assert.equal(joinSpokenDigits('Change my number to 9, double 0, double 0, 7 7 1 2 3.'), 'Change my number to 9000077123.')
  assert.equal(joinSpokenDigits('Flat 402, on 8 January 2027'), 'Flat 402, on 8 January 2027')
})
