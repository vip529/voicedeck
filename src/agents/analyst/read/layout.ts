import type { Rect } from '../../../shared/contracts/document.ts'
import type { PdfField, TextLine } from '../../../platform/pdf/read.ts'
import type { FormBox } from '../prompts/read-form.ts'

/** How far from a box its label may be printed, in PDF points. */
const REACH = { above: 26, below: 26, beside: 160 } as const
const HEADING_RATIO = 1.2
/** Longer than this is a paragraph and not a label. */
const LABEL_LENGTH = 90

const bottom = (rect: Rect): number => rect.y + rect.height
const right = (rect: Rect): number => rect.x + rect.width
const median = (values: readonly number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0
const middle = (rect: Rect): number => rect.y + rect.height / 2

type FindLabel = (field: PdfField, lines: readonly TextLine[]) => TextLine | undefined

const overlaps = (field: PdfField, { rect }: TextLine): boolean => rect.x < right(field.rect) && right(rect) > field.rect.x
const gapAbove = (field: PdfField, { rect }: TextLine): number => field.rect.y - bottom(rect)
const gapBelow = (field: PdfField, { rect }: TextLine): number => rect.y - bottom(field.rect)

const labelAbove: FindLabel = (field, lines) =>
  lines
    .filter((line) => overlaps(field, line) && bottom(line.rect) <= middle(field.rect) && gapAbove(field, line) < REACH.above)
    .sort((a, b) => b.rect.y - a.rect.y || Math.abs(a.rect.x - field.rect.x) - Math.abs(b.rect.x - field.rect.x))[0]

const labelBelow: FindLabel = (field, lines) =>
  lines
    .filter((line) => overlaps(field, line) && line.rect.y >= middle(field.rect) && gapBelow(field, line) < REACH.below)
    .sort((a, b) => a.rect.y - b.rect.y || Math.abs(a.rect.x - field.rect.x) - Math.abs(b.rect.x - field.rect.x))[0]

const labelBeside: FindLabel = (field, lines) =>
  lines
    .filter(({ rect }) => rect.y < bottom(field.rect) && bottom(rect) > field.rect.y
      && rect.x < field.rect.x && field.rect.x - right(rect) < REACH.beside)
    .sort((a, b) => right(b.rect) - right(a.rect))[0]

/**
 * A form keeps its labels on one side of the boxes. When words are printed both above and below a box, the side
 * that sits closer over the whole page is the one that belongs to it.
 */
const labelFinderFor = (fields: readonly PdfField[], lines: readonly TextLine[]): FindLabel => {
  const typicalGap = (find: FindLabel, gap: typeof gapAbove, reach: number): number =>
    median(fields.map((field) => {
      const line = find(field, lines)
      return line ? gap(field, line) : reach
    }))
  const isBelow = typicalGap(labelBelow, gapBelow, REACH.below) < typicalGap(labelAbove, gapAbove, REACH.above)
  const order = isBelow ? [labelBelow, labelBeside, labelAbove] : [labelAbove, labelBeside]
  return (field) => order.reduce<TextLine | undefined>((found, find) => found ?? find(field, lines), undefined)
}

/** Reads the printed words around each box, because PDF field names are often meaningless. Each box gets a short name for the model. */
export const describeBoxes = (fields: readonly PdfField[], lines: readonly TextLine[]): FormBox[] => {
  const pages = new Map([...new Set(fields.map(({ page }) => page))].map((page) => {
    const onPage = lines.filter((line) => line.page === page)
    return [page, { onPage, findLabel: labelFinderFor(fields.filter((field) => field.page === page), onPage) }] as const
  }))
  return fields.map((field, index) => {
    const { onPage = [], findLabel } = pages.get(field.page) ?? {}
    const label = findLabel?.(field, onPage)
    const heading = onPage
      .filter(({ rect, size }) => label && rect.y < field.rect.y && size > label.size * HEADING_RATIO)
      .sort((a, b) => b.rect.y - a.rect.y)[0]
    const printed = label && label.text.length <= LABEL_LENGTH ? label.text : ''
    return { name: `box${index + 1}`, label: printed || field.hint || label?.text || field.name, section: heading?.text ?? '', hint: field.hint }
  })
}

const WORD = /\p{L}{3}/u

/** A box without real words near it, such as a cell in a table, needs a look at the whole page. */
export const isUnclear = ({ label }: FormBox, field: PdfField): boolean => label === field.name || !WORD.test(label)

/** The largest words on the page. Some forms only print their number large, and then the file knows its own title. */
export const titleOf = (lines: readonly TextLine[], ownTitle: string, fallback: string): string => {
  const largest = [...lines].sort((a, b) => b.size - a.size)[0]?.text ?? ''
  return [largest, ownTitle].find((title) => WORD.test(title)) ?? fallback
}
