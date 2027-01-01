import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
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

const OWN = createClient('own')
const SAMPLE = createClient('school')

const Restart = ({ summary, client, onChange }: Omit<PartProps, 'onOpen'>) =>
  summary.started && <StartOver onConfirm={async () => { await client.restart(); await onChange() }} />

const OwnPapers = ({ summary, client, onOpen, onChange }: PartProps) => {
  const ready = summary.library.forms.length > 0
  const empty = !ready && summary.library.documents.length === 0
  return (
    <>
      <div className="mt-9 grid gap-6 lg:mt-10 lg:grid-cols-2 lg:gap-8">
        {FILE_KINDS.map((kind) => <DropZone key={kind} client={client} kind={kind} files={summary.library[kind]} onChange={onChange} />)}
      </div>
      <div className={`mt-7 flex gap-6 ${empty ? 'flex-col-reverse' : 'flex-col'}`}>
        <div className="flex min-h-14 flex-wrap items-center gap-x-7 gap-y-4">
          <button
            type="button" disabled={!ready} onClick={onOpen}
            className="flex h-14 items-center gap-3 rounded-full bg-active px-7 text-lead font-medium whitespace-nowrap text-on-active shadow-lift transition-opacity disabled:opacity-35 disabled:shadow-none"
          >
            {UI.home.open}<ArrowRight aria-hidden="true" className="size-5" />
          </button>
          {ready ? <Restart summary={summary} client={client} onChange={onChange} /> : <p className="text-body text-quiet">{UI.home.needsForm}</p>}
        </div>
        <ReadySets empty={empty} onUse={async (example) => { await client.useExample(example); await onChange() }} />
      </div>
    </>
  )
}

const Sample = ({ summary, client, onOpen, onChange }: PartProps) => {
  const { forms, documents } = summary.library
  return (
    <section aria-label={UI.sample.title} className="mt-12 flex flex-col gap-8 border-t border-line pt-10 sm:flex-row sm:items-center sm:gap-10 lg:mt-9 lg:pt-8">
      <div aria-hidden="true" className="flex pl-1">
        {forms.map((form, index) => (
          <div key={form.path} style={{ marginLeft: index === 0 ? 0 : -START.fan.overlap, rotate: `${(index - (forms.length - 1) / 2) * START.fan.turn}deg` }}>
            <PaperThumb url={client.fileUrl('forms', form)} width={START.fan.width} className="rounded-[2px]" />
          </div>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-lead font-semibold">{UI.sample.title}</h2>
        <p className="mt-1 text-body text-balance text-quiet">{UI.sample.about(forms.length, documents.length)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
        <Restart summary={summary} client={client} onChange={onChange} />
        <button type="button" onClick={onOpen} className="flex h-12 items-center rounded-full bg-sheet px-6 text-body font-medium whitespace-nowrap text-neutral-900 shadow-sheet transition-shadow hover:shadow-lift">
          {UI.sample.open}
        </button>
      </div>
    </section>
  )
}

/** Where every visit begins: your own papers, or the ones that come with VoiceDeck. */
export const StartScreen = ({ onOpen }: Props) => {
  const { desk, refresh } = usePackages()
  const own = desk?.packages.get('own')
  const sample = desk?.packages.get('school')
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto px-6 pt-8 pb-14 md:px-14" style={{ maxWidth: START.maxWidth }}>
        <p className="text-lead font-semibold tracking-[-0.01em]">{UI.name}</p>
        <h1 className="mt-10 text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance lg:text-[2.75rem]">{UI.home.title}</h1>
        <p className="mt-3 text-lead text-pretty text-quiet">{UI.home.about}</p>
        {desk?.isVisitor && <p className="mt-3 text-body text-pretty text-quiet">{UI.visitor}</p>}
        {own && sample && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={FADE}>
            <OwnPapers summary={own} client={OWN} onOpen={() => onOpen(own.id)} onChange={refresh} />
            <Sample summary={sample} client={SAMPLE} onOpen={() => onOpen(sample.id)} onChange={refresh} />
          </motion.div>
        )}
      </div>
    </main>
  )
}
