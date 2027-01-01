import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { createOutage } from '../src/agents/conductor/outage/index.ts'
import { createSessions } from '../src/agents/conductor/session/all.ts'
import { readConfig } from '../src/platform/config.ts'
import { HttpError } from '../src/platform/http.ts'
import { explainRefusal } from '../src/platform/llm/anthropic.ts'
import { type Llm, OutOfUsage } from '../src/platform/llm/index.ts'
import type { Mail } from '../src/platform/mail/resend.ts'
import type { Speech } from '../src/platform/speech/deepgram.ts'
import { createDiskStore } from '../src/platform/store/disk.ts'
import type { ServerEvent } from '../src/shared/contracts/session.ts'
import { scriptedLlm } from './support/scripted-llm.ts'
import { createWorld } from './support/world.ts'

const silence: Speech = { hear: async () => ({ text: '', language: 'en', other: null }), speak: async () => new Uint8Array() }
const newStore = async () => createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-outage-')))
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20))

describe('when the key has no money left', () => {
  it('knows it from a limit that goes away by itself', () => {
    const refused = (status: number, message: string): unknown => explainRefusal(new HttpError(status, message))
    for (const message of ['You have reached your specified API usage limits.', 'Your credit balance is too low to access the Anthropic API.']) {
      const error = refused(400, message)
      assert.ok(error instanceof OutOfUsage && error.outOfMoney, message)
    }
    const capped = refused(402, '{"error":{"type":"billing_error","details":{"error_code":"linked_organization_spend_limit_reached"}}}')
    assert.ok(capped instanceof OutOfUsage && capped.outOfMoney)
    for (const message of ['This request would exceed your rate limit', 'enforced_spend_limit_reached: the spend limit of the platform']) {
      const busy = refused(429, message)
      assert.ok(busy instanceof OutOfUsage && !busy.outOfMoney, message)
    }
    assert.ok(!(refused(400, 'tools.0: invalid schema') instanceof OutOfUsage))
  })

  it('says so, mails once, and goes on by itself', async () => {
    const root = await newStore()
    await createWorld(root)
    let empty = true
    const llm: Llm = { ask: async (question) => { if (empty) throw new OutOfUsage(null, true); return scriptedLlm.ask(question) } }
    const mails: Mail[] = []
    const mail = async (message: Mail): Promise<void> => { mails.push(message) }
    const session = await (await createSessions({ store: root, llm, speech: silence, mail, config: readConfig({}) })).open({ desk: null, packageId: 'school' })
    const events: ServerEvent[] = []
    session.listen((event) => events.push(event))
    const isOut = (): boolean => events.findLast((event) => event.type === 'state')?.state.outOfMoney ?? false

    await session.tell('Change my number.')
    await session.tell('Change my address.')
    await settled()
    assert.ok(isOut())
    assert.match(JSON.stringify(events.findLast((event) => event.type === 'say')), /used up its budget/)
    assert.equal(mails.length, 1)

    empty = false
    await session.tell('Change my number.')
    assert.ok(!isOut())
    empty = true
    await session.tell('Change my number.')
    await settled()
    assert.equal(mails.length, 2, 'a new outage is a new mail')
  })

  it('does not mail again after a restart, and tries again when a mail fails', async () => {
    const store = await newStore()
    let sent = 0
    await (await createOutage(store, async () => { throw new Error('no connector') })).begin()
    await settled()
    const send = async (): Promise<void> => { sent += 1 }
    await (await createOutage(store, send)).begin()
    await settled()
    await (await createOutage(store, send)).begin()
    assert.equal(sent, 1)
  })
})
