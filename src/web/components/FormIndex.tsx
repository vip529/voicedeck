import { motion } from 'motion/react'
import type { Library, SessionState, View } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { INDEX, PAPER } from '../layout/constants.ts'
import { indexRows } from '../layout/poses.ts'
import type { Box } from '../lib/boxes.ts'
import type { Size } from '../lib/types.ts'
import { FADE, MOVE } from '../theme/motion.ts'
import { useClient } from '../state/client.ts'
import { paperOf, type Papers } from '../state/use-papers.ts'
import { FieldBox } from './FieldBox.tsx'
import { FormProgress } from './FormProgress.tsx'
import { PdfPage } from './PdfPage.tsx'

type Props = {
  library: Library
  papers: Papers
  state: SessionState
  boxes: readonly Box[]
  openId: string
  screen: Size
  onView: (view: View) => void
}

/** The open page is on the desk, so the list shows a still picture of it. */
const Miniature = ({ url, boxes, scale }: { url: string; boxes: readonly Box[]; scale: number }) => (
  <div className="absolute top-0 left-0 origin-top-left bg-sheet shadow-sheet" style={{ width: PAPER.width, height: PAPER.height, scale }}>
    <PdfPage url={url} scale={scale} />
    {boxes.map((box, order) => <FieldBox key={box.field.id} box={box} order={order} focused={false} onSelect={null} />)}
  </div>
)

/** Every form by name, always in the same order. The open one has left its place in the list, so a small copy stands in for it. */
export const FormIndex = ({ library, papers, state, boxes, openId, screen, onView }: Props) => {
  const { fileUrl } = useClient()
  const { x, width, height, thumb, y } = indexRows(library.forms.length, screen)
  return (
    <motion.nav aria-label={UI.allForms} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={FADE}>
      {library.forms.map((form, index) => {
        const { id, path } = form
        const { name } = paperOf(papers, form)
        const open = id === openId
        const own = boxes.filter((box) => box.field.formId === id)
        return (
          <div
            key={path} className={`absolute flex items-center rounded-xl transition-colors ${open ? '' : 'hover:bg-active-wash'}`}
            style={{ left: x, top: y(index), width, height, paddingInline: INDEX.inset, gap: INDEX.inset }}
          >
            {open && <motion.span layoutId="open-form" transition={MOVE} aria-hidden="true" className="absolute inset-0 rounded-xl bg-sheet shadow-sheet" />}
            <div aria-hidden="true" className="relative shrink-0 overflow-hidden rounded-[2px] ring-1 ring-line" style={thumb}>{open && <Miniature url={fileUrl('forms', form)} boxes={own} scale={thumb.width / PAPER.width} />}</div>
            <div className="relative min-w-0">
              <span className={`line-clamp-2 text-body leading-tight font-medium ${open ? 'text-active' : 'text-ink'}`}>{name}</span>
              <FormProgress boxes={own} final={state.workspace.status[id] === 'final'} className="mt-0.5" />
            </div>
            <button
              type="button" aria-label={name} aria-current={open ? 'page' : undefined} className="absolute inset-0 rounded-xl"
              onClick={() => onView({ mode: 'focus', formId: id, fieldId: null })}
            />
          </div>
        )
      })}
    </motion.nav>
  )
}
