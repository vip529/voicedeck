/** All sizes are CSS pixels. A page is drawn at one pixel per PDF point and then scaled. */
export const PAPER = { width: 595.28, height: 841.89 } as const

export const FRAME = { top: 64, bottom: 232, side: 56, compactSide: 20, compactGap: 16 } as const

export const PACKAGE = { gap: 28, heading: 40, tray: 128, trayGap: 26, trayWidth: 58, trayPaperGap: 46, maxWidth: 300, compactColumns: 3 } as const

export const FOCUS = { maxWidth: 760, share: 0.5, note: 270, noteGap: 40, fieldAt: 0.42, edge: 24 } as const

/** The list of forms beside the open one. */
export const INDEX = { maxWidth: 256, rowHeight: 84, rowGap: 6, thumb: 44, inset: 12, gap: 36 } as const

export const COMPARE = { heading: 132, gap: 36, maxWidth: 720, evidenceAt: 0.36 } as const

/** How far one key press, or one line of a mouse wheel, moves an open page. */
export const SCROLL = { line: 80, page: 420, wheelLine: 32 } as const

/** A longer caption is set smaller, so that it keeps clear of the papers and the buttons. In characters. */
export const LONG_CAPTION = 90

/** Below this width the notes and thumbnails give way to the paper itself. */
export const COMPACT_WIDTH = 900

/** The start screen. */
export const START = {
  maxWidth: 1280, paper: { width: 68, height: 68 * (PAPER.height / PAPER.width) },
} as const
