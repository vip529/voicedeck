import type { Attribute, Entity } from '../../../shared/contracts/document.ts'

type Counts = { changes: number; forms: number }

/** Every sentence VoiceDeck says without a model. Add a language by adding one file of this shape. */
export type Copy = {
  entity: Record<Entity, string>
  attribute: Partial<Record<Attribute, { one: string; many: string }>>
  join: (items: string[]) => string
  something: { one: string; many: string }
  reading: string
  completed: (filled: number, total: number, byHand: number, questions: number) => string
  conflict: (who: string, what: string, count: number, value: string, document: string) => string
  missing: (label: string, form: string) => string
  answered: (count: number) => string
  allAnswered: (byHand: number) => string
  preview: (counts: Counts) => string
  keptPurpose: (count: number) => string
  keptVariant: (count: number) => string
  keptFinal: (count: number) => string
  keptOther: (count: number) => string
  shallI: string
  alreadySo: string
  leftAlone: string
  changed: (count: number) => string
  notSaved: string
  undone: (count: number) => string
  redone: (count: number) => string
  nothingToUndo: string
  nothingToRedo: string
  cancelled: string
  nothingPending: string
  arrived: (document: string, counts: Counts) => string
  showing: (what: string) => string
  signature: (who: string) => string
  evidence: (count: number) => string
  overview: string
  remaining: (questions: number, byHand: number, forms: number) => string
  sharePreview: (plan: { recipient: string; forms: string[]; everyForm: boolean; hidden: number; examples: string[] }) => string
  shareNothing: (recipient: string) => string
  shareReady: (recipient: string) => string
  shareBlocked: string
  finalised: (form: string) => string
  reopened: (form: string) => string
  startFirst: string
  notHeard: string
  failed: string
  rate: string
  backTo: string
}
