import type { PDFDocument } from 'mupdf'
import { type FileKind, LIMITS, type Refusal } from '../../shared/constants/uploads.ts'
import { openPdf, readFields, readLines } from './read.ts'

const CONTENT: Record<FileKind, (document: PDFDocument) => Refusal | null> = {
  forms: (document) => (readFields(document).some(({ kind }) => kind === 'text') ? null : 'noBoxes'),
  documents: (document) => (readLines(document).length > 0 ? null : 'noText'),
}

const open = (bytes: Uint8Array): PDFDocument | null => {
  try {
    return openPdf(bytes)
  } catch {
    return null
  }
}

/** Why VoiceDeck could not work with this file, or null when it can. */
export const refusalFor = (kind: FileKind, bytes: Uint8Array): Refusal | null => {
  if (bytes.length > LIMITS.bytes) return 'tooLarge'
  const document = open(bytes)
  if (!document) return 'notPdf'
  if (document.needsPassword()) return 'locked'
  return document.countPages() > LIMITS.pages ? 'tooManyPages' : CONTENT[kind](document)
}
