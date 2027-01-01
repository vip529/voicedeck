import { type Command, describeSituation, INTERPRET, InterpretationSchema } from '../src/agents/conductor/prompts/command.ts'
import { PACKAGES } from '../src/shared/constants/packages.ts'
import { loadConfig } from '../src/platform/config.ts'
import { createLlm } from '../src/platform/llm/index.ts'
import { type Seen, startConversation } from './support/conversation.ts'
import { SAY } from './support/scripted-llm.ts'

type Check = readonly [sentence: string, expected: (command: Command) => boolean]

const TOGETHER = 4
const config = loadConfig()
const is = (...actions: Command['action'][]) => ({ action }: Command): boolean => actions.includes(action)
const FILL = 'Complete all 5 applications using my existing documents. Ask me only what you do not know.'

const atTheStart: readonly Check[] = [
  [FILL, is('complete')],
  [FILL, is('complete')],
  ['Please fill in all of my school forms.', is('complete')],
  ['मेरे सारे फॉर्म भर दो।', is('complete')],
]

const withAQuestion: readonly Check[] = [
  ['Yes. Use that 1.', is('confirm')],
  ['Use the other one, in Whitefield.', (command) => command.action === 'answer' && command.value.includes('Whitefield')],
  ['Why are you unsure about my address?', is('showEvidence')],
  ['Show me both.', is('showEvidence')],
]

const onceFilled: readonly Check[] = [
  ['My phone number is now 9000077123. Change it everywhere, but leave the emergency contact unchanged.', (command) =>
    command.action === 'change' && command.request.target.entity === 'father' && command.request.exceptPurposes.join() === 'emergency'],
  ["Change my phone number to 9000077123 everywhere, but leave my wife's number and the emergency contact alone.", (command) =>
    command.action === 'change' && command.request.target.entity === 'father' && command.request.exceptPurposes.includes('emergency')],
  ['Change my number to 90000.', is('clarify')],
  ['Make a copy for the transport office, without medical or financial details.', is('share')],
  ['Explain to my mother in Hindi what is still left to do.', (command) => command.action === 'explain' && command.language === 'hi'],
  ['पहला signature कहां करना है?', is('showField')],
  ['What is still left to do?', is('remaining')],
  ['The admission form is finished.', is('finalise')],
]

const llm = await createLlm(config)

const run = async (situation: Seen, checks: readonly Check[]): Promise<string[]> => {
  const { graph, state } = situation
  const wrong: string[] = []
  for (let from = 0; from < checks.length; from += TOGETHER) {
    await Promise.all(checks.slice(from, from + TOGETHER).map(async ([sentence, expected]) => {
      const prompt = describeSituation(sentence, { graph, workspace: state.workspace, state, speaker: PACKAGES.school.speaker })
      const { command } = await llm.ask({ system: INTERPRET, prompt, schema: InterpretationSchema, effort: 'fast' })
      if (!expected(command)) wrong.push(`"${sentence}" became ${JSON.stringify(command)}`)
    }))
  }
  return wrong
}

/** Says real sentences to the real model. Costs model time, so it is not part of the tests. */
const { say, now } = await startConversation()
const wrong = await run(now(), atTheStart)
await say(SAY.complete)
wrong.push(...await run(now(), withAQuestion))
await say('yes', 'yes', SAY.busStop)
wrong.push(...await run(now(), onceFilled))
const total = atTheStart.length + withAQuestion.length + onceFilled.length
console.log([`${total - wrong.length} of ${total} sentences understood`, ...wrong].join('\n'))
