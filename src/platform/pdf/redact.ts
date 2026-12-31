import { PDFPage } from 'mupdf'
import type { Rect } from '../../shared/contracts/document.ts'
import { openPdf, pagesOf, readFields, readLines } from './read.ts'
import { savePdf } from './write.ts'

const CLEAN_SAVE = 'garbage=deduplicate,compress,sanitize'
const METADATA_KEYS = ['Info', 'ID'] as const
const CATALOG_KEYS = ['Metadata', 'AcroForm', 'Names', 'OpenAction', 'AA'] as const

type HiddenArea = { page: number; rect: Rect }

/** Flattens the form, then deletes the text under each area. A black box alone would leave it readable. */
export const redactPdf = (bytes: Uint8Array, areas: readonly HiddenArea[]): Uint8Array => {
  const document = openPdf(bytes)
  document.bake(true, true)
  pagesOf(document).forEach((page, index) => {
    for (const { rect } of areas.filter((area) => area.page === index)) {
      page.createAnnotation('Redact').setRect([rect.x, rect.y, rect.x + rect.width, rect.y + rect.height])
    }
    page.applyRedactions(true, PDFPage.REDACT_IMAGE_PIXELS, PDFPage.REDACT_LINE_ART_NONE, PDFPage.REDACT_TEXT_REMOVE)
  })
  const trailer = document.getTrailer()
  const catalog = trailer.get('Root')
  METADATA_KEYS.forEach((key) => trailer.delete(key))
  CATALOG_KEYS.forEach((key) => catalog.delete(key))
  return savePdf(document, CLEAN_SAVE)
}

const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

export type RedactionCheck = { textRemoved: boolean; fieldsRemoved: boolean; metadataRemoved: boolean }

/** Opens the finished file again and looks for anything that should be gone. */
export const inspectRedaction = (bytes: Uint8Array, areas: readonly HiddenArea[], secrets: readonly string[]): RedactionCheck => {
  const document = openPdf(bytes)
  const lines = readLines(document)
  const text = lines.map((line) => line.text).join('\n')
  const catalog = document.getTrailer().get('Root')
  const covered = lines.some((line) => areas.some((area) => area.page === line.page && overlaps(area.rect, line.rect)))
  return {
    textRemoved: !covered && secrets.every((secret) => !text.includes(secret)),
    fieldsRemoved: readFields(document).length === 0,
    metadataRemoved: document.getTrailer().get('Info').isNull() && catalog.get('Metadata').isNull(),
  }
}

