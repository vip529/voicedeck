import { EMERGENCY_NOTE } from '../../../shared/constants/domain.ts'
import type { Fact, FactKey, Field, Graph } from '../../../shared/contracts/document.ts'
import { factId, isPartOfName, sameValue } from '../../../shared/utils/facts.ts'

const { entity: EMERGENCY } = EMERGENCY_NOTE

/** Everyone in the documents who could be meant by a name such as "Anita". */
const peopleCalled = (name: string, facts: readonly Fact[]): Fact[] =>
  facts.filter(({ entity, attribute, candidates }) => entity !== EMERGENCY && attribute === 'fullName'
    && candidates.some(({ value }) => sameValue(name, value) || isPartOfName(name, value)))

/** "If anything happens, call Anita" says who, and another line has her number. This brings the two together, unless two people share the name. */
export const settleEmergencyContact = (graph: Graph): Graph => {
  const known = new Set(graph.facts.map(({ id }) => id))
  const names = graph.facts.find(({ id }) => id === factId(EMERGENCY_NOTE))?.candidates ?? []
  const people = names.length === 1 ? peopleCalled(names[0]?.value ?? '', graph.facts) : []
  if (new Set(people.flatMap(({ candidates }) => candidates.map(({ value }) => value))).size !== 1) return graph

  const answerFor = ({ attribute }: Field): FactKey | undefined =>
    people.map(({ entity, detail }) => ({ entity, attribute, variant: 'none' as const, detail })).find((key) => known.has(factId(key)))
  const settle = (field: Field): Field => {
    const answer = field.entity === EMERGENCY && !known.has(field.factId) ? answerFor(field) : undefined
    return answer ? { ...field, ...answer, factId: factId(answer) } : field
  }
  return { ...graph, fields: graph.fields.map(settle) }
}
