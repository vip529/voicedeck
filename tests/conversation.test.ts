import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UPDATED_ADDRESS_PROOF } from '../src/samples/data/sources.ts'
import { SAY } from './support/scripted-llm.ts'
import { startConversation } from './support/conversation.ts'
import { putSource } from './support/world.ts'

const finishForms = [SAY.complete, 'yes', 'yes', SAY.busStop]

test('it fills what it knows, then asks one question at a time', async () => {
  const { say, now, spoken } = await startConversation()
  await say(SAY.complete)
  assert.match(spoken(), /^54 of 71 boxes are filled\./)
  assert.equal(now().state.question?.kind, 'conflict')
  assert.equal(now().lines.findLast(({ view }) => view !== null)?.view?.mode, 'focus')
  await say('yes', 'yes')
  assert.match(spoken(), /Nearest bus stop/)
  await say(SAY.busStop)
  assert.equal(now().state.questionsLeft, 0)
  assert.equal(now().state.question, null)
})

test('nothing is written before a yes, and a no leaves everything alone', async () => {
  const { say, now, spoken } = await startConversation()
  await say(...finishForms)
  const before = now().state.workspace
  await say(SAY.phone)
  assert.deepEqual(now().state.workspace, before)
  assert.equal(now().state.preview?.changes.length, 7)
  assert.match(spoken(), /7 boxes on 5 forms will change\. 3 similar boxes will stay/)
  await say('no')
  assert.deepEqual(now().state.workspace, before)
  assert.equal(now().state.preview, null)
})

test('undo and redo work by voice', async () => {
  const { say, now } = await startConversation()
  await say(...finishForms)
  const before = now().state.workspace.values
  await say(SAY.phone, 'go ahead')
  const after = now().state.workspace.values
  assert.notDeepEqual(after, before)
  await say('undo that')
  assert.deepEqual(now().state.workspace.values, before)
  await say('redo')
  assert.deepEqual(now().state.workspace.values, after)
})

test('a Hindi walkthrough points at the signature box', async () => {
  const { say, now } = await startConversation()
  await say(...finishForms, SAY.hindi)
  const { lines, graph } = now()
  assert.ok(lines.every(({ language }) => language === 'hi'))
  const view = lines.filter((line) => line.view !== null)[0]?.view
  assert.equal(view?.mode === 'focus' && graph.fields.find(({ id }) => id === view.fieldId)?.attribute, 'signature')
})

test('a copy is made only after a yes, and only if it passes every check', async () => {
  const { say, now, store } = await startConversation()
  await say(...finishForms, SAY.share)
  assert.ok((now().state.share?.hiddenFieldIds.length ?? 0) > 0)
  assert.equal(now().state.report, null)
  await say('yes')
  const report = now().state.report
  assert.equal(report?.passed, true)
  for (const path of report?.paths ?? []) assert.ok(await store.read(path))
})

test('a replaced document leads to a preview, not to a change', async () => {
  const { say, now, store, session, spoken } = await startConversation()
  await say(...finishForms)
  const before = now().state.workspace.values
  await putSource(store, UPDATED_ADDRESS_PROOF)
  await session.watch()
  assert.match(spoken(), /has arrived/)
  assert.ok((now().state.preview?.changes.length ?? 0) > 0)
  assert.deepEqual(now().state.workspace.values, before)
})
