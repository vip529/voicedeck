import { API, GUARD_HEADER } from '../src/shared/constants/api.ts'
import { PACKAGE_IDS } from '../src/shared/constants/packages.ts'
import { MEDIA_TYPES } from '../src/shared/constants/media.ts'
import { ServerEventSchema, type SessionState } from '../src/shared/contracts/session.ts'

/** Says each argument to a running Conductor and prints what comes back, and how long it took. */
const SERVER = process.env.CONDUCTOR_URL ?? 'http://localhost:8080'
const addresses = API.of(PACKAGE_IDS.find((id) => id === process.env.PACKAGE) ?? 'school')
const PATIENCE_MS = 90_000
const SETTLE_MS = 1_200

let state: SessionState | null = null
let since = Date.now()
let finished: () => void = () => undefined
const log = (...words: unknown[]): void => console.log(`  ${((Date.now() - since) / 1000).toFixed(1)}s`, ...words)

const receive = (data: string): void => {
  const event = ServerEventSchema.parse(JSON.parse(data))
  if (event.type === 'say') {
    event.lines.forEach(({ language, text, view }) => log(`[${language}] ${text}`, view?.mode === 'focus' ? view.fieldId : view?.mode ?? ''))
    const [first] = event.lines
    if (first) void fetch(`${SERVER}${addresses.speech}/${first.id}`).then((response) => log(`sound ready, ${response.status}`))
  }
  if (event.type !== 'state') return
  const before = state
  state = event.state
  if (before && !before.preview && state.preview) log(`preview: ${state.preview.changes.length} change, ${state.preview.kept.length} stay`)
  if (before && before.workspace.revision !== state.workspace.revision) log('boxes changed on screen')
  if (before?.busy && !state.busy) finished()
}

const follow = async (): Promise<void> => {
  const reader = (await fetch(SERVER + addresses.events)).body?.pipeThrough(new TextDecoderStream()).getReader()
  let rest = ''
  for (;;) {
    const { value, done } = (await reader?.read()) ?? { done: true, value: '' }
    if (done) return
    const parts = (rest + value).split('\n\n')
    rest = parts.pop() ?? ''
    parts.map((part) => /^data: (\{.*)$/m.exec(part)?.[1]).forEach((data) => { if (data) receive(data) })
  }
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

void follow()
await wait(SETTLE_MS)
for (const text of process.argv.slice(2)) {
  since = Date.now()
  console.log(`> ${text}`)
  const answered = new Promise<void>((resolve) => { finished = resolve })
  await fetch(SERVER + addresses.type, {
    method: 'POST', body: JSON.stringify({ text }), headers: { 'content-type': MEDIA_TYPES.json, [GUARD_HEADER.name]: GUARD_HEADER.value },
  })
  await Promise.race([answered, wait(PATIENCE_MS)])
  await wait(SETTLE_MS)
}
process.exit()
