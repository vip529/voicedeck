import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { findReflex } from '../src/agents/conductor/session/reflexes.ts'
import { spokenMoment } from '../src/agents/conductor/session/spoken.ts'
import { readClaudeEvents } from '../src/platform/llm/claude-events.ts'
import { OutOfUsage } from '../src/platform/llm/index.ts'

const RESET = Date.UTC(2027, 0, 1, 1) / 1000
const TIME_ZONE = 'Asia/Kolkata'
const lines = (...events: object[]): string => events.map((event) => JSON.stringify(event)).join('\n')
const limit = (status: string): object => ({ type: 'rate_limit_event', rate_limit_info: { status, resetsAt: RESET } })
const result = (rest: object): object => ({ type: 'result', ...rest })

describe('when the model has nothing left', () => {
  it('reads the answer, also when a limit is only getting close', () => {
    assert.deepEqual(readClaudeEvents(lines({ type: 'system' }, limit('allowed_warning'), result({ is_error: false, structured_output: { a: 1 } }))), { a: 1 })
  })

  it('knows when it comes back', () => {
    const output = lines(limit('rejected'), result({ is_error: true, api_error_status: 429, result: 'You have hit your limit' }))
    assert.throws(() => readClaudeEvents(output), (error) => error instanceof OutOfUsage && error.resumesAt === '2027-01-01T01:00:00.000Z')
    assert.throws(() => readClaudeEvents(lines(result({ is_error: true, result: 'Usage limit reached' }))), (error) => error instanceof OutOfUsage && error.resumesAt === null)
    assert.throws(() => readClaudeEvents(lines(result({ is_error: true, result: 'Not signed in' }))), /Not signed in/)
  })

  it('says the time as people do', () => {
    const now = new Date('2026-12-31T20:00:00Z')
    assert.match(spokenMoment('2027-01-01T01:00:00Z', 'en', TIME_ZONE, now) ?? '', /^at 6:30\sam$/)
    assert.match(spokenMoment('2027-01-05T11:00:00Z', 'en', TIME_ZONE, now) ?? '', /^on Tuesday,? 5 January at 4:30\spm$/)
    assert.equal(spokenMoment('2026-12-31T19:00:00Z', 'en', TIME_ZONE, now), null)
  })

  it('needs no model to start', () => assert.equal(findReflex('Fill my forms.')?.command.action, 'complete'))
})
