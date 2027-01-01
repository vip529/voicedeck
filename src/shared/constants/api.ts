import type { FileKind } from './uploads.ts'
import type { PackageId } from './packages.ts'

const ROOT = '/api/packages'

/** Every address below belongs to one package. The server uses the same addresses, with a parameter in place of the id. */
const addressesOf = (id: string) => {
  const base = `${ROOT}/${id}`
  return {
    events: `${base}/events`,
    hear: `${base}/hear`,
    type: `${base}/type`,
    speech: `${base}/speech`,
    view: `${base}/view`,
    restart: `${base}/restart`,
    filled: `${base}/filled`,
    examples: `${base}/examples`,
    files: { forms: `${base}/files/forms`, documents: `${base}/files/documents` } satisfies Record<FileKind, string>,
  } as const
}

export const PACKAGE_PARAMETER = 'packageId'
export const API = { packages: ROOT, of: (id: PackageId) => addressesOf(id), route: addressesOf(`:${PACKAGE_PARAMETER}`) } as const

/** Browsers cannot send this from another site without asking first, which keeps other sites out. */
export const GUARD_HEADER = { name: 'x-voicedeck', value: '1' } as const

/** Copied out of their packages at build time, because the browser loads them by address. */
export const VOICE_ASSETS = '/voice/'
