import type { Field, Graph } from '../../shared/contracts/document.ts'
import type { SessionState } from '../../shared/contracts/session.ts'
import type { KeptField } from '../../shared/contracts/change.ts'
import { valueOf } from '../../shared/graph/changes.ts'

export type Mark =
  | { kind: 'plain' }
  | { kind: 'changing'; to: string; order: number }
  | { kind: 'staying'; reason: KeptField['reason'] }
  | { kind: 'hidden' }

export type Box = { field: Field; value: string; state: ReturnType<typeof valueOf>['state']; mark: Mark }

const PLAIN: Mark = { kind: 'plain' }

/** What to draw in every box, given what is written and what is waiting for a yes. */
export const boxesOf = (graph: Graph, { workspace, preview, share }: SessionState): Box[] => {
  const marks = new Map<string, Mark>()
  preview?.changes.forEach(({ fieldId, to }, order) => marks.set(fieldId, { kind: 'changing', to: to.value, order }))
  preview?.kept.forEach(({ fieldId, reason }) => marks.set(fieldId, { kind: 'staying', reason }))
  share?.hiddenFieldIds.forEach((fieldId) => marks.set(fieldId, { kind: 'hidden' }))
  return graph.fields.map((field) => ({ field, ...valueOf(workspace, field.id), mark: marks.get(field.id) ?? PLAIN }))
}

export const countBoxes = (boxes: readonly Box[], state: Box['state']): number => boxes.filter((box) => box.state === state).length
