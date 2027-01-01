import { serve } from '@hono/node-server'
import { loadConfig } from '../../platform/config.ts'
import { createExamples } from '../../platform/examples.ts'
import { createLlm } from '../../platform/llm/index.ts'
import { createMailer } from '../../platform/mail/resend.ts'
import { createDeepgram } from '../../platform/speech/deepgram.ts'
import { createStore } from '../../platform/store/index.ts'
import { createApp } from './http/app.ts'
import { createSessions } from './session/all.ts'

const config = loadConfig()
const store = await createStore(config)
const [llm, speech] = await Promise.all([createLlm(config), createDeepgram(config)])
const sessions = await createSessions({ store, llm, speech, mail: createMailer(config), config })

serve({ fetch: createApp({ sessions, examples: createExamples(config), config }).fetch, port: config.PORT })
