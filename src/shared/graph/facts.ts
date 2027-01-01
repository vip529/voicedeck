import type { Candidate, Evidence, Fact, FactKey, Graph, Workspace } from '../contracts/document.ts'
import type { Question } from '../contracts/change.ts'
import { MANUAL_ATTRIBUTES } from '../constants/domain.ts'
import { factId, isPartOfName, sameValue } from '../utils/facts.ts'

export type Finding = FactKey & { value: string; evidence: Evidence }

const newestDate = (candidate: Candidate): string =>
  candidate.evidence.map((item) => item.documentDate ?? '').sort().at(-1) ?? ''

/** Newest first, so the first candidate is always the one to suggest. */
const byDate = (a: Candidate, b: Candidate): number => newestDate(b).localeCompare(newestDate(a))

/** "Aarav" and "Aarav Sharma" are one name written twice, not two different answers. */
const foldShortNames = (fact: Fact): Fact => {
  if (fact.attribute !== 'fullName') return fact
  const candidates = fact.candidates.map(({ value, evidence }) => ({ value, evidence: [...evidence] }))
  const longerThan = (short: Candidate): Candidate | undefined => candidates.find((other) => isPartOfName(short.value, other.value))
  for (const short of candidates) longerThan(short)?.evidence.push(...short.evidence)
  return { ...fact, candidates: candidates.filter((candidate) => !longerThan(candidate)).sort(byDate) }
}

export const mergeFindings = (findings: readonly Finding[]): Fact[] => {
  const facts = new Map<string, Fact>()
  for (const { value, evidence, ...key } of findings) {
    const id = factId(key)
    const fact: Fact = facts.get(id) ?? { id, ...key, candidates: [] }
    const match = fact.candidates.find((candidate) => sameValue(candidate.value, value))
    if (match) match.evidence.push(evidence)
    else fact.candidates.push({ value, evidence: [evidence] })
    fact.candidates.sort(byDate)
    facts.set(id, fact)
  }
  return [...facts.values()].map(foldShortNames)
}

export const findingsOf = (facts: readonly Fact[]): Finding[] =>
  facts.flatMap(({ entity, attribute, variant, detail, candidates }) =>
    candidates.flatMap(({ value, evidence }) => evidence.map((item) => ({ entity, attribute, variant, detail, value, evidence: item }))))

/** The agreed value: what the user decided, or the only value the documents give. */
export const settledValue = (fact: Fact | undefined, id: string, workspace: Workspace): string | null => {
  const decided = workspace.facts[id]
  if (decided !== undefined) return decided
  return fact?.candidates.length === 1 ? fact.candidates[0]?.value ?? null : null
}

export const openQuestions = (graph: Graph, workspace: Workspace): Question[] => {
  const facts = new Map(graph.facts.map((fact) => [fact.id, fact]))
  const questions = new Map<string, Question>()
  for (const field of graph.fields) {
    if (MANUAL_ATTRIBUTES.includes(field.attribute) || field.need === 'person' || settledValue(facts.get(field.factId), field.factId, workspace) !== null) continue
    const candidates = facts.get(field.factId)?.candidates ?? []
    if (candidates.length === 0 && field.need !== 'ask') continue
    const question = questions.get(field.factId) ?? {
      id: field.factId, kind: candidates.length > 1 ? 'conflict' as const : 'missing' as const, factId: field.factId,
      fieldIds: [], candidates, suggestion: candidates[0]?.value ?? null,
    }
    question.fieldIds.push(field.id)
    questions.set(field.factId, question)
  }
  return [...questions.values()].sort((a, b) => a.kind.localeCompare(b.kind))
}

/** Blank forms raise no questions. Those come once the forms have been filled. */
export const questionsNow = (graph: Graph, workspace: Workspace): Question[] =>
  workspace.undo.length === 0 ? [] : openQuestions(graph, workspace)

type Listed = readonly { path: string; sha: string }[]

/** Leaves out what belongs to a file that is gone. A replaced form is a different form, but a replaced document counts until it is read again. */
export const onlyPresent = (graph: Graph, library: { forms: Listed; documents: Listed }): Graph => {
  const forms = graph.forms.filter((form) => library.forms.some(({ path, sha }) => path === form.path && sha === form.sha))
  const sources = graph.sources.filter((source) => library.documents.some(({ path }) => path === source.path))
  if (forms.length === graph.forms.length && sources.length === graph.sources.length) return graph
  const formIds = new Set(forms.map(({ id }) => id))
  const sourceIds = new Set(sources.map(({ id }) => id))
  return {
    forms, sources,
    fields: graph.fields.filter(({ formId }) => formIds.has(formId)),
    facts: mergeFindings(findingsOf(graph.facts).filter(({ evidence }) => sourceIds.has(evidence.documentId))),
  }
}
