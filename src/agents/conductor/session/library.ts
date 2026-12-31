import { FILE_KINDS, type FileKind } from '../../../shared/constants/uploads.ts'
import { idFromName } from '../../../shared/utils/files.ts'
import type { Library, LibraryFile } from '../../../shared/contracts/session.ts'
import { listPapers } from '../../../platform/store/papers.ts'
import type { FileStore } from '../../../platform/store/types.ts'

export const loadLibrary = async (store: FileStore): Promise<Library> => {
  const list = async (kind: FileKind): Promise<LibraryFile[]> =>
    (await listPapers(store, kind))
      .map(({ name, path, sha }) => ({ id: idFromName(name), name, path, sha }))
      .sort((a, b) => a.id.localeCompare(b.id))
  return Object.fromEntries(await Promise.all(FILE_KINDS.map(async (kind) => [kind, await list(kind)] as const))) as Library
}
