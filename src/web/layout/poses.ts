import type { Candidate, Rect } from '../../shared/contracts/document.ts'
import type { Library, View } from '../../shared/contracts/session.ts'
import type { Point, Size } from '../lib/types.ts'
import { COMPACT_WIDTH, COMPARE, FOCUS, FRAME, PACKAGE, PAPER } from './constants.ts'

/** Where one sheet of paper is. The layout is a pure function of the view, and motion does the rest. */
export type Pose = Point & { scale: number; opacity: number; layer: number }

export type Scene = {
  view: View
  screen: Size
  library: Library
  target: Rect | null
  candidates: readonly Candidate[]
}

const RATIO = PAPER.height / PAPER.width
const HIDDEN = { opacity: 0, layer: 0 } as const

const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), Math.max(low, high))
export const isCompact = (screen: Size): boolean => screen.width < COMPACT_WIDTH
const sideOf = (screen: Size): number => (isCompact(screen) ? FRAME.compactSide : FRAME.side)

const row = (count: number, width: number, gap: number, screen: Size): ((index: number) => number) => {
  const total = count * width + (count - 1) * gap
  return (index) => (screen.width - total) / 2 + index * (width + gap)
}

type Grid = { width: number; columns: number; rows: number; gap: number; top: number; floor: number }

/** One row of forms on a desk, a few short rows on a phone. */
const packageGrid = (count: number, screen: Size): Grid => {
  const compact = isCompact(screen)
  const columns = compact ? Math.min(PACKAGE.compactColumns, count) : count
  const rows = Math.ceil(count / Math.max(columns, 1))
  const gap = compact ? FRAME.compactGap : PACKAGE.gap
  const below = PACKAGE.trayGap + PACKAGE.tray
  const stage = screen.height - FRAME.top - FRAME.bottom
  const byWidth = (screen.width - 2 * sideOf(screen) - (columns - 1) * gap) / columns
  const byHeight = ((stage - below) / rows - PACKAGE.heading) / RATIO
  const width = Math.max(Math.min(byWidth, byHeight, PACKAGE.maxWidth), 1)
  const height = rows * (PACKAGE.heading + width * RATIO)
  const top = FRAME.top + Math.max(stage - height - below, 0) / 2 + PACKAGE.heading
  return { width, columns, rows, gap, top, floor: top - PACKAGE.heading + height + PACKAGE.trayGap }
}

/** The line under the forms, where the documents lie and where a new value appears. */
export const packageFloor = (count: number, screen: Size): number => packageGrid(count, screen).floor

const layPackage = ({ screen, library }: Scene, poses: Map<string, Pose>): void => {
  const { forms, documents } = library
  const { width, columns, gap, top, floor } = packageGrid(forms.length, screen)
  const formX = row(columns, width, gap, screen)
  forms.forEach(({ path }, index) => poses.set(path, {
    x: formX(index % columns), y: top + Math.floor(index / columns) * (width * RATIO + PACKAGE.heading), scale: width / PAPER.width, opacity: 1, layer: 1,
  }))
  const trayX = row(documents.length, PACKAGE.trayWidth, PACKAGE.trayPaperGap, screen)
  documents.forEach(({ path }, index) => poses.set(path, {
    x: trayX(index), y: floor, scale: PACKAGE.trayWidth / PAPER.width, opacity: isCompact(screen) ? 0 : 1, layer: 1,
  }))
}

const layFocus = ({ view, screen, library, target }: Scene, poses: Map<string, Pose>): void => {
  if (view.mode !== 'focus') return
  const compact = isCompact(screen)
  const width = compact ? screen.width - 2 * FRAME.compactSide : Math.min(FOCUS.maxWidth, screen.width * FOCUS.share)
  const scale = width / PAPER.width
  const height = width * RATIO
  const stage = screen.height - FRAME.top - FRAME.bottom
  const centre = target ? (target.y + target.height / 2) * scale : 0
  const y = FRAME.top + clamp(stage * FOCUS.fieldAt - centre, stage - height - FOCUS.edge, FOCUS.edge)
  const x = compact ? FRAME.compactSide : (screen.width - width) / 2
  const stripHeight = library.forms.length * (FOCUS.strip * RATIO + FOCUS.stripGap) - FOCUS.stripGap
  library.forms.forEach(({ id, path }, index) => {
    if (id === view.formId) poses.set(path, { x, y, scale, opacity: 1, layer: 2 })
    else {
      poses.set(path, {
        x: FRAME.side, y: FRAME.top + (stage - stripHeight) / 2 + index * (FOCUS.strip * RATIO + FOCUS.stripGap),
        scale: FOCUS.strip / PAPER.width, opacity: compact ? 0 : 1, layer: 1,
      })
    }
  })
  library.documents.forEach(({ path }, index) => poses.set(path, {
    x: row(library.documents.length, PACKAGE.trayWidth, PACKAGE.trayPaperGap, screen)(index), y: screen.height, scale: PACKAGE.trayWidth / PAPER.width, ...HIDDEN,
  }))
}

/** The newest piece of evidence for each different answer. */
export const evidenceFor = (candidates: readonly Candidate[]) =>
  candidates.flatMap(({ value, evidence }) => {
    const [newest] = [...evidence].sort((a, b) => (b.documentDate ?? '').localeCompare(a.documentDate ?? ''))
    return newest ? [{ value, ...newest }] : []
  })

export const compareColumns = (count: number, screen: Size): { width: number; x: (index: number) => number } => {
  const width = Math.min(COMPARE.maxWidth, (screen.width - 2 * sideOf(screen) - (count - 1) * COMPARE.gap) / Math.max(count, 1))
  return { width, x: row(count, width, COMPARE.gap, screen) }
}

const layCompare = ({ screen, library, candidates }: Scene, poses: Map<string, Pose>): void => {
  const shown = evidenceFor(candidates)
  const { width, x } = compareColumns(shown.length, screen)
  const scale = width / PAPER.width
  const top = FRAME.top + COMPARE.heading
  const stage = screen.height - top - FRAME.bottom
  library.forms.forEach(({ path }, index) => poses.set(path, {
    x: row(library.forms.length, PACKAGE.trayWidth, PACKAGE.gap, screen)(index), y: -PACKAGE.trayWidth * RATIO * 2, scale: PACKAGE.trayWidth / PAPER.width, ...HIDDEN,
  }))
  library.documents.forEach(({ id, path }, index) => {
    const column = shown.findIndex(({ documentId }) => documentId === id)
    const rect = shown[column]?.rect
    if (!rect) {
      poses.set(path, {
        x: row(library.documents.length, PACKAGE.trayWidth, PACKAGE.trayPaperGap, screen)(index), y: screen.height, scale: PACKAGE.trayWidth / PAPER.width, ...HIDDEN,
      })
      return
    }
    const y = top + clamp(stage * COMPARE.evidenceAt - rect.y * scale, stage - width * RATIO, 0)
    poses.set(path, { x: x(column), y, scale, opacity: 1, layer: 1 })
  })
}

const LAYOUTS: Record<View['mode'], (scene: Scene, poses: Map<string, Pose>) => void> = {
  package: layPackage, focus: layFocus, compare: layCompare,
}

export const layOut = (scene: Scene): Map<string, Pose> => {
  const poses = new Map<string, Pose>()
  LAYOUTS[scene.view.mode](scene, poses)
  return poses
}

export const pointOn = (pose: Pose, rect: Rect): Point => ({
  x: pose.x + (rect.x + rect.width / 2) * pose.scale,
  y: pose.y + (rect.y + rect.height / 2) * pose.scale,
})

/** The middle of the lower edge, where a thread ties on without covering the text. */
export const footOf = (pose: Pose, rect: Rect): Point => ({ ...pointOn(pose, rect), y: pose.y + (rect.y + rect.height) * pose.scale })

/** The right edge, where a lock closes without covering the text. */
export const edgeOf = (pose: Pose, rect: Rect): Point => ({ ...pointOn(pose, rect), x: pose.x + (rect.x + rect.width) * pose.scale })
