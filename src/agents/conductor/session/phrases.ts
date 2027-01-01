import { CATEGORY_BY_ATTRIBUTE, MANUAL_ATTRIBUTES, SENSITIVE_CATEGORIES } from '../../../shared/constants/domain.ts'
import type { ChangeSet, KeptField, Question } from '../../../shared/contracts/change.ts'
import type { Field, Graph, Workspace } from '../../../shared/contracts/document.ts'
import type { Language } from '../../../shared/contracts/session.ts'
import type { SharePlan } from '../../../shared/contracts/share.ts'
import { valueOf } from '../../../shared/graph/changes.ts'
import { COPY, type Copy } from '../copy/index.ts'
import { spokenValue } from './spoken.ts'

const EXAMPLE_COUNT = 3
const LABEL_ASIDE = /[,(]/

export const findField = (graph: Graph, id: string | undefined): Field | undefined => graph.fields.find((field) => field.id === id)
export const formTitle = (graph: Graph, id: string | undefined): string => graph.forms.find((form) => form.id === id)?.title ?? ''

export const countChanges = (graph: Graph, { changes }: ChangeSet): { changes: number; forms: number } => ({
  changes: changes.length,
  forms: new Set(changes.map(({ fieldId }) => findField(graph, fieldId)?.formId)).size,
})

export const fieldsByHand = (graph: Graph): Field[] => graph.fields.filter((field) => MANUAL_ATTRIBUTES.includes(field.attribute))

export const countFilled = (graph: Graph, workspace: Workspace): number =>
  graph.fields.filter((field) => valueOf(workspace, field.id).state === 'filled').length

/** Sums, and boxes that may not apply. */
export const countEmpty = (graph: Graph, workspace: Workspace): number =>
  graph.fields.filter((field) => valueOf(workspace, field.id).state === 'empty').length

const KEPT_LINES: Record<KeptField['reason'], (copy: Copy) => (count: number) => string> = {
  purpose: (copy) => copy.keptPurpose,
  entity: (copy) => copy.keptPurpose,
  form: (copy) => copy.keptPurpose,
  variant: (copy) => copy.keptVariant,
  final: (copy) => copy.keptFinal,
}

/** One sentence for each way of explaining why similar boxes stay as they are. */
export const describeKept = (copy: Copy, kept: readonly KeptField[]): string[] => {
  const counts = new Map<(count: number) => string, number>()
  for (const { reason } of kept) {
    const line = KEPT_LINES[reason](copy)
    counts.set(line, (counts.get(line) ?? 0) + 1)
  }
  return [...counts].map(([line, count]) => line(count))
}

export const describeQuestion = (language: Language, graph: Graph, question: Question): string => {
  const copy = COPY[language]
  const field = findField(graph, question.fieldIds[0])
  const newest = question.candidates[0]
  if (question.kind === 'missing' || !field || !newest) return copy.missing(field?.label ?? '', formTitle(graph, field?.formId))
  const named = copy.attribute[field.attribute]
  const value = spokenValue(newest.value, field.attribute, language)
  // Only a few things have a spoken name, such as "phone numbers for the father". For the rest the words on the form are used.
  const who = named && field.entity !== 'other' ? copy.entity[field.entity] : field.label
  return copy.conflict(who, (named ?? copy.something).many, question.candidates.length, value, newest.evidence[0]?.documentName ?? '')
}

/** "Phone of guardian (father)" is said as "phone of guardian". */
const shortLabel = (label: string): string => (label.split(LABEL_ASIDE)[0] ?? label).trim().toLowerCase()

export const describeSharePlan = (copy: Copy, graph: Graph, { recipient, formIds, hiddenFieldIds }: SharePlan): string => {
  const hidden = hiddenFieldIds.map((id) => findField(graph, id)).filter((field) => field !== undefined)
  const isSensitive = (field: Field): boolean => SENSITIVE_CATEGORIES.includes(CATEGORY_BY_ATTRIBUTE[field.attribute])
  const mostSensitiveFirst = hidden.toSorted((a, b) => Number(isSensitive(b)) - Number(isSensitive(a)))
  const labels = [...new Set(mostSensitiveFirst.map((field) => shortLabel(field.label)))]
  return copy.sharePreview({
    recipient, forms: formIds.map((id) => formTitle(graph, id)), everyForm: formIds.length === graph.forms.length,
    hidden: hiddenFieldIds.length, examples: labels.slice(0, EXAMPLE_COUNT),
  })
}
