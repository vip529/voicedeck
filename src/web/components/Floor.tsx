import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import type { Library, SessionState } from '../../shared/contracts/session.ts'
import { PRIVACY_CHECKS } from '../../shared/contracts/share.ts'
import { UI } from '../copy/en.ts'
import { PACKAGE } from '../layout/constants.ts'
import type { Box } from '../lib/boxes.ts'
import { FADE } from '../theme/motion.ts'

const LIST = new Intl.ListFormat('en')
const DROP = { panel: 40, reading: PACKAGE.tray + 6 } as const

type Props = { state: SessionState; boxes: readonly Box[]; library: Library; top: number }

const reasonsOf = (boxes: readonly Box[]): string => {
  const reasons = boxes.flatMap(({ mark, field }) => (mark.kind === 'staying' ? [mark.reason === 'purpose' ? UI.purposes[field.purpose] : UI.kept[mark.reason]] : []))
  return LIST.format(new Set(reasons))
}

const Change = ({ value, changing, staying, reasons }: { value: string; changing: number; staying: number; reasons: string }) => (
  <>
    <p className="text-speech font-semibold text-active">{value}</p>
    <p className="mt-1 flex gap-5 text-body">
      <span>{UI.changing(changing)}</span>
      {staying > 0 && <span className="text-quiet">{UI.staying(staying, reasons)}</span>}
    </p>
  </>
)

const Report = ({ report }: { report: NonNullable<SessionState['report']> }) => (
  <>
    <p className="text-lead font-semibold">{UI.shareTitle(report.recipient)}</p>
    <ul className="mt-2 flex flex-wrap justify-center gap-x-6 gap-y-1 text-body">
      {PRIVACY_CHECKS.map((check) => {
        const passed = report.checks[check]
        const Icon = passed ? Check : X
        return <li key={check} className={`flex items-center gap-1.5 ${passed ? 'text-sure' : 'text-unsure'}`}><Icon aria-hidden="true" className="size-4" />{UI.checks[check]}</li>
      })}
    </ul>
  </>
)

/** The strip under the forms. It shows what is being read, what is about to change, or what was checked. */
export const Floor = ({ state: { preview, report, activity, read }, boxes, library, top }: Props) => {
  const reading = activity.analyst === 'reading'
  const shown = preview?.id ?? report?.recipient ?? (reading ? activity.analyst : null)
  return (
    <AnimatePresence mode="wait">
      {shown && (
        <motion.div
          key={shown} className="pointer-events-none absolute inset-x-0 flex flex-col items-center px-6 text-center"
          style={{ top: top + (preview || report ? DROP.panel : DROP.reading) }}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={FADE}
        >
          {preview && <Change value={preview.value ?? ''} changing={preview.changes.length} staying={preview.kept.length} reasons={reasonsOf(boxes)} />}
          {!preview && report && <Report report={report} />}
          {!preview && !report && <p className="text-body text-quiet">{UI.reading(read.sources.length, library.documents.length, read.forms.length, library.forms.length)}</p>}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
