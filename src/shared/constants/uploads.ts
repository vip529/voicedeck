import { FOLDERS } from './paths.ts'

export const FILE_KINDS = ['forms', 'documents'] as const
export type FileKind = (typeof FILE_KINDS)[number]

export const FOLDER_OF: Record<FileKind, string> = { forms: FOLDERS.forms, documents: FOLDERS.documents }

const MEGABYTE = 1024 * 1024

/** More than this would not fit on the desk, or would take too long to read. */
export const LIMITS = { bytes: 10 * MEGABYTE, audioBytes: 4 * MEGABYTE, pages: 12, files: { forms: 6, documents: 10 } satisfies Record<FileKind, number> } as const

export const REFUSALS = ['notPdf', 'locked', 'noBoxes', 'noText', 'tooLarge', 'tooManyPages', 'tooMany'] as const
export type Refusal = (typeof REFUSALS)[number]
