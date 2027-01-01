import { createAnalyst } from '../src/agents/analyst/handlers.ts'
import { loadConfig } from '../src/platform/config.ts'
import { createLlm } from '../src/platform/llm/index.ts'
import { loadGraph } from '../src/platform/store/state.ts'
import { PACKAGES } from '../src/shared/constants/packages.ts'
import type { Graph } from '../src/shared/contracts/document.ts'
import { createWorld, quiet } from './support/world.ts'

/** Compares the real model with the right answers for the samples. Costs model time, so it is not part of the tests. */
const { store } = await createWorld()
const read = async (llm: Parameters<typeof createAnalyst>[0]['llm']): Promise<Graph> => {
  await createAnalyst({ store, llm, about: PACKAGES.school.about }).complete({}, quiet)
  return loadGraph(store)
}
const real = await read(await createLlm(loadConfig()))
const { store: answers, analyst } = await createWorld()
await analyst.complete({}, quiet)
const right = await loadGraph(answers)

const meaning = ({ factId, purpose }: Graph['fields'][number]): string => `${factId} (${purpose})`
const boxes = right.fields.flatMap((field) => {
  const got = real.fields.find(({ id }) => id === field.id)
  return got && meaning(got) === meaning(field) ? [] : [`${field.id} ${field.label}: ${got ? meaning(got) : 'nothing'}, should be ${meaning(field)}`]
})
const values = ({ facts }: Graph): Map<string, string> => new Map(facts.map(({ id, candidates }) => [id, candidates.map(({ value }) => value).join(' / ')]))
const got = values(real)
const wanted = values(right)
const facts = [...new Set([...got.keys(), ...wanted.keys()])].filter((id) => got.get(id) !== wanted.get(id)).map((id) => `${id}: ${got.get(id)}, should be ${wanted.get(id)}`)
console.log([`${right.fields.length - boxes.length} of ${right.fields.length} boxes understood`, ...boxes, `${facts.length} facts differ`, ...facts].join('\n'))
