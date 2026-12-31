import type { Rect } from '../../../shared/contracts/document.ts'
import type { PdfField, TextLine } from '../../../platform/pdf/read.ts'
import type { FormBox } from '../prompts/read-form.ts'

const LABEL_REACH = 26
const HEADING_RATIO = 1.2

const bottom = (rect: Rect): number => rect.y + rect.height
const right = (rect: Rect): number => rect.x + rect.width

const labelFor = (field: PdfField, lines: readonly TextLine[]): TextLine | undefined => {
  const above = lines.filter(({ page, rect }) =>
    page === field.page && rect.x < right(field.rect) && right(rect) > field.rect.x
    && bottom(rect) <= field.rect.y + rect.height / 2 && field.rect.y - bottom(rect) < LABEL_REACH)
  return above.sort((a, b) => b.rect.y - a.rect.y || Math.abs(a.rect.x - field.rect.x) - Math.abs(b.rect.x - field.rect.x))[0]
}

/** Reads the printed words around each box, because PDF field names are often meaningless. */
export const describeBoxes = (fields: readonly PdfField[], lines: readonly TextLine[]): FormBox[] =>
  fields.map((field) => {
    const label = labelFor(field, lines)
    const heading = lines
      .filter(({ page, rect, size }) => page === field.page && rect.y < field.rect.y && size > (label?.size ?? 0) * HEADING_RATIO)
      .sort((a, b) => b.rect.y - a.rect.y)[0]
    return { name: field.name, label: label?.text ?? field.name, section: heading?.text ?? '' }
  })

export const titleOf = (lines: readonly TextLine[], fallback: string): string =>
  [...lines].sort((a, b) => b.size - a.size)[0]?.text ?? fallback
