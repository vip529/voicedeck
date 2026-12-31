import { serve } from '@hono/node-server'
import { readConfig } from '../../platform/config.ts'
import { createLlm } from '../../platform/llm/index.ts'
import { createDeepgram } from '../../platform/speech/deepgram.ts'
import { createStore } from '../../platform/store/index.ts'
import { createTaskClient } from '../../platform/tasks/client.ts'
import { createApp } from './http/app.ts'
import { createSession } from './session/index.ts'

const config = readConfig()
const store = await createStore(config)
const [llm, speech] = await Promise.all([createLlm(config), createDeepgram(config)])
const session = await createSession({ store, llm, speech, config, tasks: createTaskClient(store, config) })

setInterval(() => void session.watch().catch((error: unknown) => console.warn('Could not look at Box:', error)), config.WATCH_MS)
serve({ fetch: createApp(session, store, config.WEB_ROOT).fetch, port: config.PORT })
