import { useEffect, useMemo, useState } from 'react'
import { FILE_KINDS, type FileKind } from '../../shared/constants/uploads.ts'
import type { Graph } from '../../shared/contracts/document.ts'
import type { Library, LibraryFile } from '../../shared/contracts/session.ts'
import { PAPER } from '../layout/constants.ts'
import { loadPages, loadTitle } from '../lib/pdf.ts'
import { scrollHeight } from '../lib/unroll.ts'
import { useClient } from './client.ts'

/** What to call a file, and how long it is when all its pages lie under each other. */
export type Paper = { name: string; height: number }
export type Papers = ReadonlyMap<string, Paper>

export const paperOf = (papers: Papers, { path, id }: LibraryFile): Paper => papers.get(path) ?? { name: id, height: PAPER.height }

const readable = (id: string): string => id.replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase())

const measure = async (url: string): Promise<Paper> => {
  const [name, pages] = await Promise.all([loadTitle(url), loadPages(url)])
  return { name, height: scrollHeight(pages.map((page) => page.getViewport({ scale: 1 }))) }
}

const filesOf = (library: Library): { kind: FileKind; file: LibraryFile }[] =>
  FILE_KINDS.flatMap((kind) => library[kind].map((file) => ({ kind, file })))

/** Known by path. The PDF's own title is there even before anything has been read. */
export const usePapers = (library: Library | null, graph: Graph | null): Papers => {
  const { fileUrl } = useClient()
  const [measured, setMeasured] = useState<Papers>(new Map())

  useEffect(() => {
    if (!library) return
    let cancelled = false
    const load = async (): Promise<void> => {
      const loaded = await Promise.all(filesOf(library).map(async ({ kind, file }) =>
        [file.path, await measure(fileUrl(kind, file)).catch(() => ({ name: '', height: PAPER.height }))] as const))
      if (!cancelled) setMeasured(new Map(loaded))
    }
    void load()
    return () => { cancelled = true }
  }, [fileUrl, library])

  return useMemo(() => {
    const read = new Map([...(graph?.forms ?? []), ...(graph?.sources ?? [])].map(({ path, title }) => [path, title]))
    return new Map((library ? filesOf(library) : []).map(({ file: { id, path } }) => {
      const paper = measured.get(path)
      return [path, { name: read.get(path) || paper?.name || readable(id), height: paper?.height ?? PAPER.height }]
    }))
  }, [graph, library, measured])
}
