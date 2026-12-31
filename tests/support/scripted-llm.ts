import { INTERPRET, type Interpretation } from '../../src/agents/conductor/prompts/command.ts'
import type { Llm } from '../../src/platform/llm/index.ts'
import { gradedLlm } from './graded-llm.ts'

export const SAY = {
  complete: 'Complete all five forms using my existing documents. Ask me only what you do not know.',
  evidence: 'Show me both.',
  busStop: 'HSR Layout Sector 2, opposite the park',
  phone: 'Change my phone number everywhere to 90000 77123, but not where I am an emergency contact.',
  share: 'Make a copy for the bus operator without anything medical or financial.',
  hindi: 'Explain to my mother in Hindi what is left.',
} as const

const everything = { exceptPurposes: [], exceptEntities: [], exceptForms: [], onlyForms: [], everyVariant: false }

const COMMANDS: Record<string, Interpretation> = {
  [SAY.complete]: { language: 'en', command: { action: 'complete' } },
  [SAY.evidence]: { language: 'en', command: { action: 'showEvidence', factId: 'grandfather.phone.none' } },
  [SAY.busStop]: { language: 'en', command: { action: 'answer', value: SAY.busStop } },
  [SAY.phone]: {
    language: 'en',
    command: {
      action: 'change',
      request: { target: { entity: 'father', attribute: 'phone', variant: null, detail: '' }, value: '+91 90000 77123', ...everything, exceptPurposes: ['emergency'] },
    },
  },
  [SAY.share]: { language: 'en', command: { action: 'share', recipient: 'bus operator', needs: 'pick up and contact details', formIds: ['transport', 'medical'] } },
  [SAY.hindi]: { language: 'hi', command: { action: 'explain', language: 'hi', wish: 'Explain to my mother what is left' } },
}

const EXPLANATION = {
  steps: [
    { text: 'नमस्ते माँ। पाँचों फ़ॉर्म लगभग भर गए हैं।', fieldId: null },
    { text: 'अब बस पापा के दस्तख़त चाहिए। पहला दस्तख़त यहाँ करना है।', fieldId: null },
    { text: 'फ़ीस आठ जनवरी तक जमा करनी है।', fieldId: null },
  ],
}

/** Understands only the sentences above, so that a whole conversation can be tested without a model. */
export const scriptedLlm: Llm = {
  ask: async (question) => {
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 1_500))
    const { system, prompt, schema } = question
    if (system === INTERPRET) {
      const sentence = /The user said: "(.*)"$/s.exec(prompt)?.[1] ?? ''
      return schema.parse(COMMANDS[sentence] ?? { language: 'en', command: { action: 'clarify', say: 'What would you like to change?' } })
    }
    if (system.startsWith('You explain')) {
      const signature = /^(\S+) \| .*signature.*$/im.exec(prompt)?.[1] ?? null
      return schema.parse({ steps: EXPLANATION.steps.map((step, index) => ({ ...step, fieldId: index === 1 ? signature : null })) })
    }
    return gradedLlm.ask(question)
  },
}
