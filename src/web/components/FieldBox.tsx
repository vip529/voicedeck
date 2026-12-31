import { motion } from 'motion/react'
import { UI } from '../copy/en.ts'
import type { Box } from '../lib/boxes.ts'
import { FADE, STAGGER } from '../theme/motion.ts'

type Props = { box: Box; order: number; focused: boolean; onSelect: (() => void) | null }

/** Forms leave a little room between the printed edge and the first letter. */
const BLEED = 8

/** Small boxes, long values and boxes with several lines all have to stay readable. */
const LETTER = { size: 11.5, least: 6.5, ofHeight: 0.78, width: 0.52, padding: 18 } as const
const SEVERAL_LINES = 34

const letterSize = (text: string, width: number, height: number): number => {
  if (height >= SEVERAL_LINES) return LETTER.size
  const byWidth = (width - LETTER.padding) / (text.length * LETTER.width)
  return Math.max(Math.min(LETTER.size, height * LETTER.ofHeight, byWidth), LETTER.least)
}

const CLEAR = 'rgba(255,255,255,0)'

const STATE_STYLE: Record<Box['state'], string> = {
  empty: '',
  filled: 'text-neutral-900',
  uncertain: 'bg-unsure-wash ring-1 ring-unsure',
  missing: 'bg-unsure-wash ring-1 ring-unsure',
  manual: 'text-quiet',
}

const MARK_STYLE: Record<Box['mark']['kind'], string> = {
  plain: '',
  changing: 'bg-active text-on-active',
  staying: 'text-neutral-900 ring-[2.5px] ring-neutral-700',
  hidden: 'bg-black',
}

const textOf = ({ mark, state, value, field }: Box): string => {
  if (mark.kind === 'hidden') return ''
  if (mark.kind === 'changing') return mark.to
  if (state === 'manual') return field.attribute === 'signature' ? UI.sign.signature : UI.sign.signedDate
  return value
}

/** Sits exactly on a box of the printed form. Its colours are on white paper in every theme. */
export const FieldBox = ({ box, order, focused, onSelect }: Props) => {
  const { field, state, mark, value } = box
  const text = textOf(box)
  const delay = mark.kind === 'changing' ? mark.order * STAGGER.ripple : order * STAGGER.fill
  const { x, y, width, height } = field.rect
  return (
    <button
      type="button"
      tabIndex={onSelect ? 0 : -1}
      aria-label={UI.field(field.label, mark.kind === 'hidden' ? UI.hidden : value)}
      onClick={(event) => {
        if (!onSelect) return
        event.stopPropagation()
        onSelect()
      }}
      className={`absolute flex items-center overflow-hidden rounded-[2px] text-left font-medium transition-[box-shadow,background-color] duration-300 ${mark.kind === 'plain' ? STATE_STYLE[state] : MARK_STYLE[mark.kind]} ${focused ? 'ring-2 ring-active' : ''} ${onSelect ? '' : 'pointer-events-none'}`}
      style={{ left: x - BLEED, top: y, width: width + BLEED, height, fontSize: letterSize(text, width + BLEED, height) }}
    >
      {text && (
        <motion.span
          key={text}
          className={`flex h-full w-full px-[9px] ${height >= SEVERAL_LINES ? 'py-1.5 leading-tight' : 'items-center leading-none whitespace-nowrap'} ${state === 'manual' ? 'text-[9.5px] font-normal' : ''}`}
          initial={{ opacity: 0, backgroundColor: mark.kind === 'changing' ? CLEAR : 'var(--activeWash)' }}
          animate={{ opacity: 1, backgroundColor: CLEAR }}
          transition={{ opacity: { ...FADE, delay }, backgroundColor: { duration: 1.4, delay: delay + 0.25 } }}
        >
          {text}
        </motion.span>
      )}
    </button>
  )
}
