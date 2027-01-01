import { serveStatic } from '@hono/node-server/serve-static'
import { type Context, Hono, type MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import type { Config } from '../../../platform/config.ts'
import type { Examples } from '../../../platform/examples.ts'
import type { DeskId } from '../../../platform/store/desks.ts'
import { API, GUARD_HEADER, PACKAGE_PARAMETER } from '../../../shared/constants/api.ts'
import { MEDIA_TYPES, type MediaType } from '../../../shared/constants/media.ts'
import { DOWNLOAD_NAME } from '../../../shared/constants/paths.ts'
import { isExampleId } from '../../../shared/constants/examples.ts'
import { isPackageId, PACKAGE_IDS } from '../../../shared/constants/packages.ts'
import { FILE_KINDS, LIMITS } from '../../../shared/constants/uploads.ts'
import { ViewSchema, type Welcome } from '../../../shared/contracts/session.ts'
import { toFileName } from '../../../shared/utils/files.ts'
import type { Sessions } from '../session/all.ts'
import type { Session } from '../session/index.ts'
import { hourlyBudget } from './budget.ts'
import { deskOf, giveDesk } from './desk.ts'

const STATUS = { noContent: 204, forbidden: 403, notFound: 404 } as const
const HEARTBEAT_MS = 15_000

const SentenceSchema = z.object({ text: z.string().trim().min(1).max(600) })
const NameSchema = z.string().trim().min(1).max(200)

const OWNER = 'owner'

type Env = { Variables: { desk: DeskId; session: Session } }

const ownPagesOnly: MiddlewareHandler = async (context, next) => {
  if (context.req.method !== 'GET' && context.req.header(GUARD_HEADER.name) !== GUARD_HEADER.value) return context.body(null, STATUS.forbidden)
  return next()
}

const editableOnly: MiddlewareHandler<Env> = async (context, next) =>
  context.var.session.editable ? next() : context.body(null, STATUS.forbidden)

const sendBytes = (context: Context, bytes: Uint8Array | null, type: MediaType): Response | Promise<Response> =>
  bytes ? context.body(Uint8Array.from(bytes).buffer, { headers: { 'content-type': type, 'cache-control': 'no-store' } }) : context.notFound()

const bodyOf = async (context: Context): Promise<Uint8Array> => new Uint8Array(await context.req.arrayBuffer())

type Parts = { sessions: Sessions; examples: Examples; config: Pick<Config, 'WEB_ROOT' | 'DESKS' | 'REQUESTS_PER_HOUR'> }

export const createApp = ({ sessions, examples, config: { WEB_ROOT, DESKS, REQUESTS_PER_HOUR } }: Parts): Hono<Env> => {
  const app = new Hono<Env>()
  const budget = hourlyBudget<Env>(REQUESTS_PER_HOUR, ({ var: { desk } }) => desk ?? OWNER)
  app.use('/api/*', ownPagesOnly, async (context, next) => {
    const desk = deskOf(context, DESKS)
    if (desk === undefined) return context.body(null, STATUS.forbidden)
    context.set('desk', desk)
    return next()
  })

  app.get(API.packages, async (context) => {
    const { desk } = context.var
    const packages = await Promise.all(PACKAGE_IDS.map(async (packageId) => (await sessions.open({ desk, packageId })).summary()))
    return context.json({ isVisitor: desk !== null, packages } satisfies Welcome)
  })

  app.use(`${API.packages}/:${PACKAGE_PARAMETER}/*`, async (context, next) => {
    const id = context.req.param(PACKAGE_PARAMETER) ?? ''
    if (!isPackageId(id)) return context.notFound()
    context.set('session', await sessions.open({ desk: context.var.desk, packageId: id }))
    return next()
  })

  app.get(API.route.events, (context) => streamSSE(context, async (stream) => {
    const stop = context.var.session.listen((event) => void stream.writeSSE({ data: JSON.stringify(event) }))
    stream.onAbort(stop)
    while (!stream.aborted) {
      await stream.sleep(HEARTBEAT_MS)
      await stream.writeSSE({ event: 'ping', data: '' })
    }
  }))

  app.post(API.route.hear, budget, bodyLimit({ maxSize: LIMITS.audioBytes }), async (context) => context.json({ text: await context.var.session.hear(await bodyOf(context)) }))

  app.post(API.route.type, budget, async (context) => {
    void context.var.session.tell(SentenceSchema.parse(await context.req.json()).text)
    return context.body(null, STATUS.noContent)
  })

  app.post(API.route.view, async (context) => {
    context.var.session.look(ViewSchema.parse(await context.req.json()))
    return context.body(null, STATUS.noContent)
  })

  app.post(API.route.restart, async (context) => {
    await context.var.session.restart()
    return context.body(null, STATUS.noContent)
  })

  app.get(API.route.filled, async (context) => {
    context.header('content-disposition', `attachment; filename="${DOWNLOAD_NAME}"`)
    return sendBytes(context, await context.var.session.download(), MEDIA_TYPES.zip)
  })

  app.get(`${API.route.speech}/:id`, async (context) =>
    sendBytes(context, await context.var.session.speechFor(context.req.param('id')), MEDIA_TYPES.mp3))

  app.post(`${API.route.examples}/:id`, editableOnly, budget, async (context) => {
    const id = context.req.param('id')
    if (!isExampleId(id)) return context.notFound()
    await context.var.session.replaceWith(id, await examples.load(id))
    return context.body(null, STATUS.noContent)
  })

  /** Only files that are in the library can be opened, whatever the address says. */
  for (const kind of FILE_KINDS) {
    const path = `${API.route.files[kind]}/:name` as const
    app.get(path, async (context) => sendBytes(context, await context.var.session.openFile(kind, context.req.param('name')), MEDIA_TYPES.pdf))
    app.put(path, editableOnly, budget, bodyLimit({ maxSize: LIMITS.bytes, onError: (context) => context.json({ refusal: 'tooLarge' }) }), async (context) => {
      const name = toFileName(NameSchema.parse(context.req.param('name')))
      return context.json({ refusal: await context.var.session.add(kind, name, await bodyOf(context)) })
    })
    app.delete(path, editableOnly, async (context) => {
      await context.var.session.remove(kind, context.req.param('name'))
      return context.body(null, STATUS.noContent)
    })
  }

  app.use('*', giveDesk(DESKS), serveStatic({ root: WEB_ROOT }))
  return app
}
