import { FLAT_MOVE } from './sets/flat-move.ts'
import { MOUNTAIN_TREK } from './sets/mountain-trek.ts'
import { NEW_JOB } from './sets/new-job.ts'
import { US_TAX } from './sets/us-tax.ts'
import type { PaperSet } from './types.ts'

/** Papers that have nothing to do with a school, and look nothing like the samples. The blank tax forms are real and public. Every name and number is invented. */
export const PAPER_SETS = { 'flat-move': FLAT_MOVE, 'mountain-trek': MOUNTAIN_TREK, 'new-job': NEW_JOB, 'us-tax': US_TAX } as const satisfies Record<string, PaperSet>

export type PaperSetId = keyof typeof PAPER_SETS
export const PAPER_SET_IDS = Object.keys(PAPER_SETS) as PaperSetId[]
export const isPaperSetId = (id: string | undefined): id is PaperSetId => PAPER_SET_IDS.some((known) => known === id)

export { renderPapers } from './render.ts'
