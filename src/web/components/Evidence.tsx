import { motion } from 'motion/react'
import type { Rect } from '../../shared/contracts/document.ts'
import { DRAW_SECONDS } from '../theme/motion.ts'

type Props = { rect: Rect; newest: boolean }

const PADDING = 4

/** Drawn like a marker pen, from left to right, over the exact words. */
export const Evidence = ({ rect, newest }: Props) => (
  <motion.span
    aria-hidden="true"
    className={`absolute origin-left rounded-[2px] mix-blend-multiply ${newest ? 'bg-active-wash' : 'bg-unsure-wash'}`}
    style={{ left: rect.x - PADDING, top: rect.y - PADDING, width: rect.width + 2 * PADDING, height: rect.height + 2 * PADDING }}
    initial={{ scaleX: 0 }}
    animate={{ scaleX: 1 }}
    transition={{ duration: DRAW_SECONDS, delay: 0.45, ease: [0.2, 0, 0, 1] }}
  />
)
