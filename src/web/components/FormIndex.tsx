import { motion } from 'motion/react'
import type { Library, SessionState, View } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { INDEX } from '../layout/constants.ts'
import { indexRows } from '../layout/poses.ts'
import type { Box } from '../lib/boxes.ts'
import type { Size } from '../lib/types.ts'
import { FADE, MOVE } from '../theme/motion.ts'
import { FormProgress } from './FormProgress.tsx'

type Props = {
  library: Library
  names: ReadonlyMap<string, string>
  state: SessionState
  boxes: readonly Box[]
  openId: string
  screen: Size
  onView: (view: View) => void
}

/** Every form by name, always in the same order. The open one has left its place in the list, and the gap says so. */
export const FormIndex = ({ library, names, state, boxes, openId, screen, onView }: Props) => {
  const { x, width, height, thumb, y } = indexRows(library.forms.length, screen)
  return (
    <motion.nav aria-label={UI.allForms} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={FADE}>
      {library.forms.map(({ id, path }, index) => {
        const open = id === openId
        return (
          <button
            key={path} type="button" aria-current={open ? 'page' : undefined} onClick={() => onView({ mode: 'focus', formId: id, fieldId: null })}
            className={`absolute flex items-center rounded-xl text-left transition-colors ${open ? '' : 'hover:bg-active-wash'}`}
            style={{ left: x, top: y(index), width, height, paddingInline: INDEX.inset, gap: INDEX.inset }}
          >
            {open && <motion.span layoutId="open-form" transition={MOVE} aria-hidden="true" className="absolute inset-0 rounded-xl bg-sheet shadow-sheet" />}
            <span aria-hidden="true" className={`relative shrink-0 rounded-[2px] ${open ? 'border border-dashed border-active bg-active-wash' : ''}`} style={thumb} />
            <span className="relative min-w-0">
              <span className={`line-clamp-2 text-body leading-tight font-medium ${open ? 'text-active' : 'text-ink'}`}>{names.get(path)}</span>
              <FormProgress boxes={boxes.filter((box) => box.field.formId === id)} final={state.workspace.status[id] === 'final'} className="mt-0.5" />
            </span>
          </button>
        )
      })}
    </motion.nav>
  )
}
