import type { Transition } from 'motion/react'

/** One spring moves the paper, one fade changes everything else. */
export const MOVE: Transition = { type: 'spring', stiffness: 120, damping: 22, mass: 0.9 }
export const FADE: Transition = { duration: 0.28, ease: [0.2, 0, 0, 1] }

/** Seconds between two boxes that change together. */
export const STAGGER = { fill: 0.045, ripple: 0.09 } as const
export const DRAW_SECONDS = 0.55

/** Paper moved by hand stays under the hand. */
export const FOLLOW = { duration: 0 } as const
