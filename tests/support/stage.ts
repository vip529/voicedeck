import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from '@hono/node-server'
import { createApp } from '../../src/agents/conductor/http/app.ts'
import { createSessions } from '../../src/agents/conductor/session/all.ts'
import { createAnalyst } from '../../src/agents/analyst/handlers.ts'
import { createEditor } from '../../src/agents/editor/handlers.ts'
import { readConfig } from '../../src/platform/config.ts'
import type { Speech } from '../../src/platform/speech/deepgram.ts'
import { serveBell } from '../../src/platform/tasks/bell.ts'
import { createWorker } from '../../src/platform/tasks/worker.ts'
import { scriptedLlm } from './scripted-llm.ts'
import { PACKAGES } from '../../src/shared/constants/packages.ts'
import { createDiskStore } from '../../src/platform/store/disk.ts'
import { forEveryPackage, packageStore } from '../../src/platform/store/scoped.ts'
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
const store = createDiskStore(await mkdtemp(join(tmpdir(), 'voicedeck-stage-')))
await createWorld(store)
serveBell(PORTS.analyst, createWorker('analyst', forEveryPackage((id) => createAnalyst(packageStore(store, id), scriptedLlm, PACKAGES[id].about)), store, config).ring)
serveBell(PORTS.editor, createWorker('editor', forEveryPackage((id) => createEditor(packageStore(store, id))), store, config).ring)

const sessions = await createSessions({ store, llm: scriptedLlm, speech: silentSpeech, config })
serve({ fetch: createApp(sessions, config.WEB_ROOT).fetch, port: PORTS.conductor })
console.log(`http://localhost:${PORTS.conductor}`)
