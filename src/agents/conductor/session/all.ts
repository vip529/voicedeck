import { PACKAGE_IDS, type PackageId } from '../../../shared/constants/packages.ts'
import type { Config } from '../../../platform/config.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import type { Speech } from '../../../platform/speech/deepgram.ts'
import { packageStore } from '../../../platform/store/scoped.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import { createTaskClient } from '../../../platform/tasks/client.ts'
import { createSession, type Session } from './index.ts'

type Parts = { store: FileStore; llm: Llm; speech: Speech; config: Config }

export type Sessions = ReadonlyMap<PackageId, Session>

/** One conversation for each package. They share the model and the voice, and nothing else. */
export const createSessions = async ({ store, llm, speech, config }: Parts): Promise<Sessions> => {
  const sessions = new Map(await Promise.all(PACKAGE_IDS.map(async (id) =>
    [id, await createSession({ id, store: packageStore(store, id), llm, speech, config, tasks: createTaskClient(store, config, id) })] as const)))
  setInterval(() => sessions.forEach((session) => {
    session.watch().catch((error: unknown) => console.warn('Could not look at Box:', error))
  }), config.WATCH_MS)
  return sessions
}
