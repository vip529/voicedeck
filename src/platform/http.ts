const RETRY_STATUS = new Set([409, 429, 500, 502, 503, 504])
const RETRY_DELAYS_MS = [300, 900, 2_000, 4_000]
const ERROR_BODY_LIMIT = 1_000

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

type RequestOptions = Omit<RequestInit, 'signal'> & { timeoutMs?: number; retry?: boolean }

const DEFAULT_TIMEOUT_MS = 60_000

/** fetch that throws on failure and retries the kinds of failure that go away by themselves. */
export const request = async (url: string, options: RequestOptions = {}): Promise<Response> => {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, retry = true, ...init } = options
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
    if (response.ok) return response
    const delay = RETRY_DELAYS_MS[attempt]
    const body = (await response.text()).slice(0, ERROR_BODY_LIMIT)
    if (!retry || delay === undefined || !RETRY_STATUS.has(response.status)) {
      throw new HttpError(response.status, `${init.method ?? 'GET'} ${new URL(url).pathname} ${response.status} ${body}`)
    }
    await sleep(delay)
  }
}
