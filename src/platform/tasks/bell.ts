import { serve } from '@hono/node-server'
import { Hono } from 'hono'

const RING_PATH = '/ring'
const NO_CONTENT = 204

/** The only door of a worker Sprite. It says nothing and tells nothing. */
export const serveBell = (port: number, ring: () => void): void => {
  const app = new Hono()
  app.post(RING_PATH, (context) => {
    ring()
    return context.body(null, NO_CONTENT)
  })
  serve({ fetch: app.fetch, port })
}
