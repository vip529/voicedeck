import { LoaderCircle, Plus, X } from 'lucide-react'
import { type DragEvent, useState } from 'react'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import type { FileKind } from '../../shared/constants/uploads.ts'
import type { LibraryFile } from '../../shared/contracts/session.ts'
import { UI } from '../copy/en.ts'
import { START } from '../layout/constants.ts'
import type { Client } from '../lib/api.ts'
import { useUploads } from '../state/use-uploads.ts'
import { PaperThumb } from './PaperThumb.tsx'

type Props = { client: Client; kind: FileKind; files: readonly LibraryFile[]; onChange: () => Promise<void> }

const { width, height } = START.paper

const carriesFiles = ({ dataTransfer }: DragEvent): boolean => dataTransfer.types.includes('Files')

/** A place on the desk for one kind of paper. Files can be dropped on it or picked. */
export const DropZone = ({ client, kind, files, onChange }: Props) => {
  const { add, waiting, problems } = useUploads(client, kind, onChange)
  const [over, setOver] = useState(false)
  const { title, hint } = UI.zones[kind]
  const Sign = waiting > 0 ? LoaderCircle : Plus

  const remove = async (file: LibraryFile): Promise<void> => {
    await client.remove(kind, file)
    await onChange()
  }

  return (
    <section
      aria-label={title}
      className={`flex flex-col rounded-3xl border border-dashed px-6 py-5 transition-colors duration-300 sm:px-7 ${over ? 'border-active bg-active-wash' : 'border-faint/70'}`}
      onDragOver={(event) => {
        if (!carriesFiles(event)) return
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={({ currentTarget, relatedTarget }) => { if (!(relatedTarget instanceof Node && currentTarget.contains(relatedTarget))) setOver(false) }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        void add([...event.dataTransfer.files])
      }}
    >
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-lead font-semibold">{title}</h2>
        <p className="text-body text-quiet">{hint}</p>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-6">
        {files.map((file) => (
          <li key={file.path} className="group relative" style={{ width }}>
            <PaperThumb url={client.fileUrl(kind, file)} width={width} className="rounded-[3px]" />
            <p title={file.name} className="mt-2.5 line-clamp-2 text-note leading-snug break-words">{file.id}</p>
            <button
              type="button" aria-label={UI.remove(file.id)} title={UI.remove(file.id)} onClick={() => void remove(file)}
              className="absolute -top-2.5 -right-2.5 grid size-6.5 place-items-center rounded-full bg-sheet text-neutral-500 opacity-0 shadow-sheet transition-opacity group-hover:opacity-100 hover:text-neutral-900 focus-visible:opacity-100 pointer-coarse:opacity-100"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </li>
        ))}
        <li style={{ width }}>
          <label
            className="grid cursor-pointer place-items-center rounded-[3px] border border-line bg-sheet/40 text-active transition-colors focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-active hover:border-active hover:bg-active-wash"
            style={{ width, height }}
          >
            <Sign aria-hidden="true" className={`size-6 ${waiting > 0 ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            <span className="sr-only">{UI.add(title)}</span>
            <input
              type="file" multiple accept={MEDIA_TYPES.pdf} disabled={waiting > 0} className="sr-only"
              onChange={({ target }) => {
                void add([...target.files ?? []])
                target.value = ''
              }}
            />
          </label>
          <p aria-hidden="true" className="mt-2.5 text-note text-quiet">{waiting > 0 ? UI.adding : UI.addShort}</p>
        </li>
      </ul>
      <ul aria-live="polite" className="mt-auto space-y-1.5 text-note empty:hidden">
        {problems.map(({ name, reason }) => <li key={name} className="pt-5 text-unsure"><span className="font-medium">{name}</span>: {reason}</li>)}
      </ul>
    </section>
  )
}
