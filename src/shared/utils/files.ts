import { EXTENSIONS, FOLDERS } from '../constants/paths.ts'

/** A document is known by its file name without the ending, so a replaced file keeps its identity. */
export const idFromName = (name: string): string => (name.endsWith(EXTENSIONS.pdf) ? name.slice(0, -EXTENSIONS.pdf.length) : name)

/** Where the filled copy of a form is kept. */
export const completedPath = ({ id }: { id: string }): string => `${FOLDERS.completed}/${id}${EXTENSIONS.pdf}`

export const historyPath = (changeSetId: string): string => `${FOLDERS.history}/${changeSetId}${EXTENSIONS.json}`

/** Anything that could mean a folder is taken out of a name that came from outside. */
export const toFileName = (name: string): string => {
  const plain = idFromName(name.replace(/\.pdf$/i, EXTENSIONS.pdf)).replace(/[^\p{L}\p{M}\p{N} ._()-]+/gu, ' ').replace(/^[. ]+|[. ]+$/g, '')
  return `${plain || 'file'}${EXTENSIONS.pdf}`
}
