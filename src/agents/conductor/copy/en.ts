import { sentences } from './join.ts'
import type { Copy } from './types.ts'

const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`

const byHands = (count: number): string => (count === 1 ? '1 signature or date is' : `${count} signatures and dates are`)

const list = new Intl.ListFormat('en')
const join = (items: string[]): string => list.format(items)

export const en: Copy = {
  entity: {
    applicant: 'you', coApplicant: 'the co-applicant', spouse: 'your spouse', child: 'your child', emergencyContact: 'your emergency contact', reference: 'your reference',
    employer: 'the employer', landlord: 'the landlord', company: 'the company',
    student: 'your child', father: 'the father', mother: 'the mother', grandfather: 'the grandfather', grandmother: 'the grandmother',
    household: 'your home', doctor: 'the doctor', school: 'the school', bank: 'the bank', other: 'this',
  },
  attribute: {
    phone: { one: 'phone number', many: 'phone numbers' }, email: { one: 'email address', many: 'email addresses' },
    address: { one: 'address', many: 'addresses' }, fullName: { one: 'name', many: 'names' }, dateOfBirth: { one: 'date of birth', many: 'dates of birth' },
  },
  something: { one: 'detail', many: 'answers' },
  join,
  reading: 'On it. I am reading your documents now.',
  completed: ({ filled, total, byHand, empty, leftOut, questions }) => sentences(
    `${filled} of ${total} boxes are filled.`,
    byHand > 0 && `${byHand} ${byHand === 1 ? 'is a signature or date' : 'are signatures and dates'}, which only you can do.`,
    empty > 0 && `I left ${plural(empty, 'box', 'boxes')} empty, because they are sums or may not apply to you.`,
    leftOut > 0 && `I also leave ${plural(leftOut, 'tick box or list', 'tick boxes and lists')} to you.`,
    questions === 0 ? 'I have no questions.' : `I have ${plural(questions, 'question')}.`,
  ),
  conflict: (who, what, count, value, document) =>
    `I found ${count} different ${what} for ${who}. The newest is ${value}, from the ${document}. Should I use that?`,
  missing: (label, form) => `What should I write for ${label}, on the ${form}?`,
  answered: (count) => `Done, in ${plural(count, 'box', 'boxes')}.`,
  wrote: (value, count) => `I wrote ${value}, in ${plural(count, 'box', 'boxes')}.`,
  allAnswered: (skipped, byHand) => sentences(
    'That was my last question.',
    skipped > 0 && `You skipped ${skipped}, so ask me what is left when you are ready.`,
    byHand > 0 && `${skipped > 0 ? 'Then only' : 'Only'} ${byHands(byHand)} left for you.`,
  ),
  preview: ({ changes, forms }) => `${plural(changes, 'box', 'boxes')} on ${plural(forms, 'form')} will change.`,
  keptPurpose: (count) => `${plural(count, 'similar box', 'similar boxes')} will stay, as you asked.`,
  keptVariant: (count) => `${plural(count, 'box asks', 'boxes ask')} for the permanent address, so I would leave ${count === 1 ? 'that' : 'those'} alone.`,
  keptFinal: (count) => `${plural(count, 'box is', 'boxes are')} on a finished form, so I will not touch ${count === 1 ? 'it' : 'them'}.`,
  keptOther: (count) => `${plural(count, 'other')} will stay as they are.`,
  shallI: 'Shall I go ahead?',
  alreadySo: 'Your forms already say that, so there is nothing to change.',
  leftAlone: 'Okay, I left everything as it was.',
  changed: (count) => `${plural(count, 'box', 'boxes')} changed.`,
  notSaved: 'That could not be saved in Box, so I put the old values back.',
  undone: (count) => `Undone. ${plural(count, 'box is', 'boxes are')} back to how ${count === 1 ? 'it was' : 'they were'}.`,
  redone: (count) => `Applied again, in ${plural(count, 'box', 'boxes')}.`,
  nothingToUndo: 'There is nothing to undo.',
  allUndone: 'Undone, all the way back. Every form is blank again. Say "fill my forms", or "redo everything" to bring it all back.',
  shallIClear: 'Should I clear every answer?',
  clearing: 'Okay, clearing everything.',
  startedOver: 'Every form is blank. Say "fill my forms" when you are ready.',
  alreadyBlank: 'Your forms are blank. Say "fill my forms" to begin.',
  youCanSay: 'Sorry, I still did not get that. You can say "undo that", "undo everything", "start over", or "what is left".',
  typeIt: 'Sorry, I still did not get that. You can spell it, type it below, or say "skip".',
  nothingToRedo: 'There is nothing to redo.',
  skipped: 'Okay, I left that one empty.',
  cancelled: 'Okay, I changed nothing.',
  nothingPending: 'I am not waiting for an answer right now. What would you like to do?',
  arrived: (documents, { changes, forms }) =>
    `A new ${join(documents)} ${documents.length === 1 ? 'has' : 'have'} arrived. ${plural(changes, 'box', 'boxes')} on ${plural(forms, 'form')} would change.`,
  showing: (what) => `Here is ${what}.`,
  signature: (who) => (who === null ? 'This is where you sign.' : `This is where ${who} signs.`),
  evidence: (count) => (count === 1 ? 'This is where it comes from.' : `Here are the ${count} documents, side by side.`),
  overview: 'Here are all your forms.',
  remaining: (questions, byHand, forms) =>
    sentences(
      questions > 0 && `I still have ${plural(questions, 'question')}.`,
      byHand > 0 && `${byHands(byHand)} left, on ${plural(forms, 'form')}.`,
      questions === 0 && byHand === 0 && 'Nothing is left. Every box is filled.',
    ),
  sharePreview: ({ recipient, forms, everyForm, hidden, examples }) => {
    const sent = everyForm ? `all ${forms.length} forms` : `only the ${join(forms)}`
    const blacked = hidden === 0 ? '' : `, with ${plural(hidden, 'box', 'boxes')} blacked out${hidden > examples.length ? ', such as' : ':'} ${join(examples)}`
    return `For the ${recipient}, I would copy ${sent}${blacked}. Shall I make it?`
  },
  shareNothing: (recipient) => `I found nothing the ${recipient} would need. Which form should I copy?`,
  shareReady: (recipient) => `The copy for the ${recipient} is in Box. I opened it again to check, and the hidden text is really gone.`,
  shareBlocked: 'I stopped that copy, because hidden text could still be read in it. Nothing was saved.',
  finalised: (form) => `The ${form} is marked as finished. I will not change it any more.`,
  reopened: (form) => `The ${form} is a draft again.`,
  startFirst: 'I have not read your documents yet. Say: complete my forms.',
  notHeard: 'Sorry, I did not catch that.',
  rate: 'Okay, like this.',
  backTo: 'Back to my question.',
  outOfUsage: (when) => sentences('Claude has used up its limit for now, so I cannot read or think.', when ? `It comes back ${when}.` : 'Please try again in a little while.', 'I changed nothing.'),
  outOfMoney: 'VoiceDeck has used up its budget for now, so I cannot understand new sentences. Everything on the forms is still here to look at.',
  failed: 'Something went wrong, and I changed nothing. Please try again.',
}
