import { motion } from 'motion/react'
import type { Graph } from '../../shared/contracts/document.ts'
import type { Library, SessionState } from '../../shared/contracts/session.ts'
import { Check } from 'lucide-react'
import { UI } from '../copy/en.ts'
import { PAPER } from '../layout/constants.ts'
import type { Pose } from '../layout/poses.ts'
import { type Box, countBoxes } from '../lib/boxes.ts'
import { FADE } from '../theme/motion.ts'

type Props = { library: Library; graph: Graph; state: SessionState; boxes: readonly Box[]; poses: ReadonlyMap<string, Pose> }

const HEADING_LIFT = 32
const BADGE = 20
const readable = (id: string): string => id.replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase())

/** The name and progress above each form. */
export const PackageLabels = ({ library, graph, state, boxes, poses }: Props) => (
  <>
    {library.forms.map(({ id, path }) => {
      const pose = poses.get(path)
      const own = boxes.filter((box) => box.field.formId === id)
      const unsure = countBoxes(own, 'uncertain') + countBoxes(own, 'missing')
      const final = state.workspace.status[id] === 'final'
      return pose && (
        <motion.div
          key={path} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={FADE}
          className="pointer-events-none absolute flex items-baseline justify-between gap-3 text-note"
          style={{ left: pose.x, top: pose.y - HEADING_LIFT, width: PAPER.width * pose.scale }}
        >
          <span className="truncate font-medium">{graph.forms.find((form) => form.id === id)?.title ?? readable(id)}</span>
          {own.length > 0 && (
            <span className={`hidden shrink-0 items-center gap-1 md:flex ${unsure > 0 ? 'text-unsure' : 'text-quiet'}`}>
              {final && <Check aria-label={UI.status.final} className="size-3.5 text-sure" />}
              {countBoxes(own, 'filled')}/{own.length}
            </span>
          )}
        </motion.div>
      )
    })}
    {library.documents.map(({ id, path }) => {
      const pose = poses.get(path)
      return pose && state.activity.analyst === 'reading' && state.read.sources.includes(id) && (
        <motion.span
          key={path} className="pointer-events-none absolute z-10 grid size-5 place-items-center rounded-full bg-sure text-desk"
          style={{ left: pose.x + PAPER.width * pose.scale - BADGE / 2, top: pose.y - BADGE / 2 }}
          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={FADE}
        >
          <Check aria-hidden="true" className="size-3" strokeWidth={3} />
        </motion.span>
      )
    })}
  </>
)
