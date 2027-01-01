import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { request } from '../http.ts'

const EMAILS_PATH = '/emails'

export type Mail = { subject: string; text: string }
/** Sends to whoever looks after this VoiceDeck. */
export type Mailer = (mail: Mail) => Promise<void>

/** Looks for the connector only when there is something to send, so VoiceDeck also runs without one. Null when nobody wants mail. */
export const createMailer = (config: Config): Mailer | null => {
  const { ALERT_EMAIL: to, ALERT_FROM: from } = config
  if (!to) return null
  return async ({ subject, text }) => {
    const base = await findConnector(config, 'resend')
    await request(base + EMAILS_PATH, {
      method: 'POST', headers: { 'content-type': MEDIA_TYPES.json }, body: JSON.stringify({ from, to: [to], subject, text }),
    })
  }
}
