import { useEffect, useMemo, useState } from 'react'
import type { Graph } from '../../shared/contracts/document.ts'
import type { Library } from '../../shared/contracts/session.ts'
import { documentUrl, formUrl } from '../lib/api.ts'
import { loadTitle } from '../lib/pdf.ts'

const readable = (id: string): string => id.replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase())

/** What to call each file, by its path. The PDF's own title is there even before anything has been read. */
export const useNames = (library: Library | null, graph: Graph | null): ReadonlyMap<string, string> => {
  const [titles, setTitles] = useState<ReadonlyMap<string, string>>(new Map())

  useEffect(() => {
    if (!library) return
    let cancelled = false
    const files = [
      ...library.forms.map(({ id, path, sha }) => ({ path, url: formUrl(id, sha) })),
      ...library.documents.map(({ id, path, sha }) => ({ path, url: documentUrl(id, sha) })),
    ]
    const load = async (): Promise<void> => {
      const loaded = await Promise.all(files.map(async ({ path, url }) => [path, await loadTitle(url).catch(() => '')] as const))
      if (!cancelled) setTitles(new Map(loaded))
    }
    void load()
    return () => { cancelled = true }
  }, [library])

  return useMemo(() => {
    const read = new Map([...(graph?.forms ?? []), ...(graph?.sources ?? [])].map(({ path, title }) => [path, title]))
    const files = [...(library?.forms ?? []), ...(library?.documents ?? [])]
    return new Map(files.map(({ id, path }) => [path, read.get(path) || titles.get(path) || readable(id)]))
  }, [graph, library, titles])
}
