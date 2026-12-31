import type { Rect } from '../../../shared/contracts/document.ts'
import type { PdfField, TextLine } from '../../../platform/pdf/read.ts'
import type { FormBox } from '../prompts/read-form.ts'

/** How far from a box its label may be printed, in PDF points. */
const REACH = { above: 26, beside: 160 } as const
const HEADING_RATIO = 1.2
/** Longer than this is a paragraph and not a label. */
const LABEL_LENGTH = 90

const bottom = (rect: Rect): number => rect.y + rect.height
const right = (rect: Rect): number => rect.x + rect.width
const middle = (rect: Rect): number => rect.y + rect.height / 2

const labelAbove = (field: PdfField, lines: readonly TextLine[]): TextLine | undefined =>
  lines
    .filter(({ rect }) => rect.x < right(field.rect) && right(rect) > field.rect.x
      && bottom(rect) <= middle(field.rect) && field.rect.y - bottom(rect) < REACH.above)
    .sort((a, b) => b.rect.y - a.rect.y || Math.abs(a.rect.x - field.rect.x) - Math.abs(b.rect.x - field.rect.x))[0]

const labelBeside = (field: PdfField, lines: readonly TextLine[]): TextLine | undefined =>
  lines
    .filter(({ rect }) => rect.y < bottom(field.rect) && bottom(rect) > middle(field.rect)
      && rect.x < field.rect.x && field.rect.x - right(rect) < REACH.beside)
    .sort((a, b) => right(b.rect) - right(a.rect))[0]

/** Reads the printed words around each box, because PDF field names are often meaningless. Each box gets a short name for the model. */
export const describeBoxes = (fields: readonly PdfField[], lines: readonly TextLine[]): FormBox[] =>
  fields.map((field, index) => {
    const onPage = lines.filter(({ page }) => page === field.page)
    const label = labelAbove(field, onPage) ?? labelBeside(field, onPage)
    const heading = onPage
      .filter(({ rect, size }) => rect.y < field.rect.y && size > (label?.size ?? 0) * HEADING_RATIO)
      .sort((a, b) => b.rect.y - a.rect.y)[0]
    const printed = label && label.text.length <= LABEL_LENGTH ? label.text : ''
    return { name: `box${index + 1}`, label: printed || field.hint || label?.text || field.name, section: heading?.text ?? '', hint: field.hint }
  })

export const titleOf = (lines: readonly TextLine[], fallback: string): string =>
  [...lines].sort((a, b) => b.size - a.size)[0]?.text ?? fallback
