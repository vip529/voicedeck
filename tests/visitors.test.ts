import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import type { Hono } from 'hono'
import { createAnalystWorker } from '../src/agents/analyst/worker.ts'
import { createApp } from '../src/agents/conductor/http/app.ts'
import { createSessions } from '../src/agents/conductor/session/all.ts'
import { createEditor } from '../src/agents/editor/handlers.ts'
import { type Config, readConfig } from '../src/platform/config.ts'
import { createExamples } from '../src/platform/examples.ts'
import type { Llm } from '../src/platform/llm/index.ts'
import type { Speech } from '../src/platform/speech/deepgram.ts'
import { type DeskId, isDeskId, storeAt } from '../src/platform/store/desks.ts'
import { createDiskStore } from '../src/platform/store/disk.ts'
import { loadWorkspace } from '../src/platform/store/state.ts'
import { createTaskClient } from '../src/platform/tasks/client.ts'
import { createWorker } from '../src/platform/tasks/worker.ts'
import { API, GUARD_HEADER } from '../src/shared/constants/api.ts'
import { MEDIA_TYPES } from '../src/shared/constants/media.ts'
import { PACKAGE_IDS, PACKAGES } from '../src/shared/constants/packages.ts'
import { type Library, WelcomeSchema } from '../src/shared/contracts/session.ts'
import { gradedLlm } from './support/graded-llm.ts'
import { createWorld } from './support/world.ts'

const SECRET = 'passport'
const LIMIT = 3
const guard = { [GUARD_HEADER.name]: GUARD_HEADER.value, 'content-type': MEDIA_TYPES.json }
const silence: Speech = { hear: async () => ({ text: '', language: 'en', other: null }), speak: async () => new Uint8Array() }
const examples = createExamples(readConfig({}))

const root = createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-visitors-')))
await createWorld(root)
await storeAt(root, { desk: null, packageId: 'own' }).write(`documents/${SECRET}.pdf`, new Uint8Array([1]), MEDIA_TYPES.pdf)

const publicApp = async (settings: Record<string, string> = {}) => {
  const config: Config = readConfig({ DESKS: 'everyone', ...settings })
  return createApp({ sessions: await createSessions({ store: root, llm: gradedLlm, speech: silence, config }), examples, config })
}
const app = await publicApp()

/** Someone with a browser of their own. */
const arrive = async (to: Pick<Hono, 'request'>) => {
  const cookie = (await to.request('/')).headers.get('set-cookie') ?? ''
  const ask = (path: string, method = 'GET', body?: BodyInit) =>
    to.request(path, { method, headers: { ...guard, cookie: cookie.split(';')[0] ?? '' }, body: body ?? null })
  const desk = async () => WelcomeSchema.parse(await (await ask(API.packages)).json())
  const papers = async (id: 'own' | 'school'): Promise<Library> => {
    const library = (await desk()).packages.find((item) => item.id === id)?.library
    assert.ok(library)
    return library
  }
  return { cookie, ask, desk, papers }
}

const count = ({ forms, documents }: Library): number => forms.length + documents.length

describe('visitors', () => {
  it('each get a desk that only their browser can open', async () => {
    const [anna, ben] = [await arrive(app), await arrive(app)]
    assert.notEqual(anna.cookie, ben.cookie)
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(anna.cookie.includes(part), part)
    await anna.ask(`${API.of('own').examples}/us-tax`, 'POST')
    assert.equal(count(await anna.papers('own')), 6)
    assert.equal(count(await ben.papers('own')), 0)
    const [form] = (await anna.papers('own')).forms
    const address = `${API.of('own').files.forms}/${form?.id}`
    assert.equal((await anna.ask(address)).status, 200)
    assert.equal((await ben.ask(address)).status, 404)
    await ben.ask(address, 'DELETE')
    assert.equal(count(await anna.papers('own')), 6)
  })

  it('never see the papers of the owner', async () => {
    const eve = await arrive(app)
    const listed = JSON.stringify(await eve.desk())
    assert.ok((await eve.desk()).isVisitor)
    assert.ok(!listed.includes(SECRET))
    const ways = [SECRET, ...[PACKAGES.own.folder, `../${PACKAGES.own.folder}`, `../../${PACKAGES.own.folder}`].flatMap((folder) =>
      [`../${folder}/documents/${SECRET}`, `../../${folder}/documents/${SECRET}.pdf`].map(encodeURIComponent))]
    for (const id of PACKAGE_IDS) for (const files of Object.values(API.of(id).files)) for (const way of ways)
      assert.equal((await eve.ask(`${files}/${way}`)).status, 404, way)
  })

  it('cannot make up a desk', async () => {
    for (const cookie of ['', 'voicedeck-desk=', 'voicedeck-desk=owner', 'voicedeck-desk=null', `voicedeck-desk=..%2F..%2F${PACKAGES.own.folder}`])
      assert.equal((await app.request(API.packages, { headers: { cookie } })).status, 403, cookie)
    for (const id of ['', '..', 'null', `../${PACKAGES.own.folder}`, 'A'.repeat(32), `${'a'.repeat(32)}/..`]) {
      assert.ok(!isDeskId(id))
      assert.throws(() => storeAt(root, { desk: id, packageId: 'own' }))
    }
  })

  it('cannot change the school papers', async () => {
    const eve = await arrive(app)
    for (const files of Object.values(API.of('school').files)) for (const method of ['PUT', 'DELETE'])
      assert.equal((await eve.ask(`${files}/admission.pdf`, method, method === 'PUT' ? 'x' : undefined)).status, 403)
    assert.equal((await eve.ask(`${API.of('school').examples}/us-tax`, 'POST')).status, 403)
  })

  it('swap one ready set for another without mixing them', async () => {
    const anna = await arrive(app)
    await anna.ask(`${API.of('own').examples}/us-tax`, 'POST')
    await anna.ask(`${API.of('own').examples}/new-job`, 'POST')
    const names = ({ forms, documents }: Library): string[] => [...forms, ...documents].map(({ name }) => name).sort()
    assert.deepEqual(names(await anna.papers('own')), (await examples.load('new-job')).map(({ name }) => name).sort())
    await anna.ask(`${API.of('own').examples}/us-tax`, 'POST')
    assert.equal(count(await anna.papers('own')), 6)
  })

  it('are told which ready set is on the desk, until they change it', async () => {
    const anna = await arrive(app)
    const readySet = async () => (await anna.desk()).packages.find(({ id }) => id === 'own')?.readySet
    assert.equal(await readySet(), null)
    await anna.ask(`${API.of('own').examples}/flat-move`, 'POST')
    assert.equal(await readySet(), 'flat-move')
    await anna.ask(`${API.of('own').files.forms}/${(await anna.papers('own')).forms[0]?.id}`, 'DELETE')
    assert.equal(await readySet(), null)
  })

  it('are stopped only when they behave like a machine', async () => {
    const small = await publicApp({ REQUESTS_PER_HOUR: String(LIMIT) })
    const [bot, judge] = [await arrive(small), await arrive(small)]
    const say = (who: typeof bot) => who.ask(API.of('school').type, 'POST', JSON.stringify({ text: 'Stop.' }))
    for (let turn = 0; turn < LIMIT; turn += 1) assert.equal((await say(bot)).status, 204)
    assert.equal((await say(bot)).status, 429)
    assert.equal((await say(judge)).status, 204)
  })
})

describe('desks that work at the same time', () => {
  it('keep their answers apart, and read ready papers only once', async () => {
    let asked = 0
    const counting: Llm = { ask: (question) => { asked += 1; return gradedLlm.ask(question) } }
    const config = readConfig({ POLL_MS: '20', ANALYST_BELL: 'http://localhost:9/ring', EDITOR_BELL: 'http://localhost:9/ring' })
    const analyst = createAnalystWorker({ store: root, llm: counting, config, exampleShas: await examples.shas() })
    const editor = createWorker('editor', (place) => createEditor(storeAt(root, place)), root, config)
    analyst.ring()
    editor.ring()
    const fill = async (desk: DeskId) => {
      const tasks = createTaskClient(root, config, { desk, packageId: 'school' })
      const { changeSet } = await tasks.run('complete', {})
      return { changeSet, apply: () => tasks.run('apply', changeSet) }
    }
    const [first, second] = ['a', 'b'].map((letter) => letter.repeat(32)) as [string, string]
    const anna = await fill(first)
    assert.ok(asked > 0)
    asked = 0
    const ben = await fill(second)
    assert.equal(asked, 0)
    assert.deepEqual(ben.changeSet.changes, anna.changeSet.changes)
    await anna.apply()
    const revision = async (desk: DeskId): Promise<number> => (await loadWorkspace(storeAt(root, { desk, packageId: 'school' }))).revision
    assert.deepEqual([await revision(first), await revision(second), await revision(null)], [1, 0, 0])
  })
})
