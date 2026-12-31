import { serve } from '@hono/node-server'
import { createApp } from '../../src/agents/conductor/http/app.ts'
import { createSession } from '../../src/agents/conductor/session/index.ts'
import { createAnalyst } from '../../src/agents/analyst/handlers.ts'
import { createEditor } from '../../src/agents/editor/handlers.ts'
import { readConfig } from '../../src/platform/config.ts'
import type { Speech } from '../../src/platform/speech/deepgram.ts'
import { serveBell } from '../../src/platform/tasks/bell.ts'
import { createTaskClient } from '../../src/platform/tasks/client.ts'
import { createWorker } from '../../src/platform/tasks/worker.ts'
import { scriptedLlm } from './scripted-llm.ts'
import { createWorld } from './world.ts'

const PORTS = { conductor: 8080, analyst: 8081, editor: 8082 } as const

const silentSpeech: Speech = {
  hear: async () => ({ text: '', language: 'en' }),
  speak: async () => { throw new Error('No sound on this stage.') },
}

/** All three agents on one machine, with the samples, a scripted model and no sound. For looking at the interface. */
const config = readConfig({
  ...process.env, POLL_MS: '120',
  ANALYST_BELL: `http://localhost:${PORTS.analyst}/ring`, EDITOR_BELL: `http://localhost:${PORTS.editor}/ring`,
})
const { store } = await createWorld()
serveBell(PORTS.analyst, createWorker('analyst', createAnalyst(store, scriptedLlm), store, config).ring)
serveBell(PORTS.editor, createWorker('editor', createEditor(store), store, config).ring)

const session = await createSession({ store, llm: scriptedLlm, speech: silentSpeech, config, tasks: createTaskClient(store, config) })
setInterval(() => void session.watch(), config.WATCH_MS)
serve({ fetch: createApp(session, store, config.WEB_ROOT).fetch, port: PORTS.conductor })
console.log(`http://localhost:${PORTS.conductor}`)
