import { z } from 'zod'
import type { Mailer } from '../../../platform/mail/resend.ts'
import { readJson, writeJson } from '../../../platform/store/json.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import { FILES } from '../../../shared/constants/paths.ts'
import { OUT_OF_MONEY_MAIL } from './copy.ts'

const OutageSchema = z.object({ on: z.boolean(), mailed: z.boolean() })
type State = z.infer<typeof OutageSchema>
type Listener = (on: boolean) => void

const NONE: State = { on: false, mailed: false }

/** Remembers that the money ran out, also through a restart, so that it is mailed once and not for every visitor. */
export const createOutage = async (store: FileStore, mail: Mailer | null) => {
  const listeners = new Set<Listener>()
  let state = (await readJson(store, FILES.outage, OutageSchema)) ?? NONE
  let mailing = false
  let saving = Promise.resolve()

  const change = (next: State): void => {
    const turned = next.on !== state.on
    state = next
    saving = saving.then(() => writeJson(store, FILES.outage, next)).catch((error: unknown) => console.warn('The outage was not saved:', error))
    if (turned) listeners.forEach((listener) => listener(next.on))
  }

  /** A mail that could not be sent is tried again the next time someone runs into the same outage. */
  const tellOwner = async (): Promise<void> => {
    if (!mail || mailing || state.mailed) return
    mailing = true
    try {
      await mail(OUT_OF_MONEY_MAIL)
      if (state.on) change({ on: true, mailed: true })
    } catch (error) {
      console.warn('The mail about the money was not sent:', error)
    } finally {
      mailing = false
    }
  }

  return {
    begin: async (): Promise<void> => {
      if (!state.on) change({ on: true, mailed: false })
      await tellOwner()
    },
    end: (): void => {
      if (state.on) change(NONE)
    },
    listen: (listener: Listener): (() => void) => {
      listeners.add(listener)
      listener(state.on)
      return () => listeners.delete(listener)
    },
  }
}

export type Outage = Awaited<ReturnType<typeof createOutage>>
