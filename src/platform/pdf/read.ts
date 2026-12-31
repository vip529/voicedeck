import * as mupdf from 'mupdf'
import { z } from 'zod'
import type { PageSize, Rect } from '../../shared/contracts/document.ts'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'

export type TextLine = { page: number; text: string; rect: Rect; size: number }
export type PdfField = { name: string; page: number; rect: Rect; value: string }

const TextSchema = z.object({
  blocks: z.array(z.object({
    lines: z.array(z.object({
      text: z.string(),
      bbox: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }),
      font: z.object({ size: z.number() }),
    })).default([]),
  })),
})

const TEXT_OPTIONS = 'preserve-whitespace'

export const openPdf = (bytes: Uint8Array): mupdf.PDFDocument => {
  const document = mupdf.Document.openDocument(bytes, MEDIA_TYPES.pdf).asPDF()
  if (!document) throw new Error('This file is not a PDF.')
  return document
}

export const pagesOf = (document: mupdf.PDFDocument): mupdf.PDFPage[] =>
  Array.from({ length: document.countPages() }, (_, index) => document.loadPage(index))

export const toRect = ([left, top, right, bottom]: mupdf.Rect): Rect =>
  ({ x: left, y: top, width: right - left, height: bottom - top })

export const readPageSize = (document: mupdf.PDFDocument): PageSize => {
  const { width, height } = toRect(document.loadPage(0).getBounds())
  return { width, height }
}

export const readLines = (document: mupdf.PDFDocument): TextLine[] =>
  pagesOf(document).flatMap((page, index) => {
    const { blocks } = TextSchema.parse(JSON.parse(page.toStructuredText(TEXT_OPTIONS).asJSON()))
    return blocks.flatMap(({ lines }) => lines.map(({ text, bbox, font }) => ({
      page: index, text: text.trim(), size: font.size, rect: { x: bbox.x, y: bbox.y, width: bbox.w, height: bbox.h },
    }))).filter(({ text }) => text !== '')
  })

export const readFields = (document: mupdf.PDFDocument): PdfField[] =>
  pagesOf(document).flatMap((page, index) =>
    page.getWidgets().map((widget) => ({
      name: widget.getName(), page: index, rect: toRect(widget.getRect()), value: widget.getValue(),
    })))
