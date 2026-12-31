import { API, GUARD_HEADER } from '../../shared/constants/api.ts'
import { MEDIA_TYPES, type MediaType } from '../../shared/constants/media.ts'
import type { View } from '../../shared/contracts/session.ts'

const post = async (path: string, body: BodyInit, type: MediaType): Promise<void> => {
  const response = await fetch(path, { method: 'POST', body, headers: { 'content-type': type, [GUARD_HEADER.name]: GUARD_HEADER.value } })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
}

export const sendAudio = (wav: ArrayBuffer): Promise<void> => post(API.hear, wav, MEDIA_TYPES.wav)
export const sendText = (text: string): Promise<void> => post(API.type, JSON.stringify({ text }), MEDIA_TYPES.json)
export const sendView = (view: View): Promise<void> => post(API.view, JSON.stringify(view), MEDIA_TYPES.json)
export const speechUrl = (lineId: string): string => `${API.speech}/${lineId}`

/** The version changes the address, so a replaced file is never read from the cache. */
export const formUrl = (id: string, version: string): string => `${API.form}/${encodeURIComponent(id)}?v=${version}`
export const documentUrl = (id: string, version: string): string => `${API.document}/${encodeURIComponent(id)}?v=${version}`
