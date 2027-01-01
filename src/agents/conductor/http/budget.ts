import type { Context, Env, MiddlewareHandler } from 'hono'

const HOUR_MS = 3_600_000
const TOO_MANY_REQUESTS = 429

/** Lets each caller through a number of times in any hour. It is high enough that only a machine ever meets it. */
export const hourlyBudget = <E extends Env>(limit: number, callerOf: (context: Context<E>) => string): MiddlewareHandler<E> => {
  const used = new Map<string, number[]>()
  return async (context, next) => {
    const since = Date.now() - HOUR_MS
    for (const [caller, moments] of used) if ((moments.at(-1) ?? 0) <= since) used.delete(caller)
    const caller = callerOf(context)
    const recent = (used.get(caller) ?? []).filter((moment) => moment > since)
    if (recent.length >= limit) return context.body(null, TOO_MANY_REQUESTS)
    used.set(caller, [...recent, Date.now()])
    return next()
  }
}
