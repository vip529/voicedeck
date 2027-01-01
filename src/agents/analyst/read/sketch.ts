import type { PageSize, Rect } from '../../../shared/contracts/document.ts'
import type { TextLine } from '../../../platform/pdf/read.ts'

export type NumberedBox = { name: string; rect: Rect }
type Item = { text: string; rect: Rect }

const COLUMNS = 150
/** Words whose middles are this close, in PDF points, stand on one line. */
const SAME_ROW = 4
const FILLER = '_'
const DOT_LEADER = /(?:\s*\.){3,}/g

const middle = ({ y, height }: Rect): number => y + height / 2

const toRows = (items: readonly Item[]): Item[][] => {
  const rows: Item[][] = []
  for (const item of items.toSorted((a, b) => middle(a.rect) - middle(b.rect))) {
    const row = rows.at(-1)
    if (row?.[0] && middle(item.rect) - middle(row[0].rect) <= SAME_ROW) row.push(item)
    else rows.push([item])
  }
  return rows
}

/** The page drawn in letters, with every box at its place. Tables and columns stay readable, which a list of labels cannot do. */
export const sketchPage = (lines: readonly TextLine[], boxes: readonly NumberedBox[], { width }: PageSize): string => {
  const words = lines.map(({ text, rect }) => ({ text: text.replace(DOT_LEADER, ' ').trim(), rect })).filter(({ text }) => text !== '')
  const columnOf = (x: number): number => Math.round((x / width) * COLUMNS)
  /** Drawn from its left edge to its right edge, because one box can stand under two headings. */
  const drawBox = ({ name, rect }: NumberedBox): Item => ({ text: `[${name.padEnd(columnOf(rect.x + rect.width) - columnOf(rect.x) - 3, FILLER)}]`, rect })
  const items = [...words, ...boxes.map(drawBox)]
  return toRows(items).map((row) =>
    row.toSorted((a, b) => a.rect.x - b.rect.x).reduce((line, { text, rect }) => {
      const start = columnOf(rect.x)
      return `${line.padEnd(Math.max(start, line === '' ? 0 : line.length + 1))}${text}`
    }, '')).join('\n')
}
