import { execFile } from 'node:child_process'

const MINUTE_MS = 60_000
const KEEP_AWAKE = { command: 'sprite-env', args: ['keep-awake', '--for'] } as const

export type Vigil = { extend: () => void; isAwake: () => boolean }

/** Sprites sleep when idle. This holds one awake while there is a conversation going on, and a little longer. */
export const createVigil = (minutes: number): Vigil => {
  let until = 0
  return {
    extend: () => {
      const left = until - Date.now()
      if (left > (minutes / 2) * MINUTE_MS) return
      until = Date.now() + minutes * MINUTE_MS
      execFile(KEEP_AWAKE.command, [...KEEP_AWAKE.args, `${minutes}m`], () => undefined)
    },
    isAwake: () => Date.now() < until,
  }
}
