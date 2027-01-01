import { ArrowRight, LoaderCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import type { PackageId } from '../../shared/constants/packages.ts'
import { FILE_KINDS } from '../../shared/constants/uploads.ts'
import type { PackageSummary } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { START } from '../layout/constants.ts'
import { createClient } from '../lib/api.ts'
import { type SampleId, SCHOOL } from '../lib/samples.ts'
import { usePackages } from '../state/use-packages.ts'
import { FADE } from '../theme/motion.ts'
import { DropZone } from './DropZone.tsx'
import { Samples } from './Samples.tsx'
import { StartOver } from './StartOver.tsx'

type Props = { onOpen: (id: PackageId) => void }
type PartProps = { summary: PackageSummary; onOpen: () => void | Promise<void>; onChange: () => Promise<void> }

const OWN = createClient('own')

const OwnPapers = ({ summary, onChange }: Omit<PartProps, 'onOpen'>) => (
  <>
    <p className="mt-5 flex items-center gap-4 text-body text-quiet before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{UI.home.orOwn}</p>
    <div className="mt-4 grid gap-5 lg:grid-cols-2 lg:gap-7">
      {FILE_KINDS.map((kind) => <DropZone key={kind} client={OWN} kind={kind} files={summary.library[kind]} onChange={onChange} />)}
    </div>
  </>
)

/** Stays in view once it can be pressed, however many papers there are. */
const Begin = ({ summary, note, onOpen, onChange }: PartProps & { note: string | undefined }) => {
  const ready = summary.library.forms.length > 0
  const fresh = summary.readySet ? UI.samples.fresh : UI.startOver.offer
  const [opening, setOpening] = useState(false)
  const open = async (): Promise<void> => {
    setOpening(true)
    try {
      await onOpen()
    } catch (error) {
      console.error('The papers could not be opened:', error)
    } finally {
      setOpening(false)
    }
  }
  return (
    <div className={`-mx-2 mt-2 flex flex-wrap items-center gap-x-7 gap-y-3 bg-desk px-2 py-3 ${ready ? 'sticky bottom-0' : ''}`}>
      <button
        type="button" disabled={!ready || opening} aria-busy={opening} onClick={() => void open()}
        className="flex h-13 items-center gap-3 rounded-full bg-active px-7 text-lead font-medium whitespace-nowrap text-on-active shadow-lift transition-opacity disabled:opacity-35 disabled:shadow-none"
      >
        {summary.started ? UI.home.carryOn : UI.home.open}{opening ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : <ArrowRight aria-hidden="true" className="size-5" />}
      </button>
      {!ready && <p className="text-body text-quiet">{UI.home.needsForm}</p>}
      {ready && summary.started && <StartOver offer={fresh} onConfirm={async () => { await OWN.restart(); await onChange() }} />}
      {note && <p className="ml-auto max-w-md text-note text-pretty text-quiet max-lg:hidden">{note}</p>}
    </div>
  )
}

/** Where every visit begins: a sample, or your own papers. All of it fits on a laptop without scrolling. */
export const StartScreen = ({ onOpen }: Props) => {
  const { desk, refresh } = usePackages()
  const own = desk?.packages.get('own')
  const school = desk?.packages.get('school')
  const openFresh = async ({ id, started }: PackageSummary): Promise<void> => {
    if (started) await createClient(id).restart()
    onOpen(id)
  }
  const started = [school, own].flatMap((summary): SampleId[] => {
    if (!summary?.started) return []
    if (summary.id === SCHOOL) return [SCHOOL]
    return summary.readySet ? [summary.readySet] : []
  })
  const packageOf = (sample: SampleId): PackageSummary => {
    const summary = sample === SCHOOL ? school : own
    if (!summary) throw new Error(`${sample} is not on a desk.`)
    return summary
  }
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto px-6 pt-5 pb-1 md:px-14" style={{ maxWidth: START.maxWidth }}>
        <p className="text-lead font-semibold tracking-[-0.01em]">{UI.name}</p>
        <h1 className="mt-4 text-[2.125rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance lg:text-[2.5rem]">{UI.home.title}</h1>
        <p className="mt-2 text-lead text-pretty text-quiet">{UI.home.about}</p>
        {desk && own && school && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={FADE}>
            <div className="mt-5">
              <Samples
                onDesk={own.readySet}
                started={started}
                hasOwnPapers={own.readySet === null && FILE_KINDS.some((kind) => own.library[kind].length > 0)}
                onContinue={(sample) => onOpen(packageOf(sample).id)}
                onFresh={(sample) => openFresh(packageOf(sample))}
                onUse={async (example) => { await OWN.useExample(example); await refresh() }}
              />
            </div>
            <OwnPapers summary={own} onChange={refresh} />
            {desk.isVisitor && <p className="mt-4 text-note text-pretty text-quiet lg:hidden">{UI.visitor}</p>}
            <Begin summary={own} note={desk.isVisitor ? UI.visitor : undefined} onOpen={() => onOpen(own.id)} onChange={refresh} />
          </motion.div>
        )}
      </div>
    </main>
  )
}
