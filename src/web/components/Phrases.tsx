import { MessageCircleQuestionMark } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import type { PackageId } from '../../shared/constants/packages.ts'
import { type PhraseGroup, UI } from '../copy/en.ts'
import { FADE } from '../theme/motion.ts'

type Props = {
  packageId: PackageId
  /** Blank forms can only be filled, so the other lines wait. */
  fresh: boolean
  onTell: (sentence: string) => void
}

const LIST_ID = 'what-can-i-say'
const ALWAYS: PhraseGroup['id'] = 'fill'

/** A short list of things to say. Pressing a line says it. */
export const Phrases = ({ packageId, fresh, onTell }: Props) => {
  const [open, setOpen] = useState(false)
  const close = (): void => setOpen(false)
  return (
    <span
      className="max-sm:flex-1 sm:relative"
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return
        event.stopPropagation()
        close()
      }}
    >
      <button
        type="button" aria-expanded={open} aria-controls={LIST_ID} onClick={() => setOpen((now) => !now)}
        className={`flex h-9 shrink-0 items-center justify-center max-sm:h-10 max-sm:w-full gap-2 rounded-full px-3.5 text-body font-medium whitespace-nowrap transition-colors hover:bg-active-wash ${open ? 'bg-active-wash text-active' : 'text-active'}`}
      >
        <MessageCircleQuestionMark aria-hidden="true" className="size-4.5" strokeWidth={1.75} />{UI.phraseList.title}
      </button>
      {open && <span aria-hidden="true" className="fixed inset-0 z-10" onClick={close} />}
      <AnimatePresence>
        {open && (
          <motion.div
            id={LIST_ID} role="group" aria-label={UI.phraseList.title}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={FADE}
            className="absolute right-0 bottom-full z-20 mb-4 w-[30rem] rounded-3xl bg-sheet p-3 text-neutral-900 shadow-lift max-sm:inset-x-0 max-sm:w-auto"
          >
            {UI.phraseList.groups[packageId].map(({ id, label, lines }) => (
              <div key={id} className="grid grid-cols-[4.5rem_1fr] border-line/60 py-1.5 not-first:border-t">
                <p className="px-3 py-1.5 text-note leading-[1.375rem] text-neutral-500">{label}</p>
                <ul>
                  {lines.map((line) => (
                    <li key={line}>
                      <button
                        type="button" disabled={fresh && id !== ALWAYS} onClick={() => { close(); onTell(line) }}
                        className="w-full rounded-xl px-3 py-1.5 text-left text-body leading-snug transition-colors enabled:hover:bg-active-wash enabled:hover:text-active disabled:text-neutral-400"
                      >
                        {line}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  )
}
