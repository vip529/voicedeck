import { z } from 'zod'
import { EXTENSIONS, FILES } from '../../shared/constants/paths.ts'
import { type FileKind, FOLDER_OF } from '../../shared/constants/uploads.ts'
import { readJson, writeJson } from './json.ts'
import type { FileStore, StoredFile } from './types.ts'

const PaperSchema = z.object({ path: z.string(), sha: z.string() })
type Paper = z.infer<typeof PaperSchema>

const same = (a: Paper, b: Paper): boolean => a.path === b.path && a.sha === b.sha

const loadAside = async (store: FileStore): Promise<Paper[]> => (await readJson(store, FILES.aside, z.array(PaperSchema))) ?? []

/** The PDFs of one kind that are on the desk. */
export const listPapers = async (store: FileStore, kind: FileKind): Promise<StoredFile[]> => {
  const [files, aside] = await Promise.all([store.list(FOLDER_OF[kind]), loadAside(store)])
  return files.filter((file) => file.name.endsWith(EXTENSIONS.pdf) && !aside.some((paper) => same(paper, file)))
}

/** The Box connector cannot delete, so a removed file stays in Box and is simply not used any more. */
export const setAside = async (store: FileStore, { path, sha }: Paper): Promise<void> =>
  writeJson(store, FILES.aside, [...await loadAside(store), { path, sha }])

/** The same file was added again. */
export const takeBack = async (store: FileStore, file: Paper): Promise<void> => {
  const aside = await loadAside(store)
  if (aside.some((paper) => same(paper, file))) await writeJson(store, FILES.aside, aside.filter((paper) => !same(paper, file)))
}
