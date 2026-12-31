import { motion } from 'motion/react'
import type { Library, SessionState } from '../../shared/contracts/session.ts'
import { Check } from 'lucide-react'
import { PACKAGE, PAPER } from '../layout/constants.ts'
import type { Pose } from '../layout/poses.ts'
import type { Box } from '../lib/boxes.ts'
import { FADE } from '../theme/motion.ts'
import { paperOf, type Papers } from '../state/use-papers.ts'
import { FormProgress } from './FormProgress.tsx'

type Props = {
  library: Library
  papers: Papers
  state: SessionState
  boxes: readonly Box[]
  poses: ReadonlyMap<string, Pose>
  compact: boolean
}

const HEADING = PACKAGE.heading - 6
const BADGE = 20
const TRAY_LABEL = { width: PACKAGE.trayWidth + PACKAGE.trayPaperGap - 8, drop: 8 } as const

/** The name of every paper on the desk, and how far along each form is. */
export const PackageLabels = ({ library, papers, state, boxes, poses, compact }: Props) => (
  <>
    {library.forms.map((form) => {
      const { id, path } = form
      const pose = poses.get(path)
      return pose && (
        <motion.div
          key={path} initial={{ opacity: 0 }} animate={{ opacity: pose.opacity }} exit={{ opacity: 0 }} transition={FADE}
          className="pointer-events-none absolute flex items-end justify-between gap-3 pb-2"
          style={{ left: pose.x, top: pose.y - HEADING, width: PAPER.width * pose.scale, height: HEADING }}
        >
          <span className={compact ? 'line-clamp-2 text-xs leading-tight font-medium' : 'truncate text-body font-semibold'}>{paperOf(papers, form).name}</span>
          {!compact && <FormProgress brief boxes={boxes.filter((box) => box.field.formId === id)} final={state.workspace.status[id] === 'final'} />}
        </motion.div>
      )
    })}
    {!compact && library.documents.map((file) => {
      const { path } = file
      const pose = poses.get(path)
      return pose && (
        <motion.p
          key={path} initial={{ opacity: 0 }} animate={{ opacity: pose.opacity }} exit={{ opacity: 0 }} transition={FADE}
          className="pointer-events-none absolute line-clamp-2 text-center text-xs leading-tight text-balance text-quiet"
          style={{ left: pose.x + (PAPER.width * pose.scale - TRAY_LABEL.width) / 2, top: pose.y + PAPER.height * pose.scale + TRAY_LABEL.drop, width: TRAY_LABEL.width }}
        >
          {paperOf(papers, file).name}
        </motion.p>
      )
    })}
    {library.documents.map(({ id, path }) => {
      const pose = poses.get(path)
      return pose && state.activity.analyst === 'reading' && state.read.sources.includes(id) && (
        <motion.span
          key={`read:${path}`} className="pointer-events-none absolute z-10 grid size-5 place-items-center rounded-full bg-sure text-desk"
          style={{ left: pose.x + PAPER.width * pose.scale - BADGE / 2, top: pose.y - BADGE / 2 }}
          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={FADE}
        >
          <Check aria-hidden="true" className="size-3" strokeWidth={3} />
        </motion.span>
      )
    })}
  </>
)
