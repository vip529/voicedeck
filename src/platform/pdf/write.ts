import { type PDFDocument, PDFWidget } from 'mupdf'
import { openPdf, pagesOf } from './read.ts'

const SAVE_OPTIONS = 'garbage=deduplicate,compress'

export const savePdf = (document: PDFDocument, options = SAVE_OPTIONS): Uint8Array =>
  document.saveToBuffer(options).asUint8Array().slice()

const LENGTH_KEY = 'MaxLen'

/** A box with one cell for every letter has no cell for a dash or a space. */
const hasCells = (widget: PDFWidget): boolean => (widget.getFieldFlags() & PDFWidget.TX_FIELD_IS_COMB) !== 0

/** Some boxes only take so many letters. Dashes and spaces go first, and nothing is ever cut off. */
const fitted = (widget: PDFWidget, value: string): string => {
  const limit = widget.getMaxLen()
  if (limit <= 0 || (value.length <= limit && !hasCells(widget))) return value
  const compact = value.replace(/[^\p{L}\p{N}]/gu, '')
  if (compact.length <= limit) return compact
  widget.getObject().delete(LENGTH_KEY)
  return value
}

/**
 * Government forms often carry a second copy of every box (XFA) and a seal for the blank file. Acrobat would show that copy,
 * which stays empty, so both are taken out of the filled one.
 */
const useBoxesOnly = (document: PDFDocument): void => {
  const root = document.getTrailer().get('Root')
  root.get('AcroForm').delete('XFA')
  root.delete('Perms')
}

/** Writes values into form fields by name. The original bytes are never touched. */
export const fillPdf = (bytes: Uint8Array, values: ReadonlyMap<string, string>): Uint8Array => {
  const document = openPdf(bytes)
  useBoxesOnly(document)
  for (const page of pagesOf(document)) {
    for (const widget of page.getWidgets()) {
      const value = values.get(widget.getName())
      if (value === undefined || !widget.isText()) continue
      widget.setTextValue(fitted(widget, value))
      widget.update()
    }
    page.update()
  }
  return savePdf(document)
}
