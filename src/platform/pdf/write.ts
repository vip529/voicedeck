import type { PDFDocument } from 'mupdf'
import { openPdf, pagesOf } from './read.ts'

const SAVE_OPTIONS = 'garbage=deduplicate,compress'

export const savePdf = (document: PDFDocument, options = SAVE_OPTIONS): Uint8Array =>
  document.saveToBuffer(options).asUint8Array().slice()

/** Writes values into form fields by name. The original bytes are never touched. */
export const fillPdf = (bytes: Uint8Array, values: ReadonlyMap<string, string>): Uint8Array => {
  const document = openPdf(bytes)
  for (const page of pagesOf(document)) {
    for (const widget of page.getWidgets()) {
      const value = values.get(widget.getName())
      if (value === undefined) continue
      widget.setTextValue(value)
      widget.update()
    }
    page.update()
  }
  return savePdf(document)
}
