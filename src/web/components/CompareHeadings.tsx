import { motion } from 'motion/react'
import type { Fact } from '../../shared/contracts/document.ts'
import { UI } from '../copy/en.ts'
import { COMPARE, FRAME } from '../layout/constants.ts'
import { compareColumns, evidenceFor } from '../layout/poses.ts'
import { formatDate } from '../lib/dates.ts'
import type { Size } from '../lib/types.ts'
import { FADE } from '../theme/motion.ts'

type Props = { fact: Fact; screen: Size }

export const CompareHeadings = ({ fact, screen }: Props) => {
  const evidence = evidenceFor(fact.candidates)
  const { width, x } = compareColumns(evidence.length, screen)
  return (
    <motion.div
      className="absolute inset-x-0 z-10 bg-desk" style={{ top: FRAME.top, height: COMPARE.heading - 12 }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={FADE}
    >
      {evidence.map((item, index) => (
        <div key={item.value} className="absolute bottom-4" style={{ left: x(index), width }}>
          <p className={`text-speech font-semibold ${index === 0 ? 'text-active' : 'text-unsure'}`}>{item.value}</p>
          <p className="mt-1 flex gap-4 text-body text-quiet">
            <span>{item.documentName}{item.documentDate && `, ${formatDate(item.documentDate)}`}</span>
            {index === 0 && evidence.length > 1 && <span className="font-medium text-active">{UI.newest}</span>}
          </p>
        </div>
      ))}
    </motion.div>
  )
}
