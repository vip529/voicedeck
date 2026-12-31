import { API, GUARD_HEADER } from '../../shared/constants/api.ts'
import { MEDIA_TYPES, type MediaType } from '../../shared/constants/media.ts'
import type { PackageId } from '../../shared/constants/packages.ts'
import type { FileKind, Refusal } from '../../shared/constants/uploads.ts'
import { type LibraryFile, PackageListSchema, type PackageSummary, UploadAnswerSchema, type View } from '../../shared/contracts/session.ts'

type Sending = { method?: 'POST' | 'PUT' | 'DELETE'; body?: BodyInit; type?: MediaType }

const send = async (path: string, { method = 'POST', body, type = MEDIA_TYPES.json }: Sending): Promise<Response> => {
  const response = await fetch(path, { method, body, headers: { 'content-type': type, [GUARD_HEADER.name]: GUARD_HEADER.value } })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response
}

/** Everything the browser can ask about one package. */
export const createClient = (id: PackageId) => {
  const addresses = API.of(id)
  const fileAddress = (kind: FileKind, name: string): string => `${addresses.files[kind]}/${encodeURIComponent(name)}`
  return {
    eventsUrl: addresses.events,
    speechUrl: (lineId: string): string => `${addresses.speech}/${lineId}`,
    /** The version changes the address, so a replaced file is never read from the cache. */
    fileUrl: (kind: FileKind, { id: fileId, sha }: LibraryFile): string => `${fileAddress(kind, fileId)}?v=${sha}`,
    sendAudio: (wav: ArrayBuffer) => send(addresses.hear, { body: wav, type: MEDIA_TYPES.wav }),
    sendText: (text: string) => send(addresses.type, { body: JSON.stringify({ text }) }),
    sendView: (view: View) => send(addresses.view, { body: JSON.stringify(view) }),
    restart: () => send(addresses.restart, {}),
    add: async (kind: FileKind, file: File): Promise<Refusal | null> =>
      UploadAnswerSchema.parse(await (await send(fileAddress(kind, file.name), { method: 'PUT', body: file, type: MEDIA_TYPES.pdf })).json()).refusal,
    remove: (kind: FileKind, file: LibraryFile) => send(fileAddress(kind, file.id), { method: 'DELETE' }),
  }
}

export type Client = ReturnType<typeof createClient>

export const loadPackages = async (): Promise<PackageSummary[]> => PackageListSchema.parse(await (await fetch(API.packages)).json())
