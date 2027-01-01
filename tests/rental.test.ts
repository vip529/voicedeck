import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { describeBoxes } from '../src/agents/analyst/read/layout.ts'
import { settleEmergencyContact } from '../src/agents/analyst/read/emergency.ts'
import { matchGaps } from '../src/agents/analyst/read/match.ts'
import { refusalFor } from '../src/platform/pdf/check.ts'
import { openPdf, readFields, readForm, readLines, readPageSizes } from '../src/platform/pdf/read.ts'
import { fillPdf } from '../src/platform/pdf/write.ts'
import { planChange } from '../src/shared/graph/changes.ts'
import { onlyPresent } from '../src/shared/graph/facts.ts'
import { EMERGENCY_NOTE } from '../src/shared/constants/domain.ts'
import { MEDIA_TYPES } from '../src/shared/constants/media.ts'
import { createDiskStore } from '../src/platform/store/disk.ts'
import { listPapers, setAside, takeBack } from '../src/platform/store/papers.ts'
import { EMPTY_WORKSPACE } from '../src/platform/store/state.ts'
import type { Fact, Field, Graph } from '../src/shared/contracts/document.ts'
import { factId } from '../src/shared/utils/facts.ts'
import { toFileName } from '../src/shared/utils/files.ts'
import { PAPER_SETS, renderPapers } from './support/papers/index.ts'

const RENTAL = 'rental-application.pdf'
const { forms, documents } = await renderPapers(PAPER_SETS['flat-move'])
const rental = forms.find(([name]) => name === RENTAL)?.[1] ?? new Uint8Array()
const letter = documents[0]?.[1] ?? new Uint8Array()

const field = (id: string, entity: Field['entity'], detail: string): Field => {
  const key = { entity, attribute: 'other', variant: 'none', detail } as const
  return { ...key, id, formId: 'form', pdfName: id, label: id, section: '', page: 0, rect: { x: 0, y: 0, width: 1, height: 1 }, purpose: 'general', part: 'whole', need: 'ask', factId: factId(key) }
}

describe('papers that VoiceDeck has never seen', () => {
  it('finds labels above and beside a box, on every page', () => {
    const document = openPdf(rental)
    const { fields, leftOut } = readForm(document)
    const labels = describeBoxes(fields, readLines(document)).map(({ section, label }) => `${section}: ${label}`)
    assert.equal(readPageSizes(document).length, 2)
    assert.equal(leftOut, 3, 'tick boxes are left to the person')
    for (const expected of ['Applicant: Born on', 'Where you live now: Reason for moving', 'Someone to call: Telephone']) assert.ok(labels.includes(expected), expected)
  })

  it('notices when a form prints its labels under the boxes', async () => {
    const { forms: jobForms } = await renderPapers(PAPER_SETS['new-job'])
    const document = openPdf(jobForms.find(([name]) => name === 'joining-form.pdf')?.[1] ?? new Uint8Array())
    const labels = describeBoxes(readFields(document), readLines(document)).map(({ section, label }) => `${section}: ${label}`)
    assert.equal(labels[0], 'About you: Name of employee')
    assert.equal(labels.at(-1), 'Declaration: Date')
  })

  it('never cuts off a value, however short the box', () => {
    const name = readFields(openPdf(rental))[2]?.name ?? ''
    const written = (value: string): string | undefined => readFields(openPdf(fillPdf(rental, new Map([[name, value]])))).find((item) => item.name === name)?.value
    assert.equal(written('OKA-915-22'), 'OKA91522')
    assert.equal(written('OKA-915-22-LONG'), 'OKA-915-22-LONG')
  })

  it('says why a file cannot be used', () => {
    assert.equal(refusalFor('forms', rental), null)
    assert.equal(refusalFor('forms', letter), 'noBoxes')
    assert.equal(refusalFor('documents', letter), null)
    assert.equal(refusalFor('documents', new TextEncoder().encode('hello')), 'notPdf')
    assert.equal(toFileName('../../state/graph.PDF'), 'state graph.pdf')
  })

  it('joins two names for one thing, and ignores a link that does not exist', async () => {
    const graph: Graph = { sources: [], forms: [], facts: [], fields: [field('a', 'household', 'pets'), field('b', 'applicant', 'name of your dog'), field('c', 'other', 'club')] }
    const answers = [{ ask: graph.fields[1]?.factId, closest: '', means: graph.fields[0]?.factId }, { ask: graph.fields[2]?.factId, closest: '', means: 'nobody.knows' }]
    const matched = await matchGaps({ ask: async ({ schema }) => schema.parse({ answers }) }, '', graph)
    assert.deepEqual(matched.fields.map(({ factId: id }) => id), ['household.other.none.pets', 'household.other.none.pets', 'other.other.none.club'])
    const change = planChange('id', matched, EMPTY_WORKSPACE, {
      target: { entity: 'household', attribute: 'other', variant: null, detail: 'Pets' }, value: 'Biscuit',
      exceptPurposes: [], exceptEntities: [], exceptForms: [], onlyForms: [], everyVariant: false,
    })
    assert.deepEqual(change.changes.map(({ fieldId }) => fieldId), ['a', 'b'])
  })

  it('finds the number of someone who is only named as the person to call', () => {
    const fact = (key: Pick<Field, 'entity' | 'attribute' | 'detail'>, value: string): Fact => {
      const full = { ...key, variant: 'none' as const }
      return { ...full, id: factId(full), candidates: [{ value, evidence: [] }] }
    }
    const asked: Field = { ...field('a', 'emergencyContact', ''), attribute: 'phone', factId: 'emergencyContact.phone.none' }
    const note = fact(EMERGENCY_NOTE, 'Anita')
    const spouse = [fact({ entity: 'spouse', attribute: 'fullName', detail: '' }, 'Anita Rao'), fact({ entity: 'spouse', attribute: 'phone', detail: '' }, '90000 70519')]
    const settled = (facts: Fact[]): string | undefined => settleEmergencyContact({ sources: [], forms: [], facts, fields: [asked] }).fields[0]?.factId
    assert.equal(settled([note, ...spouse]), 'spouse.phone.none')
    assert.equal(settled([note, ...spouse, fact({ entity: 'mother', attribute: 'fullName', detail: '' }, 'Anita Menon')]), asked.factId, 'two people share the name')
  })

  it('takes a paper off the desk, and puts it back', async () => {
    const store = createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-aside-')))
    const file = await store.write('forms/a.pdf', rental, MEDIA_TYPES.pdf)
    await setAside(store, file)
    assert.equal((await listPapers(store, 'forms')).length, 0)
    await takeBack(store, file)
    assert.equal((await listPapers(store, 'forms')).length, 1)
  })

  it('forgets a form that was taken away', () => {
    const graph: Graph = { sources: [], facts: [], forms: [{ id: 'form', title: '', path: 'forms/form.pdf', sha: '1', pages: [], leftOut: 0 }], fields: [field('a', 'other', 'x')] }
    assert.equal(onlyPresent(graph, { forms: [], documents: [] }).fields.length, 0)
    assert.equal(onlyPresent(graph, { forms: [{ path: 'forms/form.pdf', sha: '1' }], documents: [] }), graph)
  })
})
