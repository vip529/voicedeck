import { useEffect, useState } from 'react'
import type { Graph } from '../../shared/contracts/document.ts'
import { type Library, ServerEventSchema, type SessionState, type SpokenLine } from '../../shared/contracts/session.ts'
import { unroll } from '../lib/unroll.ts'
import { useClient } from './client.ts'

type Feed = { connected: boolean; library: Library | null; graph: Graph | null; state: SessionState | null; lines: SpokenLine[] }

const EMPTY: Feed = { connected: false, library: null, graph: null, state: null, lines: [] }

/** Everything the Conductor knows, kept up to date. The browser holds no truth of its own. */
export const useSession = (): Feed => {
  const { eventsUrl } = useClient()
  const [feed, setFeed] = useState(EMPTY)

  useEffect(() => {
    const events = new EventSource(eventsUrl)
    events.onopen = () => setFeed((now) => ({ ...now, connected: true }))
    events.onerror = () => setFeed((now) => ({ ...now, connected: false }))
    events.onmessage = ({ data }: MessageEvent<string>) => {
      const event = ServerEventSchema.parse(JSON.parse(data))
      setFeed((now) => {
        switch (event.type) {
          case 'library': return { ...now, library: event.library }
          case 'graph': return { ...now, graph: unroll(event.graph) }
          case 'state': return { ...now, state: event.state }
          case 'say': return { ...now, lines: event.lines }
        }
      })
    }
    return () => events.close()
  }, [eventsUrl])

  return feed
}
