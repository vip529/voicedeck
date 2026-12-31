import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect } from 'react'

const SECONDS = 1.6

export const CountUp = ({ value, className }: { value: number; className: string }) => {
  const count = useMotionValue(0)
  const text = useTransform(count, (now) => Math.round(now).toString())
  useEffect(() => {
    const running = animate(count, value, { duration: SECONDS, ease: 'easeOut' })
    return () => running.stop()
  }, [count, value])
  return <motion.span className={className}>{text}</motion.span>
}
