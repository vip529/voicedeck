import { useEffect, useMemo, useState } from 'react'
import type { View } from '../../shared/contracts/session.ts'
import { SCROLL } from '../layout/constants.ts'
import { type Pose, scrollPoses, scrollRange } from '../layout/poses.ts'

type Scroll = { view: View; offset: number }

const KEYS: Readonly<Record<string, number>> = { ArrowDown: SCROLL.line, ArrowUp: -SCROLL.line, PageDown: SCROLL.page, PageUp: -SCROLL.page }

const isTyping = (target: EventTarget | null): boolean => target instanceof HTMLInputElement

/** Lets a person move the open paper by hand. When the camera moves again, it starts from where the camera points. */
export const useScroll = (view: View, poses: ReadonlyMap<string, Pose>): { poses: ReadonlyMap<string, Pose>; scrolled: boolean } => {
  const [scroll, setScroll] = useState<Scroll>({ view, offset: 0 })
  const { up, down } = useMemo(() => scrollRange(poses), [poses])
  const offset = scroll.view === view ? Math.min(Math.max(scroll.offset, up), down) : 0

  useEffect(() => {
    if (up === 0 && down === 0) return
    let finger = 0
    const move = (distance: number): void => setScroll((now) => {
      const from = now.view === view ? now.offset : 0
      return { view, offset: Math.min(Math.max(from + distance, up), down) }
    })
    const onWheel = ({ deltaY, deltaMode, ctrlKey }: WheelEvent): void => {
      if (!ctrlKey) move(deltaMode === WheelEvent.DOM_DELTA_PIXEL ? deltaY : deltaY * SCROLL.wheelLine)
    }
    const onKey = ({ key, target }: KeyboardEvent): void => {
      const distance = KEYS[key]
      if (distance !== undefined && !isTyping(target)) move(distance)
    }
    const onTouchStart = ({ touches }: TouchEvent): void => { finger = touches[0]?.clientY ?? 0 }
    const onTouchMove = (event: TouchEvent): void => {
      const [touch, second] = event.touches
      if (!touch || second) return
      event.preventDefault()
      move(finger - touch.clientY)
      finger = touch.clientY
    }
    const ending = new AbortController()
    const { signal } = ending
    window.addEventListener('wheel', onWheel, { signal, passive: true })
    window.addEventListener('keydown', onKey, { signal })
    window.addEventListener('touchstart', onTouchStart, { signal, passive: true })
    window.addEventListener('touchmove', onTouchMove, { signal, passive: false })
    return () => ending.abort()
  }, [view, up, down])

  return { poses: useMemo(() => scrollPoses(poses, offset), [poses, offset]), scrolled: offset !== 0 }
}
