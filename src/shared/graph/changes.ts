import type { ChangeRequest, ChangeSet, FieldChange, KeptField } from '../contracts/change.ts'
import type { Field, FieldValue, Graph, Variant, Workspace } from '../contracts/document.ts'
import { MANUAL_ATTRIBUTES } from '../constants/domain.ts'
import { partOf } from '../utils/parts.ts'
import { detailOf, factId, sameValue } from '../utils/facts.ts'
import { settledValue } from './facts.ts'

export const BLANK: FieldValue = { value: '', state: 'empty' }

export const valueOf = (workspace: Workspace, fieldId: string): FieldValue => workspace.values[fieldId] ?? BLANK

const isFinal = (workspace: Workspace, field: Field): boolean => workspace.status[field.formId] === 'final'

/** The value as this one box takes it. A box for a part that does not exist stays empty. */
const written = (field: Field, value: string): FieldValue => {
  const part = partOf(value, field.part)
  return part === '' ? BLANK : { value: part, state: 'filled' }
}

const differs = ({ from, to }: FieldChange): boolean => from.value !== to.value || from.state !== to.state

/** Fills every field it is sure about. Conflicts and gaps are marked, never guessed. */
export const planCompletion = (id: string, graph: Graph, workspace: Workspace): ChangeSet => {
  const facts = new Map(graph.facts.map((fact) => [fact.id, fact]))
  const target = (field: Field): FieldValue => {
    if (MANUAL_ATTRIBUTES.includes(field.attribute)) return { value: '', state: 'manual' }
    if (field.need === 'calculated') return BLANK
    const fact = facts.get(field.factId)
    const value = settledValue(fact, field.factId, workspace)
    if (value !== null) return written(field, value)
    if ((fact?.candidates.length ?? 0) > 1) return { value: '', state: 'uncertain' }
    return field.need === 'ask' ? { value: '', state: 'missing' } : BLANK
  }
  const changes = graph.fields
    .filter((field) => !isFinal(workspace, field) && valueOf(workspace, field.id).state !== 'filled')
    .map((field) => ({ fieldId: field.id, from: valueOf(workspace, field.id), to: target(field) }))
    .filter(differs)
  return { id, reason: 'complete', value: null, changes, kept: [], facts: [] }
}

export const planAnswer = (id: string, graph: Graph, workspace: Workspace, answered: string, value: string): ChangeSet => ({
  id,
  reason: 'answer',
  value,
  changes: graph.fields
    .filter((field) => field.factId === answered && field.need !== 'calculated' && !isFinal(workspace, field))
    .map((field) => ({ fieldId: field.id, from: valueOf(workspace, field.id), to: written(field, value) }))
    .filter(differs),
  kept: [],
  facts: [{ factId: answered, from: workspace.facts[answered] ?? null, to: value }],
})

const chooseVariant = (related: readonly Field[], asked: Variant | null): Variant => {
  if (asked) return asked
  return related.some((field) => field.variant === 'current') ? 'current' : related[0]?.variant ?? 'none'
}

/** "Change it everywhere, except ...": finds every related field and says why each one changes or stays. */
export const planChange = (id: string, graph: Graph, workspace: Workspace, request: ChangeRequest): ChangeSet => {
  const { target, value } = request
  const sameAttribute = graph.fields.filter((field) => field.need !== 'calculated' && field.attribute === target.attribute && detailOf(field) === detailOf(target))
  const related = sameAttribute.filter((field) => field.entity === target.entity)
  const variant = chooseVariant(related, target.variant)

  const reasonToKeep = (field: Field): KeptField['reason'] | null => {
    if (request.exceptPurposes.includes(field.purpose)) return 'purpose'
    if (field.variant !== variant && !request.everyVariant) return 'variant'
    if (request.exceptForms.includes(field.formId)) return 'form'
    if (request.onlyForms.length > 0 && !request.onlyForms.includes(field.formId)) return 'form'
    return isFinal(workspace, field) ? 'final' : null
  }

  const changes: FieldChange[] = []
  const kept: KeptField[] = sameAttribute
    .filter((field) => field.entity !== target.entity && request.exceptEntities.includes(field.entity))
    .map((field) => ({ fieldId: field.id, reason: 'entity' }))
  for (const field of related) {
    const reason = reasonToKeep(field)
    if (reason) {
      kept.push({ fieldId: field.id, reason })
      continue
    }
    const from = valueOf(workspace, field.id)
    const to = written(field, value)
    if (from.state !== to.state || !sameValue(from.value, to.value)) changes.push({ fieldId: field.id, from, to })
  }
  const changed = factId({ ...target, variant })
  const facts = changes.length > 0 ? [{ factId: changed, from: workspace.facts[changed] ?? null, to: value }] : []
  return { id, reason: 'change', value, changes, kept, facts }
}

export const invert = (changeSet: ChangeSet): ChangeSet => ({
  ...changeSet,
  reason: 'undo',
  changes: changeSet.changes.map(({ fieldId, from, to }) => ({ fieldId, from: to, to: from })),
  facts: changeSet.facts.map(({ factId: id, from, to }) => ({ factId: id, from: to, to: from })),
})

export const applyChanges = (workspace: Workspace, changeSet: ChangeSet): Workspace => {
  const facts = { ...workspace.facts }
  for (const { factId: id, to } of changeSet.facts) {
    if (to === null) Reflect.deleteProperty(facts, id)
    else facts[id] = to
  }
  return {
    ...workspace,
    revision: workspace.revision + 1,
    values: { ...workspace.values, ...Object.fromEntries(changeSet.changes.map(({ fieldId, to }) => [fieldId, to])) },
    facts,
  }
}

/** The three ways to move through history. The Conductor shows the outcome, and the Editor makes it last. */
export const MOVES = {
  apply: (workspace: Workspace, changeSet: ChangeSet): Workspace =>
    ({ ...applyChanges(workspace, changeSet), undo: [...workspace.undo, changeSet.id], redo: [] }),
  undo: (workspace: Workspace, changeSet: ChangeSet): Workspace =>
    ({ ...applyChanges(workspace, invert(changeSet)), undo: workspace.undo.slice(0, -1), redo: [...workspace.redo, changeSet.id] }),
  redo: (workspace: Workspace, changeSet: ChangeSet): Workspace =>
    ({ ...applyChanges(workspace, changeSet), undo: [...workspace.undo, changeSet.id], redo: workspace.redo.slice(0, -1) }),
} as const

export type Move = keyof typeof MOVES
