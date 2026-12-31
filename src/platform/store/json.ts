import type { ZodType } from 'zod'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import type { FileStore } from './types.ts'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export const readJson = async <T>(store: FileStore, path: string, schema: ZodType<T>): Promise<T | null> => {
  const bytes = await store.read(path)
  return bytes ? schema.parse(JSON.parse(decoder.decode(bytes))) : null
}

export const writeJson = async (store: FileStore, path: string, value: unknown): Promise<void> => {
  await store.write(path, encoder.encode(JSON.stringify(value, null, 2)), MEDIA_TYPES.json)
}
