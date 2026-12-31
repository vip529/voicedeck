import { PACKAGE_IDS, type PackageId, PACKAGES } from '../../shared/constants/packages.ts'
import type { FileStore, StoredFile } from './types.ts'

/** A store that only sees one folder, so that nothing inside a package has to know where the package is kept. */
const createScopedStore = (store: FileStore, folder: string): FileStore => {
  const inside = (path: string): string => `${folder}/${path}`
  const outside = (file: StoredFile): StoredFile => ({ ...file, path: file.path.slice(folder.length + 1) })
  return {
    list: async (path) => (await store.list(inside(path))).map(outside),
    read: (path) => store.read(inside(path)),
    write: async (path, bytes, type) => outside(await store.write(inside(path), bytes, type)),
    remove: (path) => store.remove(inside(path)),
  }
}

export const packageStore = (store: FileStore, id: PackageId): FileStore => createScopedStore(store, PACKAGES[id].folder)

/** Builds the same thing once for every package. */
export const forEveryPackage = <T>(build: (id: PackageId) => T): Record<PackageId, T> =>
  Object.fromEntries(PACKAGE_IDS.map((id) => [id, build(id)])) as Record<PackageId, T>
