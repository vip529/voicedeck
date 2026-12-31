import { AnimatePresence, motion } from 'motion/react'
import { Lock } from 'lucide-react'
import { edgeOf, footOf, type Pose } from '../layout/poses.ts'
import type { Box } from '../lib/boxes.ts'
import type { Point, Size } from '../lib/types.ts'
import { DRAW_SECONDS, FADE, STAGGER } from '../theme/motion.ts'

type Props = { boxes: readonly Box[]; poses: ReadonlyMap<string, Pose>; pathOf: (formId: string) => string | undefined; screen: Size; from: Point }

const ARRIVE = 0.45
const LOCK = 18
/** How far a thread leans towards the place it comes from. */
const BEND = 0.55

const thread = (from: Point, to: Point): string => {
  const lean = (from.y - to.y) * BEND
  return `M${from.x},${from.y} C${from.x},${from.y - lean} ${to.x},${to.y + lean} ${to.x},${to.y}`
}

/** The domino effect: one value reaches out to every box that will change, and a lock closes on each one that will not. */
export const Ripple = ({ boxes, poses, pathOf, screen, from }: Props) => {
  const touched = boxes.flatMap((box) => {
    const pose = poses.get(pathOf(box.field.formId) ?? '')
    return pose && (box.mark.kind === 'changing' || box.mark.kind === 'staying') ? [{ ...box, at: box.mark.kind === 'changing' ? footOf(pose, box.field.rect) : edgeOf(pose, box.field.rect) }] : []
  })
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <svg aria-hidden="true" width={screen.width} height={screen.height} className="absolute inset-0">
        <AnimatePresence>
          {touched.map(({ field, mark, at }) => mark.kind === 'changing' && (
            <motion.path
              key={field.id} d={thread(from, at)} fill="none" stroke="var(--active)" strokeWidth={1.5} strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.75 }} exit={{ opacity: 0 }}
              transition={{ pathLength: { duration: DRAW_SECONDS, delay: ARRIVE + mark.order * STAGGER.ripple, ease: [0.2, 0, 0, 1] }, opacity: { duration: 0.1, delay: ARRIVE + mark.order * STAGGER.ripple } }}
            />
          ))}
        </AnimatePresence>
      </svg>
      <AnimatePresence>
        {touched.map(({ field, mark, at }) => mark.kind === 'staying' && (
          <motion.span
            key={field.id} className="absolute grid size-[18px] place-items-center rounded-full bg-desk text-ink ring-1 ring-faint" style={{ left: at.x - LOCK / 2, top: at.y - LOCK / 2 }}
            initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ ...FADE, delay: ARRIVE }}
          >
            <Lock aria-hidden="true" className="size-2.5" />
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  )
}
