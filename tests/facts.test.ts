import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Evidence } from '../src/shared/contracts/document.ts'
import { mergeFindings } from '../src/shared/graph/facts.ts'

const evidence = (documentDate: string): Evidence =>
  ({ documentId: documentDate, documentName: documentDate, documentDate, page: 1, rect: { x: 0, y: 0, width: 1, height: 1 }, quote: '' })
const name = (value: string, date: string) => ({ entity: 'student', attribute: 'fullName', variant: 'none', detail: '', value, evidence: evidence(date) }) as const

test('a first name on its own does not disagree with the full name', () => {
  const [fact] = mergeFindings([name('Aarav Sharma', '2019-03-25'), name('Aarav', '2026-11-20')])
  assert.deepEqual(fact?.candidates.map(({ value }) => value), ['Aarav Sharma'])
  assert.equal(fact.candidates[0]?.evidence.length, 2)
})

test('two different full names do disagree', () => {
  const [fact] = mergeFindings([name('Aarav Sharma', '2019-03-25'), name('Aarav Verma', '2026-11-20')])
  assert.equal(fact?.candidates.length, 2)
})
