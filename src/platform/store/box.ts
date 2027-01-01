import { createHash } from 'node:crypto'
import { z } from 'zod'
import { HttpError, request } from '../http.ts'
import type { FileStore, StoredFile } from './types.ts'

const API = '/2.0'
const UPLOAD = '/upload/files'
const ROOT_FOLDER = '0'
const PAGE_SIZE = 1000
/** Enough for the papers of the desks in use. */
const REMEMBERED_FILES = 400
const STATUS = { notFound: 404, conflict: 409 } as const

const ItemSchema = z.object({ id: z.string(), type: z.string(), name: z.string(), sha1: z.string().nullish() })
const ListingSchema = z.object({ total_count: z.number(), entries: z.array(ItemSchema) })
const UploadSchema = z.object({ entries: z.array(ItemSchema).min(1) })
const FolderSchema = z.object({ id: z.string() })

type Item = z.infer<typeof ItemSchema>

const split = (path: string): { folder: string; name: string } => {
  const at = path.lastIndexOf('/')
  return { folder: path.slice(0, Math.max(at, 0)), name: path.slice(at + 1) }
}

export const createBoxStore = async (base: string, rootName: string): Promise<FileStore> => {
  const folderIds = new Map<string, Promise<string>>()
  const fileIds = new Map<string, string>()
  const contents = new Map<string, { sha: string; bytes: Uint8Array }>()

  const listItems = async (folderId: string): Promise<Item[]> => {
    const items: Item[] = []
    for (;;) {
      const url = `${base}${API}/folders/${folderId}/items?fields=id,type,name,sha1&limit=${PAGE_SIZE}&offset=${items.length}`
      const page = ListingSchema.parse(await (await request(url)).json())
      items.push(...page.entries)
      if (page.entries.length === 0 || items.length >= page.total_count) return items
    }
  }

  const findOrCreateFolder = async (parentId: string, name: string): Promise<string> => {
    const find = async () => (await listItems(parentId)).find((item) => item.type === 'folder' && item.name === name)?.id
    const existing = await find()
    if (existing) return existing
    try {
      const response = await request(`${base}${API}/folders`, {
        method: 'POST', retry: false, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, parent: { id: parentId } }),
      })
      return FolderSchema.parse(await response.json()).id
    } catch (error) {
      // Another agent may have created it a moment earlier.
      const created = error instanceof HttpError && error.status === STATUS.conflict ? await find() : undefined
      if (created) return created
      throw error
    }
  }

  const folderId = (path: string): Promise<string> => {
    const known = folderIds.get(path)
    if (known) return known
    const { folder, name } = split(path)
    const pending = (async () => {
      const parent = path === '' ? ROOT_FOLDER : await folderId(folder)
      return findOrCreateFolder(parent, path === '' ? rootName : name)
    })()
    folderIds.set(path, pending)
    pending.catch(() => folderIds.delete(path))
    return pending
  }

  /** Looking for something must not leave empty folders behind, and is quicker this way for someone who just arrived. */
  const findFolder = async (path: string): Promise<string | null> => {
    if (path === '' || folderIds.has(path)) return folderId(path)
    const { folder, name } = split(path)
    const parent = await findFolder(folder)
    const id = parent && (await listItems(parent)).find((item) => item.type === 'folder' && item.name === name)?.id
    if (!id) return null
    folderIds.set(path, Promise.resolve(id))
    return id
  }

  const remember = (path: string, sha: string, bytes: Uint8Array): void => {
    contents.delete(path)
    contents.set(path, { sha, bytes })
    for (const old of [...contents.keys()].slice(0, -REMEMBERED_FILES)) contents.delete(old)
  }

  const list = async (folder: string): Promise<StoredFile[]> => {
    const id = await findFolder(folder)
    if (!id) return []
    const items = await listItems(id)
    return items.filter((item) => item.type === 'file').map((item) => {
      const path = `${folder}/${item.name}`
      fileIds.set(path, item.id)
      return { name: item.name, path, sha: item.sha1 ?? '' }
    })
  }

  const fileId = async (path: string): Promise<string | undefined> => {
    if (!fileIds.has(path)) await list(split(path).folder)
    return fileIds.get(path)
  }

  const upload = async (path: string, id: string | undefined, bytes: Uint8Array, type: string): Promise<Item> => {
    const { folder, name } = split(path)
    const attributes = id ? { name } : { name, parent: { id: await folderId(folder) } }
    const body = new FormData()
    body.set('attributes', JSON.stringify(attributes)) // Box needs this part first.
    body.set('file', new Blob([Buffer.from(bytes)], { type }), name)
    const target = id ? `${UPLOAD}/${id}/content` : `${UPLOAD}/content`
    const response = await request(base + target, { method: 'POST', body, retry: id !== undefined })
    const [item] = UploadSchema.parse(await response.json()).entries
    if (!item) throw new Error(`Box returned no file for ${path}`)
    return item
  }

  /** Asking Box whether a file changed is much quicker than fetching it again. */
  const download = async (path: string, id: string): Promise<Uint8Array> => {
    const known = contents.get(path)
    if (known) {
      const { sha1 } = ItemSchema.parse(await (await request(`${base}${API}/files/${id}?fields=id,type,name,sha1`)).json())
      if (sha1 === known.sha) return known.bytes
    }
    const bytes = new Uint8Array(await (await request(`${base}${API}/files/${id}/content`)).arrayBuffer())
    remember(path, createHash('sha1').update(bytes).digest('hex'), bytes)
    return bytes
  }

  const isGone = (error: unknown): boolean => error instanceof HttpError && error.status === STATUS.notFound

  const read = async (path: string): Promise<Uint8Array | null> => {
    const remembered = fileIds.has(path)
    const id = await fileId(path)
    if (!id) return null
    try {
      return await download(path, id)
    } catch (error) {
      if (!isGone(error)) throw error
      fileIds.delete(path)
      contents.delete(path)
      // It may have been removed and added again under the same name, which gives it a new id.
      return remembered ? read(path) : null
    }
  }

  return {
    list,
    read,
    write: async (path, bytes, type) => {
      const known = fileIds.get(path)
      let item: Item
      try {
        item = await upload(path, known, bytes, type)
      } catch (error) {
        const exists = !known && error instanceof HttpError && error.status === STATUS.conflict
        const id = exists ? await fileId(path) : undefined
        if (!id) throw error
        item = await upload(path, id, bytes, type)
      }
      fileIds.set(path, item.id)
      if (item.sha1) remember(path, item.sha1, bytes)
      return { name: item.name, path, sha: item.sha1 ?? '' }
    },
  }
}
