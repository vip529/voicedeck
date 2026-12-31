import { useCallback, useEffect, useRef, useState } from 'react'
import type { View } from '../../shared/contracts/session.ts'
import { useClient } from './client.ts'

const PACKAGE: View = { mode: 'package' }
const same = (a: View | null, b: View): boolean => JSON.stringify(a) === JSON.stringify(b)

/** The Conductor moves the camera, and so may the person. The last one to move it wins.
 * A new visit starts with all the forms, unless something is waiting for an answer. */
export const useView = (remote: View | undefined, resume: boolean): readonly [View, (view: View) => void] => {
  const { sendView } = useClient()
  const [view, setView] = useState<View>(remote ?? PACKAGE)
  const reported = useRef<View | null>(null)

  const show = useCallback((next: View): void => {
    setView(next)
    if (same(reported.current, next)) return
    reported.current = next
    sendView(next).catch((error: unknown) => console.warn('The view was not reported:', error))
  }, [sendView])

  useEffect(() => {
    if (!remote || same(reported.current, remote)) return
    const first = reported.current === null
    reported.current = remote
    if (first && !resume) show(PACKAGE)
    else setView(remote)
  }, [remote, resume, show])

  return [view, show]
}
