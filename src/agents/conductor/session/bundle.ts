import { zipSync } from 'fflate'
import { completedPath } from '../../../shared/utils/files.ts'
import type { Graph, Workspace } from '../../../shared/contracts/document.ts'
import { valueOf } from '../../../shared/graph/changes.ts'
import { EXTENSIONS } from '../../../shared/constants/paths.ts'
import type { FileStore } from '../../../platform/store/types.ts'

/** PDFs are compressed already. */
const STORED = { level: 0 } as const

/** Every form as it is on screen, in one file. A form without a single answer is the blank one. */
export const bundleForms = async (store: FileStore, { forms, fields }: Graph, workspace: Workspace): Promise<Uint8Array | null> => {
  const files = await Promise.all(forms.map(async (form): Promise<Record<string, Uint8Array>> => {
    const isFilled = fields.some((field) => field.formId === form.id && valueOf(workspace, field.id).value !== '')
    const bytes = await store.read(isFilled ? completedPath(form) : form.path)
    return bytes ? { [`${form.id}${EXTENSIONS.pdf}`]: bytes } : {}
  }))
  const all = Object.assign({}, ...files) as Record<string, Uint8Array>
  return Object.keys(all).length === 0 ? null : zipSync(all, STORED)
}
