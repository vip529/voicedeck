import type { MediaType } from '../../shared/constants/media.ts'

export type StoredFile = { name: string; path: string; sha: string }

/** The only shared storage. Agents never talk to each other except through it. */
export type FileStore = {
  list: (folder: string) => Promise<StoredFile[]>
  read: (path: string) => Promise<Uint8Array | null>
  write: (path: string, bytes: Uint8Array, type: MediaType) => Promise<StoredFile>
}
