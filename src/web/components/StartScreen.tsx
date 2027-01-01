import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import type { PackageId } from '../../shared/constants/packages.ts'
import { FILE_KINDS } from '../../shared/constants/uploads.ts'
import type { PackageSummary } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { START } from '../layout/constants.ts'
import { createClient } from '../lib/api.ts'
import { usePackages } from '../state/use-packages.ts'
import { FADE } from '../theme/motion.ts'
import { DropZone } from './DropZone.tsx'
import { Samples } from './Samples.tsx'
import { StartOver } from './StartOver.tsx'

type Props = { onOpen: (id: PackageId) => void }
type PartProps = { summary: PackageSummary; onOpen: () => void; onChange: () => Promise<void> }

const OWN = createClient('own')
const SCHOOL = createClient('school')

const OwnPapers = ({ summary, onChange }: Omit<PartProps, 'onOpen'>) => (
  <div className="mt-6 grid gap-5 lg:grid-cols-2 lg:gap-7">
    {FILE_KINDS.map((kind) => <DropZone key={kind} client={OWN} kind={kind} files={summary.library[kind]} onChange={onChange} />)}
  </div>
)

/** Stays in view once it can be pressed, however many papers there are. */
const Begin = ({ summary, onOpen, onChange }: PartProps) => {
  const ready = summary.library.forms.length > 0
  return (
    <div className={`-mx-2 mt-2 flex flex-wrap items-center gap-x-7 gap-y-3 bg-desk px-2 py-4 ${ready ? 'sticky bottom-0' : ''}`}>
      <button
        type="button" disabled={!ready} onClick={onOpen}
        className="flex h-13 items-center gap-3 rounded-full bg-active px-7 text-lead font-medium whitespace-nowrap text-on-active shadow-lift transition-opacity disabled:opacity-35 disabled:shadow-none"
      >
        {UI.home.open}<ArrowRight aria-hidden="true" className="size-5" />
      </button>
      {!ready && <p className="text-body text-quiet">{UI.home.needsForm}</p>}
      {ready && summary.started && <StartOver offer={UI.startOver.offer} onConfirm={async () => { await OWN.restart(); await onChange() }} />}
    </div>
  )
}

/** Where every visit begins: a sample, or your own papers. All of it fits on a laptop without scrolling. */
export const StartScreen = ({ onOpen }: Props) => {
  const { desk, refresh } = usePackages()
  const own = desk?.packages.get('own')
  const school = desk?.packages.get('school')
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto px-6 pt-7 pb-3 md:px-14" style={{ maxWidth: START.maxWidth }}>
        <p className="text-lead font-semibold tracking-[-0.01em]">{UI.name}</p>
        <h1 className="mt-6 text-[2.125rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance lg:text-[2.5rem]">{UI.home.title}</h1>
        <p className="mt-2 text-lead text-pretty text-quiet">{UI.home.about}</p>
        {desk && own && school && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={FADE}>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
              <Samples
                deskIsEmpty={FILE_KINDS.every((kind) => own.library[kind].length === 0)}
                onOpenSchool={() => onOpen(school.id)}
                onUse={async (example) => { await OWN.useExample(example); await refresh() }}
              />
              {school.started && <StartOver offer={UI.samples.restartSchool} onConfirm={async () => { await SCHOOL.restart(); await refresh() }} />}
            </div>
            <OwnPapers summary={own} onChange={refresh} />
            {desk.isVisitor && <p className="mt-4 text-body text-pretty text-quiet">{UI.visitor}</p>}
            <Begin summary={own} onOpen={() => onOpen(own.id)} onChange={refresh} />
          </motion.div>
        )}
      </div>
    </main>
  )
}
