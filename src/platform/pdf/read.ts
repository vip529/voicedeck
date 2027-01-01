import * as mupdf from 'mupdf'
import { z } from 'zod'
import type { PageSize, Rect } from '../../shared/contracts/document.ts'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'

export type TextLine = { page: number; text: string; rect: Rect; size: number }
export type PdfField = { name: string; page: number; rect: Rect; value: string; kind: 'text' | 'signature'; hint: string }
export type PdfForm = { fields: PdfField[]; leftOut: number }

const TextSchema = z.object({
  blocks: z.array(z.object({
    lines: z.array(z.object({
      text: z.string(),
      bbox: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }),
      font: z.object({ size: z.number() }),
    })).default([]),
  })),
})

const SIGNATURE = 'signature'
const TEXT_OPTIONS = 'preserve-whitespace'

export const openPdf = (bytes: Uint8Array): mupdf.PDFDocument => {
  const document = mupdf.Document.openDocument(bytes, MEDIA_TYPES.pdf).asPDF()
  if (!document) throw new Error('This file is not a PDF.')
  return document
}

/** The title written in the file's properties, if any. */
export const readTitle = (document: mupdf.PDFDocument): string => document.getMetaData(mupdf.Document.META_INFO_TITLE)?.trim() ?? ''

export const pagesOf = (document: mupdf.PDFDocument): mupdf.PDFPage[] =>
  Array.from({ length: document.countPages() }, (_, index) => document.loadPage(index))

export const toRect = ([left, top, right, bottom]: mupdf.Rect): Rect =>
  ({ x: left, y: top, width: right - left, height: bottom - top })

export const readPageSizes = (document: mupdf.PDFDocument): PageSize[] => pagesOf(document).map((page) => {
  const { width, height } = toRect(page.getBounds())
  return { width, height }
})

export const readLines = (document: mupdf.PDFDocument): TextLine[] =>
  pagesOf(document).flatMap((page, index) => {
    const { blocks } = TextSchema.parse(JSON.parse(page.toStructuredText(TEXT_OPTIONS).asJSON()))
    return blocks.flatMap(({ lines }) => lines.map(({ text, bbox, font }) => ({
      page: index, text: text.trim(), size: font.size, rect: { x: bbox.x, y: bbox.y, width: bbox.w, height: bbox.h },
    }))).filter(({ text }) => text !== '')
  })

const kindOf = (widget: mupdf.PDFWidget): PdfField['kind'] | null => {
  if (widget.isReadOnly()) return null
  if (widget.isText()) return 'text'
  return widget.getFieldType() === SIGNATURE ? 'signature' : null
}

/** One name can be printed in several places, and PDF readers then keep them equal. It counts as one box. */
export const readForm = (document: mupdf.PDFDocument): PdfForm => {
  const widgets = pagesOf(document).flatMap((page, index) => page.getWidgets().map((widget) => ({ widget, page: index, name: widget.getName() })))
  const fields = new Map<string, PdfField>()
  const others = new Set<string>()
  for (const { widget, page, name } of widgets) {
    const kind = kindOf(widget)
    if (!kind) others.add(name)
    else if (!fields.has(name)) fields.set(name, { name, page, kind, rect: toRect(widget.getRect()), value: widget.getValue(), hint: widget.getLabel().trim() })
  }
  return { fields: [...fields.values()], leftOut: others.size }
}

export const readFields = (document: mupdf.PDFDocument): PdfField[] => readForm(document).fields
