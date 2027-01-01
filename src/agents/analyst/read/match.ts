import type { z } from 'zod'
import { LOOSE_ENTITIES, MANUAL_ATTRIBUTES } from '../../../shared/constants/domain.ts'
import type { FactKey, Field, Graph } from '../../../shared/contracts/document.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { inParts } from '../../../shared/utils/lists.ts'
import { describeGaps, MATCH, MatchingSchema } from '../prompts/match.ts'

type Answers = z.infer<typeof MatchingSchema>['answers']

const QUESTIONS_AT_ONCE = 24

const isLoose = ({ entity, attribute }: FactKey): boolean => attribute === 'other' || LOOSE_ENTITIES.includes(entity)

/** Forms and documents are read at the same time, so a last look joins what was given two different names. */
export const matchGaps = async (llm: Llm, about: string, graph: Graph): Promise<Graph> => {
  const known = new Map(graph.facts.map((fact) => [fact.id, fact]))
  const open = graph.fields.filter((field) => !known.has(field.factId) && field.need !== 'person' && !MANUAL_ATTRIBUTES.includes(field.attribute))
  if (!open.some(isLoose)) return graph
  const asks = Map.groupBy(open, (field) => field.factId)
  const titles = new Map(graph.forms.map(({ id, title }) => [id, title]))
  const compare = async (part: readonly (readonly Field[])[]): Promise<Answers> => (await llm.ask({
    system: `${MATCH}\n${about}`, schema: MatchingSchema, effort: 'smart',
    prompt: describeGaps(part, graph.facts, (id) => titles.get(id) ?? id),
  })).answers
  const answers = (await Promise.all(inParts([...asks.values()], QUESTIONS_AT_ONCE).map((part) => compare(part).catch((error: unknown) => {
    // Without this step a few more questions are asked, and nothing else is lost.
    console.warn('The gaps could not be compared:', error)
    return []
  })))).flat()
  const meanings = new Map<string, FactKey & { factId: string }>()
  for (const { ask, means } of answers) {
    if (!means || !asks.has(ask) || ask === means || meanings.has(means)) continue
    const fact = known.get(means)
    const other = asks.get(means)?.[0]
    if (fact) meanings.set(ask, { entity: fact.entity, attribute: fact.attribute, variant: fact.variant, detail: fact.detail, factId: fact.id })
    else if (other) meanings.set(ask, { entity: other.entity, attribute: other.attribute, variant: other.variant, detail: other.detail, factId: other.factId })
  }
  // A question may point to another one that was itself answered.
  const settle = (field: Field): Field => {
    const first = meanings.get(field.factId)
    return first ? { ...field, ...first, ...meanings.get(first.factId) } : field
  }
  return { ...graph, fields: graph.fields.map(settle) }
}
