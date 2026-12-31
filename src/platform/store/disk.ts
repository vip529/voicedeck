import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { FileStore, StoredFile } from './types.ts'

const NOT_FOUND = 'ENOENT'
const TEMP_SUFFIX = '.partial'

const isMissing = (error: unknown): boolean => error instanceof Error && 'code' in error && error.code === NOT_FOUND

const describe = (path: string, bytes: Uint8Array): StoredFile => ({
  name: path.slice(path.lastIndexOf('/') + 1), path, sha: createHash('sha1').update(bytes).digest('hex'),
})

/** Stand-in for Box, used by tests and local development. */
export const createDiskStore = (root: string): FileStore => ({
  list: async (folder) => {
    try {
      const entries = await readdir(join(root, folder), { withFileTypes: true })
      const files = entries.filter((entry) => entry.isFile() && !entry.name.endsWith(TEMP_SUFFIX))
      return await Promise.all(files.map(async ({ name }) => {
        const path = `${folder}/${name}`
        return describe(path, await readFile(join(root, path)))
      }))
    } catch (error) {
      if (isMissing(error)) return []
      throw error
    }
  },
  read: async (path) => {
    try {
      return await readFile(join(root, path))
    } catch (error) {
      if (isMissing(error)) return null
      throw error
    }
  },
  remove: (path) => rm(join(root, path), { force: true }),
  write: async (path, bytes) => {
    const target = join(root, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target + TEMP_SUFFIX, bytes)
    await rename(target + TEMP_SUFFIX, target)
    return describe(path, bytes)
  },
})
