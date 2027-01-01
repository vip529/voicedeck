export const MEDIA_TYPES = { json: 'application/json', pdf: 'application/pdf', wav: 'audio/wav', mp3: 'audio/mpeg', zip: 'application/zip' } as const
export type MediaType = (typeof MEDIA_TYPES)[keyof typeof MEDIA_TYPES]
