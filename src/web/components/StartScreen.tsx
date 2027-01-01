import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import type { PackageId } from '../../shared/constants/packages.ts'
import { FILE_KINDS } from '../../shared/constants/uploads.ts'
import type { PackageSummary } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { START } from '../layout/constants.ts'
import { type Client, createClient } from '../lib/api.ts'
import { usePackages } from '../state/use-packages.ts'
import { FADE } from '../theme/motion.ts'
import { DropZone } from './DropZone.tsx'
import { PaperThumb } from './PaperThumb.tsx'
import { ReadySets } from './ReadySets.tsx'
import { StartOver } from './StartOver.tsx'

type Props = { onOpen: (id: PackageId) => void }
type PartProps = { summary: PackageSummary; client: Client; onOpen: () => void; onChange: () => Promise<void> }
type MadeUpProps = Pick<PartProps, 'onOpen' | 'onChange'> & { own: PackageSummary; sample: PackageSummary; onUsed: () => void }
type OwnProps = PartProps & { isVisitor: boolean; next: RefObject<HTMLDivElement | null> }

const OWN = createClient('own')
const SAMPLE = createClient('school')

const isReady = ({ library }: PackageSummary): boolean => library.forms.length > 0
const isEmpty = ({ library }: PackageSummary): boolean => FILE_KINDS.every((kind) => library[kind].length === 0)

const Restart = ({ summary, client, onChange }: Omit<PartProps, 'onOpen'>) =>
  summary.started && <StartOver onConfirm={async () => { await client.restart(); await onChange() }} />

const PRIMARY = 'bg-active text-on-active shadow-lift'
const SECONDARY = 'bg-sheet text-neutral-900 shadow-sheet hover:shadow-lift'

/** Papers of invented people, so that anyone can see what VoiceDeck does before finding their own. */
const MadeUpPapers = ({ own, sample, onOpen, onChange, onUsed }: MadeUpProps) => {
  const { forms, documents } = sample.library
  return (
    <section aria-label={UI.sample.title} className="mt-8 rounded-3xl bg-active-wash p-7 sm:px-8 sm:py-6">
      <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:gap-10">
        <div aria-hidden="true" className="flex pl-1">
          {forms.map((form, index) => (
            <div key={form.path} style={{ marginLeft: index === 0 ? 0 : -START.fan.overlap, rotate: `${(index - (forms.length - 1) / 2) * START.fan.turn}deg` }}>
              <PaperThumb url={SAMPLE.fileUrl('forms', form)} width={START.fan.width} className="rounded-[2px]" />
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lead font-semibold">{UI.sample.title}</h2>
          <p className="mt-1 text-body text-balance text-quiet">{UI.sample.about(forms.length, documents.length)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
          <Restart summary={sample} client={SAMPLE} onChange={onChange} />
          <button
            type="button" onClick={onOpen}
            className={`flex h-12 items-center gap-2.5 rounded-full px-6 text-body font-medium whitespace-nowrap transition-shadow ${isReady(own) ? SECONDARY : PRIMARY}`}
          >
            {UI.sample.open}<ArrowRight aria-hidden="true" className="size-4.5" />
          </button>
        </div>
      </div>
      <div className="mt-6 border-t border-faint/30 pt-5">
        <ReadySets empty={isEmpty(own)} onUse={async (example) => { await OWN.useExample(example); await onChange(); onUsed() }} />
      </div>
    </section>
  )
}

const OwnPapers = ({ summary, client, onOpen, onChange, isVisitor, next }: OwnProps) => {
  const ready = isReady(summary)
  return (
    <section aria-label={UI.home.own} className="mt-9">
      <h2 className="text-lead font-semibold">{UI.home.own}</h2>
      {isVisitor && <p className="mt-1 text-body text-pretty text-quiet">{UI.visitor}</p>}
      <div className="mt-5 grid gap-6 lg:grid-cols-2 lg:gap-8">
        {FILE_KINDS.map((kind) => <DropZone key={kind} client={client} kind={kind} files={summary.library[kind]} onChange={onChange} />)}
      </div>
      <div ref={next} className="mt-7 flex min-h-14 scroll-mb-10 flex-wrap items-center gap-x-7 gap-y-4">
        <button
          type="button" disabled={!ready} onClick={onOpen}
          className={`flex h-14 items-center gap-3 rounded-full px-7 text-lead font-medium whitespace-nowrap transition-opacity disabled:opacity-35 disabled:shadow-none ${PRIMARY}`}
        >
          {UI.home.open}<ArrowRight aria-hidden="true" className="size-5" />
        </button>
        {ready ? <Restart summary={summary} client={client} onChange={onChange} /> : <p className="text-body text-quiet">{UI.home.needsForm}</p>}
      </div>
    </section>
  )
}

/** Where every visit begins: the papers that come with VoiceDeck, or your own. */
export const StartScreen = ({ onOpen }: Props) => {
  const { desk, refresh } = usePackages()
  const next = useRef<HTMLDivElement>(null)
  const [setsUsed, setSetsUsed] = useState(0)
  /** The papers land lower on the page, so the next button is brought into view once they are there. */
  useEffect(() => { if (setsUsed > 0) next.current?.scrollIntoView({ block: 'end' }) }, [setsUsed])
  const own = desk?.packages.get('own')
  const sample = desk?.packages.get('school')
  return (
    <main className="h-full overflow-y-auto motion-safe:scroll-smooth">
      <div className="mx-auto px-6 pt-8 pb-14 md:px-14" style={{ maxWidth: START.maxWidth }}>
        <p className="text-lead font-semibold tracking-[-0.01em]">{UI.name}</p>
        <h1 className="mt-8 text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance lg:text-[2.75rem]">{UI.home.title}</h1>
        <p className="mt-3 text-lead text-pretty text-quiet">{UI.home.about}</p>
        {desk && own && sample && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={FADE}>
            <MadeUpPapers own={own} sample={sample} onOpen={() => onOpen(sample.id)} onChange={refresh} onUsed={() => setSetsUsed((count) => count + 1)} />
            <OwnPapers summary={own} client={OWN} isVisitor={desk.isVisitor} next={next} onOpen={() => onOpen(own.id)} onChange={refresh} />
          </motion.div>
        )}
      </div>
    </main>
  )
}
