import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { describeBoxes, isUnclear } from '../src/agents/analyst/read/layout.ts'
import { sketchPage } from '../src/agents/analyst/read/sketch.ts'
import { openPdf, readForm, readLines, readPageSizes } from '../src/platform/pdf/read.ts'
import { fillPdf } from '../src/platform/pdf/write.ts'
import type { FieldPart } from '../src/shared/constants/domain.ts'
import { inParts } from '../src/shared/utils/lists.ts'
import { isPartOfName } from '../src/shared/utils/facts.ts'
import { partOf } from '../src/shared/utils/parts.ts'
import { PAPER_SETS, renderPapers } from './support/papers/index.ts'

const HOME = '218 Juniper Street, Apt 4B, Dayton, OH 45402'
const EXPECTED: readonly (readonly [value: string, part: FieldPart, written: string])[] = [
  ['Maya Elena Torres', 'firstNames', 'Maya Elena'], ['Maya Elena Torres', 'lastName', 'Torres'], ['Maya', 'lastName', ''],
  [HOME, 'street', '218 Juniper Street'], [HOME, 'unit', '4B'], [HOME, 'city', 'Dayton'], [HOME, 'state', 'OH'], [HOME, 'zip', '45402'],
  [HOME, 'streetAndUnit', '218 Juniper Street, Apt 4B'], [HOME, 'cityStateZip', 'Dayton, OH 45402'], [HOME, 'whole', HOME],
  ['9 Elm Road Apt 2, Akron, OH 44301', 'street', '9 Elm Road'], ['9 Elm Road, Akron, OH 44301', 'unit', ''],
  ['14 Lake View Road, Pune 411001', 'city', ''],
]

const form = (await renderPapers({ ...PAPER_SETS['us-tax'], documents: {} })).forms.find(([name]) => name.includes('2441'))?.[1] ?? new Uint8Array()

describe('a real tax form', () => {
  it('splits names and addresses, and never guesses a part that is not there', () => {
    for (const [value, part, written] of EXPECTED) assert.equal(partOf(value, part), written, `${part} of ${value}`)
  })

  it('knows a short way to write a name', () => {
    for (const short of ['Maya Torres', 'Maya E. Torres']) assert.ok(isPartOfName(short, 'Maya Elena Torres'), short)
    for (const other of ['M. Torres', 'Maya R. Torres', 'Daniel Torres']) assert.ok(!isPartOfName(other, 'Maya Elena Torres'), other)
  })

  it('never cuts a row of a table in two', () => {
    assert.deepEqual(inParts([1, 1, 2, 2, 2, 3], 3, (row, before) => row === before), [[1, 1, 2, 2, 2], [3]])
    assert.deepEqual(inParts([1, 2, 3], 2), [[1, 2], [3]])
  })

  it('draws a page whose boxes have no label of their own', () => {
    const document = openPdf(form)
    const lines = readLines(document).filter(({ page }) => page === 0)
    const fields = readForm(document).fields.filter(({ page }) => page === 0)
    const boxes = describeBoxes(fields, lines)
    const [size] = readPageSizes(document)
    assert.ok(size)
    assert.ok(fields.some((field, index) => boxes.slice(index, index + 1).some((box) => isUnclear(box, field))))
    const rows = sketchPage(lines, fields.map(({ rect }, index) => ({ name: boxes[index]?.name ?? '', rect })), size).split('\n')
    assert.ok(rows.some((row) => row.includes('Enter your earned income') && /\[box31_+\]$/.test(row)))
  })

  it('takes out the second, empty copy of the boxes that Acrobat would show', () => {
    const name = readForm(openPdf(form)).fields[0]?.name ?? ''
    const filled = openPdf(fillPdf(form, new Map([[name, 'Maya Torres']])))
    assert.equal(readForm(filled).fields.length, readForm(openPdf(form)).fields.length)
    assert.ok(filled.getTrailer().get('Root').get('AcroForm').get('XFA').isNull())
  })
})
