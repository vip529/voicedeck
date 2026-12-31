import type { FileKind } from '../../../src/shared/constants/uploads.ts'
import type { LayoutId } from './layouts.ts'

export type Row = readonly [label: string, name: string, extra?: { width?: number; limit?: number; several?: boolean }]
export type Section = { title: string; rows: readonly Row[]; ticks?: readonly string[] }

export type FormSpec = {
  title: string
  layout: LayoutId
  /** What the box is called inside the PDF. Real forms often use names that mean nothing. */
  nameOf: (name: string, page: number) => string
  pages: readonly (readonly Section[])[]
}

export type DocumentSpec = { title: string; size: number; lines: readonly string[] }
export type PaperSet = { forms: Record<string, FormSpec>; documents: Record<string, DocumentSpec> }

export type Papers = Record<FileKind, readonly (readonly [name: string, bytes: Uint8Array])[]>
