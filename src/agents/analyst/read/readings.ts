import { createHash } from 'node:crypto'
import { EXTENSIONS, FOLDERS } from '../../../shared/constants/paths.ts'
import type { PackageId } from '../../../shared/constants/packages.ts'
import { type Graph, GraphSchema } from '../../../shared/contracts/document.ts'
import { readJson, writeJson } from '../../../platform/store/json.ts'
import type { FileStore, StoredFile } from '../../../platform/store/types.ts'

/** What ready papers say, so that they are read once and not again for every visitor. */
export type Readings = {
  load: (files: readonly StoredFile[]) => Promise<Graph | null>
  save: (files: readonly StoredFile[], graph: Graph) => Promise<void>
}

/** Papers that someone added are never kept here. Only sets where every file is a known one are. */
export const createReadings = (root: FileStore, packageId: PackageId, isReady: (file: StoredFile) => boolean): Readings => {
  const pathFor = (files: readonly StoredFile[]): string | null => {
    if (files.length === 0 || !files.every(isReady)) return null
    const contents = files.map(({ path, sha }) => `${path} ${sha}`).sort().join('\n')
    return `${FOLDERS.readings}/${createHash('sha256').update(`${packageId}\n${contents}`).digest('hex')}${EXTENSIONS.json}`
  }
  return {
    load: async (files) => {
      const path = pathFor(files)
      return path ? readJson(root, path, GraphSchema) : null
    },
    save: async (files, graph) => {
      const path = pathFor(files)
      if (path) await writeJson(root, path, graph)
    },
  }
}
