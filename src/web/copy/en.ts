import type { Activity } from '../../shared/contracts/session.ts'
import type { AgentName } from '../../platform/config.ts'
import type { KeptField } from '../../shared/contracts/change.ts'
import type { ExampleId } from '../../shared/constants/examples.ts'
import type { PackageId } from '../../shared/constants/packages.ts'
import type { Purpose } from '../../shared/contracts/document.ts'
import type { PrivacyCheck } from '../../shared/contracts/share.ts'
import { type FileKind, LIMITS, type Refusal } from '../../shared/constants/uploads.ts'
import type { Pending } from '../lib/pending.ts'
import type { FormStatus } from '../lib/types.ts'

const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`

export type PhraseGroup = { id: 'fill' | 'change' | 'check' | 'share' | 'undo' | 'hindi'; label: string; lines: readonly string[] }

const FILL: PhraseGroup = { id: 'fill', label: 'Fill', lines: ['Fill my forms'] }
const UNDO: PhraseGroup = { id: 'undo', label: 'Undo', lines: ['Undo that', 'Undo everything', 'Clear everything'] }

/** Every word on screen. What is spoken comes from the Conductor. */
export const UI = {
  name: 'VoiceDeck',
  saved: 'Saved in Box',
  allForms: 'All forms',
  changePapers: 'Change papers',
  download: { action: 'Download PDFs', title: 'Download the filled forms' },
  home: {
    orOwn: 'or use your own papers',
    title: 'Put your papers on the desk.',
    about: 'Add the forms you have to fill, and the documents that already hold your details. Then you only talk.',
    open: 'Fill these forms',
    carryOn: 'Continue',
    needsForm: 'Add at least one form to begin.',
  },
  /** Strangers see this. What they add is theirs alone, but it is still a hackathon demo. */
  visitor: 'This desk is only yours, and no other visitor can open it. It is a demo, so made-up papers are best.',
  samples: {
    title: 'New here? Try one of these.',
    about: 'Everyone in them is invented, and you need no papers of your own.',
    startHere: 'Start here',
    school: { name: 'School forms', about: '5 forms for one child' },
    sets: {
      'us-tax': { name: 'US tax return', about: 'Real IRS 1040, 2441' },
      'flat-move': { name: 'Flat move', about: 'Rent, insurance, club' },
      'mountain-trek': { name: 'Mountain trek', about: 'Trek, stay, insurance' },
      'new-job': { name: 'New job', about: 'Joining, salary, health' },
    } satisfies Record<ExampleId, { name: string; about: string }>,
    question: (name: string) => `Replace your papers with “${name}”?`,
    yes: 'Yes, replace them', no: 'No, keep mine',
    working: (name: string) => `Putting “${name}” on the desk`,
    ready: (name: string) => `“${name}” is on your desk. Press “Fill these forms” to begin.`,
    started: (name: string) => `You have already started “${name}”.`,
    inProgress: 'In progress',
    carryOn: 'Continue', fresh: 'Start fresh',
    failed: 'That did not work. Please try again.',
  },
  phraseList: {
    title: 'What can I say?',
    groups: {
      school: [
        FILL,
        { id: 'change', label: 'Change', lines: ['Change my phone number everywhere to 90000 77123, except the emergency contact'] },
        { id: 'check', label: 'Check', lines: ['What is left?', 'Where do I sign?'] },
        { id: 'share', label: 'Share', lines: ['Make a copy for the bus operator, without medical or financial details'] },
        UNDO,
        { id: 'hindi', label: 'Hindi', lines: ['Explain to my mother in Hindi what is left'] },
      ],
      own: [
        FILL,
        { id: 'change', label: 'Change', lines: ['I have a new address'] },
        { id: 'check', label: 'Check', lines: ['What is left?', 'Where do I sign?'] },
        UNDO,
        { id: 'hindi', label: 'Hindi', lines: ['Explain in Hindi what is left'] },
      ],
    } satisfies Record<PackageId, readonly PhraseGroup[]>,
  },
  zones: {
    forms: { title: 'Forms to fill', hint: 'PDFs with boxes you can type in' },
    documents: { title: 'Documents to read from', hint: 'Bills, letters, anything with your details' },
  } satisfies Record<FileKind, { title: string; hint: string }>,
  add: (where: string) => `Add PDFs to ${where}`,
  addShort: 'Add PDFs',
  adding: 'Adding',
  remove: (name: string) => `Take ${name} off the desk. It stays in Box.`,
  refusals: {
    notPdf: 'this is not a PDF.',
    locked: 'this PDF has a password. Save a copy without one.',
    noBoxes: 'this PDF has no boxes to type in, so there is nothing I can fill.',
    noText: 'this is a photo or a scan. I can only read PDFs with real text.',
    tooLarge: `this file is larger than ${LIMITS.bytes / 1024 / 1024} MB.`,
    tooManyPages: `this has more than ${LIMITS.pages} pages.`,
    tooMany: `there is room for ${LIMITS.files.forms} forms and ${LIMITS.files.documents} documents.`,
    failed: 'this did not reach Box. Please try again.',
  } satisfies Record<Refusal | 'failed', string>,
  startOver: { offer: 'Start over', question: 'Clear every answer?', yes: 'Yes, clear them', no: 'No, keep them', clearing: 'Clearing' },
  offline: 'Reconnecting',
  tooBusy: 'That was a lot in one hour. Please try again a little later.',
  agents: { conductor: 'Conductor', analyst: 'Analyst', editor: 'Editor' } satisfies Record<AgentName, string>,
  activity: {
    idle: '', thinking: 'thinking', reading: 'reading', planning: 'choosing what to hide',
    writing: 'writing', checking: 'checking the copy',
  } satisfies Record<Activity, string>,
  start: { action: 'Start talking', hint: 'Press Start talking when you are ready, and allow the microphone.', silent: 'Type instead' },
  begin: 'Fill my forms',
  opening: 'Say “fill my forms”.',
  boxes: 'boxes filled',
  filled: (count: number, total: number) => `${count} of ${total} filled`,
  filledBrief: (count: number, total: number) => `${count}/${total}`,
  toAnswer: (count: number) => plural(count, 'question'),
  toSign: (count: number) => `${count} to sign or date`,
  formStatus: { blank: 'Blank', draft: 'Draft', final: 'Finished' } satisfies Record<FormStatus, string>,
  sign: { signature: 'Sign here', signedDate: 'Date' },
  changing: (count: number) => `${plural(count, 'box', 'boxes')} will change`,
  staying: (count: number, reasons: string) => `${count} will stay: ${reasons}`,
  kept: { purpose: '', entity: 'another person', form: 'another form', variant: 'permanent address', final: 'finished form' } satisfies Record<KeptField['reason'], string>,
  purposes: { general: 'general contact', emergency: 'emergency contact', pickup: 'pick up', billing: 'payment', consent: 'consent' } satisfies Record<Purpose, string>,
  reading: (documents: number, allDocuments: number, forms: number, allForms: number) => `Read ${documents} of ${allDocuments} documents and ${forms} of ${allForms} forms`,
  /** `yes` and `no` are what the buttons say for the person. */
  pending: {
    change: { hint: 'Nothing is saved yet. Say “go ahead” to save.', approve: 'Save changes', decline: 'Leave it', yes: 'Go ahead', no: 'No' },
    copy: { hint: 'Nothing is copied yet. Say “go ahead” to make it.', approve: 'Make the copy', decline: 'Leave it', yes: 'Go ahead', no: 'No' },
    clear: { hint: 'Nothing is cleared yet. Say “yes” to clear.', approve: 'Clear everything', decline: 'Keep my answers', yes: 'Yes', no: 'No' },
    answer: { hint: 'Say “yes”, or say the right one.', approve: 'Use this', decline: 'Skip', yes: 'Use that', no: 'Skip that' },
  } satisfies Record<Pending, { hint: string; approve: string; decline: string; yes: string; no: string }>,
  note: { from: 'From', decided: 'You told me this', unsure: 'The documents disagree', missing: 'Not in your documents', manual: 'Only you can fill this in', compare: 'See the documents' },
  newest: 'Newest',
  hidden: 'Hidden',
  shareTitle: (recipient: string) => `Copy for the ${recipient}`,
  checks: { textRemoved: 'Hidden text is gone', fieldsRemoved: 'Nothing can be edited', metadataRemoved: 'File details removed', originalKept: 'Your original is unchanged' } satisfies Record<PrivacyCheck, string>,
  status: {
    listening: 'Your turn. Speak, or type below',
    hearing: 'Hearing you. Pause when you are done',
    thinking: 'Working on it',
    reading: 'Reading your papers. This takes about half a minute',
    writing: 'Writing on the forms',
    speaking: 'VoiceDeck is speaking. Your turn is next',
    paused: 'Paused',
    outOfMoney: 'VoiceDeck has used up its budget for now. You can still open every form',
    muted: 'The microphone is off. Type below, or press the microphone',
  },
  dock: {
    stop: 'Stop', end: 'Stop the conversation', mute: 'Turn the microphone off', unmute: 'Turn the microphone on', pause: 'Pause', resume: 'Resume', repeat: 'Say that again',
    slower: 'Speak slower', normal: 'Normal speed', type: 'Type what you would say', send: 'Send', undo: 'Undo', overview: 'See all forms', placeholder: 'Type here, then press Enter',
  },
  heard: (sentence: string) => `“${sentence}”`,
  field: (label: string, value: string) => `${label}: ${value || 'empty'}`,
  phrases: { begin: 'Fill my forms', repeat: 'Repeat', slower: 'Slower', normal: 'Normal speed', undo: 'Undo' },
} as const
