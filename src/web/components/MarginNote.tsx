import { motion } from 'motion/react'
import type { Fact } from '../../shared/contracts/document.ts'
import type { View } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { FOCUS, FRAME, PAPER } from '../layout/constants.ts'
import { evidenceFor, pointOn, type Pose } from '../layout/poses.ts'
import { sameValue } from '../../shared/utils/facts.ts'
import type { Box } from '../lib/boxes.ts'
import { formatDate } from '../lib/dates.ts'
import type { Size } from '../lib/types.ts'
import { FADE } from '../theme/motion.ts'

type Props = { box: Box; fact: Fact | undefined; pose: Pose; screen: Size; onView: (view: View) => void }

const HEADINGS: Partial<Record<Box['state'], string>> = { uncertain: UI.note.unsure, missing: UI.note.missing, manual: UI.note.manual }
const RISE = 11

/** A note in the margin, level with the box, that says where the answer comes from. */
export const MarginNote = ({ box, fact, pose, screen, onView }: Props) => {
  const { field, state, value } = box
  const all = evidenceFor(fact?.candidates ?? [])
  const evidence = state === 'uncertain' ? all : all.filter((item) => sameValue(item.value, value))
  const left = pose.x + PAPER.width * pose.scale
  const top = Math.min(pointOn(pose, field.rect).y, screen.height - FRAME.bottom - 180)
  const heading = HEADINGS[state] ?? (evidence.length > 0 ? null : UI.note.decided)
  if (state === 'empty') return null
  return (
    <motion.aside
      key={field.id} className="absolute z-10 text-body" style={{ left, top: top - RISE, width: FOCUS.note + FOCUS.noteGap }}
      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ ...FADE, delay: 0.3 }}
    >
      <span aria-hidden="true" className={`absolute h-px ${state === 'uncertain' || state === 'missing' ? 'bg-unsure' : 'bg-active'}`} style={{ top: RISE, width: FOCUS.noteGap - 10 }} />
      <div style={{ paddingLeft: FOCUS.noteGap }}>
        <p className="text-note text-quiet">{field.label}</p>
        {heading && <p className={`mt-0.5 font-medium ${state === 'uncertain' || state === 'missing' ? 'text-unsure' : ''}`}>{heading}</p>}
        <ul className="mt-1 space-y-3">
          {evidence.map((item, index) => (
            <li key={item.value}>
              <p className="font-medium">{item.value}</p>
              <p className="text-note text-quiet">{UI.note.from} {item.documentName}{item.documentDate && `, ${formatDate(item.documentDate)}`}</p>
              {evidence.length > 1 && index === 0 && <p className="text-note text-active">{UI.newest}</p>}
            </li>
          ))}
        </ul>
        {evidence.length > 0 && (
          <button type="button" className="mt-3 text-note font-medium text-active underline decoration-1 underline-offset-4" onClick={() => onView({ mode: 'compare', factId: field.factId })}>
            {UI.note.compare}
          </button>
        )}
      </div>
    </motion.aside>
  )
}
