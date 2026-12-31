import type { Copy } from './types.ts'

const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`

const list = new Intl.ListFormat('en')
const join = (items: string[]): string => list.format(items)

export const en: Copy = {
  entity: {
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
  completed: (filled, total, byHand, questions) =>
    `${filled} of ${total} boxes are filled. ${byHand} are signatures and dates, which only you can do. ${questions === 0 ? 'I have no questions.' : `I have ${plural(questions, 'question')}.`}`,
  conflict: (who, what, count, value, document) =>
    `I found ${count} different ${what} for ${who}. The newest is ${value}, from the ${document}. Should I use that?`,
  missing: (label, form) => `What should I write for ${label}, on the ${form}?`,
  answered: (count) => `Done, in ${plural(count, 'box', 'boxes')}.`,
  allAnswered: (byHand) => `That was my last question. Only ${byHand} signatures and dates are left for you.`,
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
  nothingToRedo: 'There is nothing to redo.',
  cancelled: 'Okay, I changed nothing.',
  nothingPending: 'I am not waiting for an answer right now. What would you like to do?',
  arrived: (document, { changes, forms }) =>
    `A new ${document} has arrived. ${plural(changes, 'box', 'boxes')} on ${plural(forms, 'draft')} still ${changes === 1 ? 'shows' : 'show'} the old details.`,
  showing: (what) => `Here is ${what}.`,
  signature: (who) => `This is where ${who} signs.`,
  evidence: (count) => (count === 1 ? 'This is where it comes from.' : `Here are the ${count} documents, side by side.`),
  overview: 'Here are all your forms.',
  remaining: (questions, byHand, forms) =>
    `${questions > 0 ? `I still have ${plural(questions, 'question')}. ` : ''}${byHand} signatures and dates are left, on ${plural(forms, 'form')}.`,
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
  failed: 'Something went wrong, and I changed nothing. Please try again.',
}
