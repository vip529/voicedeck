import type { Workspace } from '../../shared/contracts/document.ts'

export type FormStatus = Workspace['status'][string]
export type Size = { width: number; height: number }
export type Point = { x: number; y: number }
