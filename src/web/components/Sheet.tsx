import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { PAPER } from '../layout/constants.ts'
import type { Pose } from '../layout/poses.ts'
import { FOLLOW, MOVE } from '../theme/motion.ts'
import { PdfPage } from './PdfPage.tsx'

type Props = { url: string; label: string; pose: Pose; raised: boolean; byHand: boolean; onOpen: (() => void) | null; children?: ReactNode }

/** One paper that knows how to travel, and unrolls when it is opened. */
export const Sheet = ({ url, label, pose: { x, y, scale, height, opacity, layer }, raised, byHand, onOpen, children }: Props) => (
  <motion.section
    aria-label={label}
    aria-hidden={opacity === 0}
    initial={false}
    animate={{ x, y, scale, height, opacity }}
    transition={byHand ? FOLLOW : MOVE}
    className={`absolute top-0 left-0 overflow-hidden origin-top-left bg-sheet transition-shadow duration-500 ${raised ? 'shadow-lift' : 'shadow-sheet'} ${opacity === 0 ? 'pointer-events-none' : ''}`}
    style={{ width: PAPER.width, zIndex: layer }}
  >
    <PdfPage url={url} scale={scale} all={height > PAPER.height} />
    {children}
    {onOpen && <button type="button" aria-label={label} onClick={onOpen} className="absolute inset-0" />}
  </motion.section>
)
