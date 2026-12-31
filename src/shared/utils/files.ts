import { EXTENSIONS, FOLDERS } from '../constants/paths.ts'

/** A document is known by its file name without the ending, so a replaced file keeps its identity. */
export const idFromName = (name: string): string => (name.endsWith(EXTENSIONS.pdf) ? name.slice(0, -EXTENSIONS.pdf.length) : name)

export const historyPath = (changeSetId: string): string => `${FOLDERS.history}/${changeSetId}${EXTENSIONS.json}`
