export const API = {
  events: '/api/events',
  hear: '/api/hear',
  type: '/api/type',
  speech: '/api/speech',
  form: '/api/files/forms',
  completed: '/api/files/completed',
  document: '/api/files/documents',
} as const

/** Browsers cannot send this from another site without asking first, which keeps other sites out. */
export const GUARD_HEADER = { name: 'x-voicedeck', value: '1' } as const
