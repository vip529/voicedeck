import { rgb } from 'pdf-lib'

export const PAGE = { width: 595.28, height: 841.89, margin: 48, columns: 12, gutter: 16 } as const

export const INK = {
  text: rgb(0.13, 0.14, 0.16),
  muted: rgb(0.42, 0.44, 0.47),
  rule: rgb(0.78, 0.79, 0.81),
  box: rgb(0.6, 0.62, 0.65),
} as const

export const TYPE = { title: 25, subtitle: 11, section: 13, label: 9.5, value: 12, footer: 9 } as const

export const SPACE = {
  header: 86, sectionGap: 31, sectionTitle: 29, sectionRoom: 7, fieldHeight: 30, labelGap: 15, labelRoom: 7, rowGap: 19, sourceRow: 34, sourceLabel: 190, inset: 9,
} as const
