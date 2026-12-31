export const API = {
  events: '/api/events',
  hear: '/api/hear',
  type: '/api/type',
  speech: '/api/speech',
  view: '/api/view',
  form: '/api/files/forms',
  document: '/api/files/documents',
} as const

/** Browsers cannot send this from another site without asking first, which keeps other sites out. */
export const GUARD_HEADER = { name: 'x-voicedeck', value: '1' } as const

/** Copied out of their packages at build time, because the browser loads them by address. */
export const VOICE_ASSETS = '/voice/'
