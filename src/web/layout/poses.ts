import type { Candidate, Rect } from '../../shared/contracts/document.ts'
import type { Library, View } from '../../shared/contracts/session.ts'
import type { Point, Size } from '../lib/types.ts'
import { COMPACT_WIDTH, COMPARE, FOCUS, FRAME, INDEX, PACKAGE, PAPER } from './constants.ts'

/** The highest and lowest place for the top edge of a page that is taller than the screen. */
type Travel = { low: number; high: number }

/** Where one sheet of paper is, and how much of it is unrolled. The layout is a pure function of the view, and motion does the rest. */
export type Pose = Point & { scale: number; height: number; opacity: number; layer: number; travel?: Travel }

export type Scene = {
  view: View
  screen: Size
  library: Library
  target: Rect | null
  candidates: readonly Candidate[]
  /** The full height of a paper with all its pages, by its path. */
  heightOf: (path: string) => number
}

const RATIO = PAPER.height / PAPER.width
/** Only an open paper shows more than its first page. */
const FIRST_PAGE = { height: PAPER.height } as const
const HIDDEN = { opacity: 0, layer: 0 } as const

const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), Math.max(low, high))
const travelOf = (top: number, stage: number, height: number, edge: number): Travel => {
  const high = top + edge
  return { low: Math.min(top + stage - height - edge, high), high }
}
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
    x: formX(index % columns), y: top + Math.floor(index / columns) * (width * RATIO + PACKAGE.heading), scale: width / PAPER.width, ...FIRST_PAGE, opacity: 1, layer: 1,
  }))
  const trayX = row(documents.length, PACKAGE.trayWidth, PACKAGE.trayPaperGap, screen)
  documents.forEach(({ path }, index) => poses.set(path, {
    x: trayX(index), y: floor, scale: PACKAGE.trayWidth / PAPER.width, ...FIRST_PAGE, opacity: isCompact(screen) ? 0 : 1, layer: 1,
  }))
}

const focusWidth = (screen: Size): number =>
  isCompact(screen) ? screen.width - 2 * FRAME.compactSide : Math.min(FOCUS.maxWidth, screen.width * FOCUS.share)

type IndexRows = { x: number; width: number; height: number; thumb: Size; y: (index: number) => number }

/** The rows line up with the logo on the left, and shrink before they would run off a low screen. */
export const indexRows = (count: number, screen: Size): IndexRows => {
  const stage = screen.height - FRAME.top - FRAME.bottom - 2 * FOCUS.edge
  const height = Math.min(INDEX.rowHeight, stage / Math.max(count, 1) - INDEX.rowGap)
  const thumb = Math.min(INDEX.thumb, (height - INDEX.inset) / RATIO)
  const x = FRAME.side - INDEX.inset
  return {
    x, height, thumb: { width: thumb, height: thumb * RATIO },
    width: Math.min(INDEX.maxWidth, (screen.width - focusWidth(screen)) / 2 - INDEX.gap - x),
    y: (index) => FRAME.top + FOCUS.edge + index * (height + INDEX.rowGap),
  }
}

const layFocus = ({ view, screen, library, target, heightOf }: Scene, poses: Map<string, Pose>): void => {
  if (view.mode !== 'focus') return
  const compact = isCompact(screen)
  const width = focusWidth(screen)
  const scale = width / PAPER.width
  const open = library.forms.find(({ id }) => id === view.formId)
  const height = open ? heightOf(open.path) : PAPER.height
  const stage = screen.height - FRAME.top - FRAME.bottom
  const centre = target ? (target.y + target.height / 2) * scale : 0
  const travel = travelOf(FRAME.top, stage, height * scale, FOCUS.edge)
  const y = clamp(FRAME.top + stage * FOCUS.fieldAt - centre, travel.low, travel.high)
  const x = compact ? FRAME.compactSide : (screen.width - width) / 2
  const rows = indexRows(library.forms.length, screen)
  library.forms.forEach(({ id, path }, index) => {
    if (id === view.formId) poses.set(path, { x, y, scale, height, opacity: 1, layer: 2, travel })
    else {
      poses.set(path, {
        x: rows.x + INDEX.inset, y: rows.y(index) + (rows.height - rows.thumb.height) / 2,
        scale: rows.thumb.width / PAPER.width, ...FIRST_PAGE, opacity: compact ? 0 : 1, layer: 1,
      })
    }
  })
  library.documents.forEach(({ path }, index) => poses.set(path, {
    x: row(library.documents.length, PACKAGE.trayWidth, PACKAGE.trayPaperGap, screen)(index), y: screen.height, scale: PACKAGE.trayWidth / PAPER.width, ...FIRST_PAGE, ...HIDDEN,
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

const layCompare = ({ screen, library, candidates, heightOf }: Scene, poses: Map<string, Pose>): void => {
  const shown = evidenceFor(candidates)
  const { width, x } = compareColumns(shown.length, screen)
  const scale = width / PAPER.width
  const top = FRAME.top + COMPARE.heading
  const stage = screen.height - top - FRAME.bottom
  library.forms.forEach(({ path }, index) => poses.set(path, {
    x: row(library.forms.length, PACKAGE.trayWidth, PACKAGE.gap, screen)(index), y: -PACKAGE.trayWidth * RATIO * 2, scale: PACKAGE.trayWidth / PAPER.width, ...FIRST_PAGE, ...HIDDEN,
  }))
  library.documents.forEach(({ id, path }, index) => {
    const column = shown.findIndex(({ documentId }) => documentId === id)
    const rect = shown[column]?.rect
    if (!rect) {
      poses.set(path, {
        x: row(library.documents.length, PACKAGE.trayWidth, PACKAGE.trayPaperGap, screen)(index), y: screen.height, scale: PACKAGE.trayWidth / PAPER.width, ...FIRST_PAGE, ...HIDDEN,
      })
      return
    }
    const height = heightOf(path)
    const travel = travelOf(top, stage, height * scale, 0)
    const y = clamp(top + stage * COMPARE.evidenceAt - rect.y * scale, travel.low, travel.high)
    poses.set(path, { x: x(column), y, scale, height, opacity: 1, layer: 1, travel })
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

/** How far the open pages can still be moved, up and down. */
export const scrollRange = (poses: ReadonlyMap<string, Pose>): { up: number; down: number } => {
  const open = [...poses.values()].flatMap(({ y, travel }) => (travel ? [{ up: y - travel.high, down: y - travel.low }] : []))
  return { up: Math.min(0, ...open.map(({ up }) => up)), down: Math.max(0, ...open.map(({ down }) => down)) }
}

export const scrollPoses = (poses: ReadonlyMap<string, Pose>, offset: number): Map<string, Pose> =>
  new Map([...poses].map(([path, pose]) => [path, pose.travel ? { ...pose, y: clamp(pose.y - offset, pose.travel.low, pose.travel.high) } : pose]))

/** A box on a page that is still rolled up is shown at the lower edge of the paper. */
const down = ({ y, scale, height }: Pose, distance: number): number => y + Math.min(distance, height) * scale

export const pointOn = (pose: Pose, rect: Rect): Point => ({ x: pose.x + (rect.x + rect.width / 2) * pose.scale, y: down(pose, rect.y + rect.height / 2) })

/** The middle of the lower edge, where a thread ties on without covering the text. */
export const footOf = (pose: Pose, rect: Rect): Point => ({ ...pointOn(pose, rect), y: down(pose, rect.y + rect.height) })

/** The right edge, where a lock closes without covering the text. */
export const edgeOf = (pose: Pose, rect: Rect): Point => ({ ...pointOn(pose, rect), x: pose.x + (rect.x + rect.width) * pose.scale })
