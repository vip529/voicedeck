import { EXTENSIONS, FOLDERS } from '../../../shared/constants/paths.ts'
import { idFromName } from '../../../shared/utils/files.ts'
import type { Library, LibraryFile } from '../../../shared/contracts/session.ts'
import type { FileStore } from '../../../platform/store/types.ts'

export const loadLibrary = async (store: FileStore): Promise<Library> => {
  const list = async (folder: string): Promise<LibraryFile[]> =>
    (await store.list(folder))
      .filter(({ name }) => name.endsWith(EXTENSIONS.pdf))
      .map(({ name, path, sha }) => ({ id: idFromName(name), name, path, sha }))
      .sort((a, b) => a.id.localeCompare(b.id))
  const [forms, documents] = await Promise.all([list(FOLDERS.forms), list(FOLDERS.documents)])
  return { forms, documents }
}
