import { READ_FORM } from '../../src/agents/analyst/prompts/read-form.ts'
import { PLAN_SHARE } from '../../src/agents/analyst/prompts/plan-share.ts'
import { READ_SOURCE } from '../../src/agents/analyst/prompts/read-source.ts'
import type { Llm } from '../../src/platform/llm/index.ts'
import { FORMS } from '../../src/samples/data/forms.ts'
import { SOURCES, UPDATED_ADDRESS_PROOF } from '../../src/samples/data/sources.ts'

const readSource = (prompt: string): unknown => {
  const lines = prompt.split('\n').slice(2).map((line) => line.replace(/^\d+: /, ''))
  const id = /File: (.+)\.pdf/.exec(prompt)?.[1]
  const spec = [...SOURCES, UPDATED_ADDRESS_PROOF].filter((item) => item.id === id).find((item) => prompt.includes(item.date))
  if (!spec) throw new Error(`No sample for ${id}`)
  const facts = spec.sections.flatMap((section) => section.rows).flatMap((row) => row.truth
    ? [{ ...row.truth, value: row.value, line: lines.indexOf(`${row.label}  |  ${row.value}`) }]
    : [])
  return { title: spec.title, date: spec.date, facts }
}

const readForm = (prompt: string): unknown => {
  const spec = FORMS.find((form) => prompt.startsWith(`Form: ${form.title}\n`))
  if (!spec) throw new Error('Unknown form')
  const truths = spec.sections.flatMap((section) => section.fields.map((field) => ({ ...field, section: section.title })))
  const fields = prompt.split('\n').slice(2).map((line) => {
    const [name = '', section = '', label = ''] = line.split(' | ')
    const match = truths.find((item) => label === `label: ${item.label}` && section === `section: ${item.section}`)
    if (!match) throw new Error(`Label was not read properly: ${line}`)
    return { name, ...match.truth }
  })
  return { fields }
}

const planShare = (prompt: string): unknown => ({
  keep: prompt.split('\n').slice(3).filter((line) => !/\| (medical|financial) \|/.test(line)).map((line) => line.split(' | ')[0]),
})

const ANSWERS = new Map<string, (prompt: string) => unknown>([
  [READ_SOURCE, readSource],
  [READ_FORM, readForm],
  [PLAN_SHARE, planShare],
])

/** Answers like a model that is always right, so tests check our code and not the model. */
export const gradedLlm: Llm = {
  ask: async ({ system, prompt, schema }) => schema.parse([...ANSWERS].find(([opening]) => system.startsWith(opening))?.[1](prompt)),
}
