import { type PackageId, PACKAGES } from '../../shared/constants/packages.ts'
import type { FileStore, StoredFile } from './types.ts'

/** A store that only sees one folder, so that nothing inside a package has to know where the package is kept. */
export const createScopedStore = (store: FileStore, folder: string): FileStore => {
  const inside = (path: string): string => `${folder}/${path}`
  const outside = (file: StoredFile): StoredFile => ({ ...file, path: file.path.slice(folder.length + 1) })
  return {
    list: async (path) => (await store.list(inside(path))).map(outside),
    read: (path) => store.read(inside(path)),
    write: async (path, bytes, type) => outside(await store.write(inside(path), bytes, type)),
  }
}

export const packageStore = (store: FileStore, id: PackageId): FileStore => createScopedStore(store, PACKAGES[id].folder)
