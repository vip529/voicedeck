import { serveStatic } from '@hono/node-server/serve-static'
import { type Context, Hono, type MiddlewareHandler } from 'hono'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import { API, GUARD_HEADER } from '../../../shared/constants/api.ts'
import { MEDIA_TYPES, type MediaType } from '../../../shared/constants/media.ts'
import { type LibraryFile, ViewSchema } from '../../../shared/contracts/session.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import type { Session } from '../session/index.ts'

const STATUS = { noContent: 204, forbidden: 403, notFound: 404 } as const
const HEARTBEAT_MS = 15_000

const SentenceSchema = z.object({ text: z.string().trim().min(1).max(600) })

const ownPagesOnly: MiddlewareHandler = async (context, next) => {
  if (context.req.method !== 'GET' && context.req.header(GUARD_HEADER.name) !== GUARD_HEADER.value) return context.body(null, STATUS.forbidden)
  return next()
}

const sendBytes = (context: Context, bytes: Uint8Array | null, type: MediaType): Response | Promise<Response> =>
  bytes ? context.body(Uint8Array.from(bytes).buffer, { headers: { 'content-type': type, 'cache-control': 'no-store' } }) : context.notFound()

export const createApp = (session: Session, store: FileStore, webRoot: string): Hono => {
  const app = new Hono()
  app.use('/api/*', ownPagesOnly)

  app.get(API.events, (context) => streamSSE(context, async (stream) => {
    const stop = session.listen((event) => void stream.writeSSE({ data: JSON.stringify(event) }))
    stream.onAbort(stop)
    while (!stream.aborted) {
      await stream.sleep(HEARTBEAT_MS)
      await stream.writeSSE({ event: 'ping', data: '' })
    }
  }))

  app.post(API.hear, async (context) => context.json({ text: await session.hear(new Uint8Array(await context.req.arrayBuffer())) }))

  app.post(API.type, async (context) => {
    void session.tell(SentenceSchema.parse(await context.req.json()).text)
    return context.body(null, STATUS.noContent)
  })

  app.post(API.view, async (context) => {
    session.look(ViewSchema.parse(await context.req.json()))
    return context.body(null, STATUS.noContent)
  })

  app.get(`${API.speech}/:id`, async (context) => sendBytes(context, await session.speechFor(context.req.param('id')), MEDIA_TYPES.mp3))

  /** Only files that are in the library can be opened, whatever the address says. */
  const serveLibrary = (path: string, files: () => LibraryFile[]): void => {
    app.get(`${path}/:id`, async (context) => {
      const file = files().find(({ id }) => id === context.req.param('id'))
      return sendBytes(context, file ? await store.read(file.path) : null, MEDIA_TYPES.pdf)
    })
  }
  serveLibrary(API.form, () => session.library().forms)
  serveLibrary(API.document, () => session.library().documents)

  app.use('*', serveStatic({ root: webRoot }))
  return app
}
