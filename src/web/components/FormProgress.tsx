import { Check } from 'lucide-react'
import { UI } from '../copy/en.ts'
import { type Box, countBoxes } from '../lib/boxes.ts'

type Props = { boxes: readonly Box[]; final: boolean; brief?: boolean; className?: string }

/** How far along one form is. Nothing is shown until the form has been read. */
export const FormProgress = ({ boxes, final, brief = false, className = '' }: Props) => {
  const unsure = countBoxes(boxes, 'uncertain') + countBoxes(boxes, 'missing')
  return boxes.length > 0 && (
    <span className={`flex items-center gap-1 text-note whitespace-nowrap ${unsure > 0 ? 'text-unsure' : 'text-quiet'} ${className}`}>
      {final && <Check aria-label={UI.formStatus.final} className="size-3.5 text-sure" />}
      {(brief ? UI.filledBrief : UI.filled)(countBoxes(boxes, 'filled'), boxes.length)}
    </span>
  )
}
