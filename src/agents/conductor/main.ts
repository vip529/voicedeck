import { serve } from '@hono/node-server'
import { readConfig } from '../../platform/config.ts'
import { createLlm } from '../../platform/llm/index.ts'
import { createDeepgram } from '../../platform/speech/deepgram.ts'
import { createStore } from '../../platform/store/index.ts'
import { createApp } from './http/app.ts'
import { createSessions } from './session/all.ts'

const config = readConfig()
const store = await createStore(config)
const [llm, speech] = await Promise.all([createLlm(config), createDeepgram(config)])
const sessions = await createSessions({ store, llm, speech, config })

serve({ fetch: createApp(sessions, config.WEB_ROOT).fetch, port: config.PORT })
