import { useCallback, useEffect, useRef, useState } from 'react'
import type { View } from '../../shared/contracts/session.ts'
import { sendView } from '../lib/api.ts'

const PACKAGE: View = { mode: 'package' }
const same = (a: View | null, b: View): boolean => JSON.stringify(a) === JSON.stringify(b)

/** The Conductor moves the camera, and so may the person. The last one to move it wins. */
export const useView = (remote: View | undefined): readonly [View, (view: View) => void] => {
  const [view, setView] = useState<View>(remote ?? PACKAGE)
  const reported = useRef<View | null>(null)

  useEffect(() => {
    if (!remote || same(reported.current, remote)) return
    reported.current = remote
    setView(remote)
  }, [remote])

  const show = useCallback((next: View): void => {
    setView(next)
    if (same(reported.current, next)) return
    reported.current = next
    sendView(next).catch((error: unknown) => console.warn('The view was not reported:', error))
  }, [])

  return [view, show]
}
