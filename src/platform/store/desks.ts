import { type PackageId, PACKAGES } from '../../shared/constants/packages.ts'
import { FOLDERS } from '../../shared/constants/paths.ts'
import { createScopedStore, packageStore } from './scoped.ts'
import type { FileStore } from './types.ts'

/** Everything visitors leave behind is inside this one folder, so one removal in Box clears it. */
const VISITORS_FOLDER = 'visitors'
const DESK_ID = /^[0-9a-f]{32}$/

/** A visitor's own desk. `null` is the desk of whoever VoiceDeck belongs to. */
export type DeskId = string | null
/** One set of papers on one desk. */
export type Place = { desk: DeskId; packageId: PackageId }

/** A desk id becomes part of a path, so nothing else may ever pass for one. */
export const isDeskId = (value: string | undefined): value is string => value !== undefined && DESK_ID.test(value)
export const createDeskId = (): string => crypto.randomUUID().replaceAll('-', '')

const SAMPLE_PAPERS: readonly string[] = [FOLDERS.forms, FOLDERS.documents]
const isSamplePaper = (path: string): boolean => SAMPLE_PAPERS.some((folder) => path === folder || path.startsWith(`${folder}/`))

/** The papers themselves come from the original, and everything that is written stays with the copy. */
const createCopy = (original: FileStore, copy: FileStore): FileStore => ({
  list: (folder) => (isSamplePaper(folder) ? original : copy).list(folder),
  read: (path) => (isSamplePaper(path) ? original : copy).read(path),
  write: async (path, bytes, type) => {
    if (isSamplePaper(path)) throw new Error(`${path} belongs to the sample and cannot be changed.`)
    return copy.write(path, bytes, type)
  },
})

/** All that someone at this place can see or change. */
export const storeAt = (root: FileStore, { desk, packageId }: Place): FileStore => {
  const original = packageStore(root, packageId)
  if (desk === null) return original
  if (!isDeskId(desk)) throw new Error('This is not a desk.')
  const { folder, editable } = PACKAGES[packageId]
  const own = createScopedStore(root, `${VISITORS_FOLDER}/${desk}/${folder}`)
  return editable ? own : createCopy(original, own)
}
