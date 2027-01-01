import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from '@hono/node-server'
import { createApp } from '../../src/agents/conductor/http/app.ts'
import { createSessions } from '../../src/agents/conductor/session/all.ts'
import { createAnalystWorker } from '../../src/agents/analyst/worker.ts'
import { createEditor } from '../../src/agents/editor/handlers.ts'
import { readConfig } from '../../src/platform/config.ts'
import { createExamples } from '../../src/platform/examples.ts'
import { createLlm } from '../../src/platform/llm/index.ts'
import type { Speech } from '../../src/platform/speech/deepgram.ts'
import { serveBell } from '../../src/platform/tasks/bell.ts'
import { createWorker } from '../../src/platform/tasks/worker.ts'
import { scriptedLlm } from './scripted-llm.ts'
import { createDiskStore } from '../../src/platform/store/disk.ts'
import { storeAt } from '../../src/platform/store/desks.ts'
import { createWorld } from './world.ts'

const PORTS = { conductor: 8080, analyst: 8081, editor: 8082 } as const

const silentSpeech: Speech = {
  hear: async () => ({ text: '', language: 'en', other: null }),
  speak: async () => { throw new Error('No sound on this stage.') },
}

/** All three agents on one machine, with the samples and no sound. The model is scripted, or the one from the settings when asked for. */
const REAL_MODEL = '--real-model'
const config = readConfig({
  ...process.env, POLL_MS: '120',
  ANALYST_BELL: `http://localhost:${PORTS.analyst}/ring`, EDITOR_BELL: `http://localhost:${PORTS.editor}/ring`,
})
const llm = process.argv.includes(REAL_MODEL) ? await createLlm(config) : scriptedLlm
const examples = createExamples(config)
const store = createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-stage-')))
await createWorld(store)
serveBell(PORTS.analyst, createAnalystWorker({ store, llm, config, exampleShas: await examples.shas() }).ring)
serveBell(PORTS.editor, createWorker('editor', (place) => createEditor(storeAt(store, place)), store, config).ring)

const sessions = await createSessions({ store, llm, speech: silentSpeech, config })
serve({ fetch: createApp({ sessions, examples, config }).fetch, port: PORTS.conductor })
console.log(`http://localhost:${PORTS.conductor}`)
