import type { Config } from '../../../platform/config.ts'
import { createVigil } from '../../../platform/awake.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import type { Mailer } from '../../../platform/mail/resend.ts'
import type { Speech } from '../../../platform/speech/deepgram.ts'
import { type Place, storeAt } from '../../../platform/store/desks.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import { createTaskClient } from '../../../platform/tasks/client.ts'
import { createOutage } from '../outage/index.ts'
import { createSession, type Session } from './index.ts'
import { createVoice } from './voice.ts'

const MINUTE_MS = 60_000

type Parts = { store: FileStore; llm: Llm; speech: Speech; mail?: Mailer | null; config: Config }
type Open = { session: Promise<Session>; usedAt: number }

/** One conversation for each set of papers on each desk. They share the model and the voice, and nothing else. */
export const createSessions = async ({ store, llm, speech, mail = null, config }: Parts) => {
  const opened = new Map<string, Open>()
  const outage = await createOutage(store, mail)
  const shared = { speech, outage, config, voice: createVoice(speech), vigil: createVigil(config.AWAKE_MINUTES) }

  /** An answer is the proof that there is money again. */
  const watched: Llm = {
    ask: async (question) => {
      const answer = await llm.ask(question)
      outage.end()
      return answer
    },
  }

  const open = (place: Place): Promise<Session> => {
    const key = `${place.desk}/${place.packageId}`
    const known = opened.get(key)
    if (known) {
      known.usedAt = Date.now()
      return known.session
    }
    const session = createSession({ ...shared, id: place.packageId, store: storeAt(store, place), llm: watched, tasks: createTaskClient(store, config, place) })
    opened.set(key, { session, usedAt: Date.now() })
    session.catch(() => opened.delete(key))
    return session
  }

  /** Nothing is lost when a session is put away. It is built again from Box. */
  const tend = async (key: string, { session: opening, usedAt }: Open): Promise<void> => {
    const session = await opening
    if (!session.isIdle()) return session.watch()
    if (Date.now() - usedAt < config.DESK_IDLE_MINUTES * MINUTE_MS) return
    opened.delete(key)
    session.close()
  }

  setInterval(() => opened.forEach((item, key) => {
    tend(key, item).catch((error: unknown) => console.warn('Could not look at Box:', error))
  }), config.WATCH_MS).unref()

  return { open }
}

export type Sessions = Awaited<ReturnType<typeof createSessions>>
