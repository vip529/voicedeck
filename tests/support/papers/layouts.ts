type Offset = { x: number; y: number }

/** Where a label and its box are printed, measured from the top left of their row. */
export type Layout = { columns: number; label: Offset; box: Offset; heading: number; step: number }

export const LAYOUTS = {
  beside: { columns: 1, label: { x: 0, y: 4 }, box: { x: 150, y: 0 }, heading: 26, step: 27 },
  above: { columns: 1, label: { x: 0, y: 6 }, box: { x: 0, y: -16 }, heading: 30, step: 42 },
  grid: { columns: 2, label: { x: 0, y: 6 }, box: { x: 0, y: -16 }, heading: 30, step: 42 },
  below: { columns: 1, label: { x: 0, y: -13 }, box: { x: 0, y: 0 }, heading: 32, step: 42 },
} as const satisfies Record<string, Layout>

export type LayoutId = keyof typeof LAYOUTS
