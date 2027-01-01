import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { openPdf, readFields, readLines } from '../src/platform/pdf/read.ts'
import { loadGraph, loadWorkspace } from '../src/platform/store/state.ts'
import { FAMILY } from '../src/samples/data/family.ts'
import { UPDATED_ADDRESS_PROOF } from '../src/samples/data/sources.ts'
import type { ChangeRequest } from '../src/shared/contracts/change.ts'
import { planAnswer, planChange } from '../src/shared/graph/changes.ts'
import { createWorld, putSource, quiet } from './support/world.ts'

const NEW_PHONE = '+91 90000 73355'

const phoneChange: ChangeRequest = {
  target: { entity: 'father', attribute: 'phone', variant: null, detail: '' }, value: NEW_PHONE,
  exceptPurposes: ['emergency'], exceptEntities: [], exceptForms: [], onlyForms: [], everyVariant: false,
}

describe('one package of paperwork', async () => {
  const { store, analyst, editor } = await createWorld()
  const state = async () => ({ graph: await loadGraph(store), workspace: await loadWorkspace(store) })
  const readForm = async (path: string) => {
    const bytes = await store.read(path)
    assert.ok(bytes, `${path} exists`)
    return bytes
  }

  before(async () => {
    const { changeSet } = await analyst.complete({}, quiet)
    await editor.apply(changeSet, quiet)
  })

  it('fills what it knows and only asks what it does not', async () => {
    const { graph, workspace } = await state()
    const states = Object.groupBy(graph.fields, (field) => workspace.values[field.id]?.state ?? 'empty')
    assert.equal(graph.fields.length, 71)
    assert.equal(states.manual?.length, 10)
    const { questions } = await analyst.complete({}, quiet)
    assert.deepEqual(questions.map((question) => [question.factId, question.kind]), [
      ['household.address.current', 'conflict'], ['grandfather.phone.none', 'conflict'], ['household.pickupPoint.none', 'missing'],
    ].sort((a, b) => questions.findIndex((q) => q.factId === a[0]) - questions.findIndex((q) => q.factId === b[0])))
    const emergency = questions.find((question) => question.factId === 'grandfather.phone.none')
    assert.equal(emergency?.suggestion, FAMILY.grandfather.phone, 'suggests the newest number')
    assert.equal(states.uncertain?.length, 6)
    assert.equal(states.missing?.length, 1)
    assert.equal(states.filled?.length, 54)
  })

  it('fills a missing answer everywhere it is asked', async () => {
    const { graph, workspace } = await state()
    const changeSet = planAnswer('answer', graph, workspace, 'household.address.current', FAMILY.address.current)
    assert.equal(changeSet.changes.length, 4)
    await editor.apply(changeSet, quiet)
    const fields = readFields(openPdf(await readForm('outputs/completed/fees.pdf')))
    assert.ok(fields.some((field) => field.value === FAMILY.address.current))
  })

  it('changes seven boxes, leaves three alone, and can take it all back', async () => {
    const beforeChange = await state()
    const changeSet = planChange('phone', beforeChange.graph, beforeChange.workspace, phoneChange)
    assert.equal(changeSet.changes.length, 7)
    assert.deepEqual(changeSet.kept.map((field) => field.reason), ['purpose', 'purpose', 'purpose'])
    await editor.apply(changeSet, quiet)
    assert.equal((await editor.apply(changeSet, quiet)).workspace.undo.filter((id) => id === changeSet.id).length, 1, 'applying twice is harmless')
    const text = readFields(openPdf(await readForm('outputs/completed/medical.pdf'))).map((field) => field.value)
    assert.ok(text.includes(NEW_PHONE) && text.includes(FAMILY.father.phone))

    await editor.undo({ steps: 1 }, quiet)
    assert.deepEqual((await state()).workspace.values, beforeChange.workspace.values)
    assert.deepEqual((await state()).workspace.facts, beforeChange.workspace.facts)
    await editor.redo({ steps: 1 }, quiet)
    assert.equal((await state()).workspace.values['fees:Text6']?.value, NEW_PHONE)
  })

  it('protects the permanent address unless told otherwise', async () => {
    const request: ChangeRequest = {
      ...phoneChange, target: { entity: 'household', attribute: 'address', variant: null, detail: '' }, value: '1 New Street', exceptPurposes: [],
    }
    const { graph, workspace } = await state()
    const careful = planChange('careful', graph, workspace, request)
    assert.deepEqual([careful.changes.length, careful.kept.map((field) => field.reason)], [4, ['variant', 'variant']])
    const insisted = planChange('insisted', graph, workspace, { ...request, everyVariant: true })
    assert.equal(insisted.changes.length, 6)
  })

  it('notices a replaced document and spares a finished form', async () => {
    await editor.finalise({ formId: 'transport', final: true }, quiet)
    await putSource(store, UPDATED_ADDRESS_PROOF)
    const { changeSet } = await analyst.reread({ paths: ['documents/electricity-bill.pdf'] }, quiet)
    assert.match(changeSet.value ?? '', /Indiranagar/)
    assert.equal(changeSet.changes.length, 3)
    assert.deepEqual(changeSet.kept.map((field) => field.reason).sort(), ['final', 'variant', 'variant'])
  })

  it('makes a copy that really has no medical or bank details left', async () => {
    const plan = await analyst.planShare({ recipient: 'School bus', needs: 'no medical or financial', formIds: ['medical', 'fees'] }, quiet)
    const report = await editor.share(plan, quiet)
    assert.equal(report.passed, true, JSON.stringify(report.checks))
    for (const path of report.paths) {
      const document = openPdf(await readForm(path))
      const text = readLines(document).map((line) => line.text).join('\n')
      for (const secret of [FAMILY.health.allergy, FAMILY.bank.account, FAMILY.student.blood]) assert.ok(!text.includes(secret))
      assert.equal(readFields(document).length, 0)
    }
    const kept = readLines(openPdf(await readForm(report.paths[0] ?? ''))).map((line) => line.text).join('\n')
    assert.ok(kept.includes(FAMILY.student.name))
  })
})
