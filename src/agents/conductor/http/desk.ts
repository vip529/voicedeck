import type { Context, MiddlewareHandler } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import type { Config } from '../../../platform/config.ts'
import { createDeskId, type DeskId, isDeskId } from '../../../platform/store/desks.ts'

const COOKIE = 'voicedeck-desk'
const DAY_SECONDS = 86_400
/** No script can read it and no other site can act with it, so a desk opens only in the browser that first got it. */
const OPTIONS = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: 30 * DAY_SECONDS } as const

/** Whose desk this request is about. `undefined` is a visitor who has none. */
export const deskOf = (context: Context, desks: Config['DESKS']): DeskId | undefined => {
  if (desks === 'one') return null
  const id = getCookie(context, COOKIE)
  return isDeskId(id) ? id : undefined
}

/** A visitor gets a desk together with the page, before the page asks for anything. */
export const giveDesk = (desks: Config['DESKS']): MiddlewareHandler => async (context, next) => {
  if (deskOf(context, desks) === undefined) setCookie(context, COOKIE, createDeskId(), OPTIONS)
  return next()
}
