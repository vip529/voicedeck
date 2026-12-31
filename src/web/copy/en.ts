import type { Activity } from '../../shared/contracts/session.ts'
import type { AgentName } from '../../platform/config.ts'
import type { KeptField } from '../../shared/contracts/change.ts'
import type { Purpose } from '../../shared/contracts/document.ts'
import type { PrivacyCheck } from '../../shared/contracts/share.ts'
import type { FormStatus } from '../lib/types.ts'

const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`

/** Every word on screen. What is spoken comes from the Conductor. */
export const UI = {
  name: 'VoiceDeck',
  saved: 'Saved in Box',
  allForms: 'All forms',
  offline: 'Reconnecting',
  agents: { conductor: 'Conductor', analyst: 'Analyst', editor: 'Editor' } satisfies Record<AgentName, string>,
  activity: {
    idle: '', thinking: 'thinking', reading: 'reading', planning: 'choosing what to hide',
    writing: 'writing', checking: 'checking the copy',
  } satisfies Record<Activity, string>,
  start: { action: 'Start talking', hint: 'Allow the microphone once. After that, you only need your voice.', silent: 'Continue without a microphone' },
  opening: 'Say: complete my forms using my documents. Ask me only what you don’t know.',
  boxes: 'boxes filled',
  filled: (count: number, total: number) => `${count} of ${total} filled`,
  filledBrief: (count: number, total: number) => `${count}/${total}`,
  toAnswer: (count: number) => plural(count, 'question'),
  toSign: (count: number) => `${count} to sign or date`,
  status: { blank: 'Blank', draft: 'Draft', final: 'Finished' } satisfies Record<FormStatus, string>,
  sign: { signature: 'Sign here', signedDate: 'Date' },
  changing: (count: number) => `${plural(count, 'box', 'boxes')} will change`,
  staying: (count: number, reasons: string) => `${count} will stay: ${reasons}`,
  kept: { purpose: '', entity: 'another person', form: 'another form', variant: 'permanent address', final: 'finished form' } satisfies Record<KeptField['reason'], string>,
  purposes: { general: 'general contact', emergency: 'emergency contact', pickup: 'pick up', billing: 'payment', consent: 'consent' } satisfies Record<Purpose, string>,
  reading: (documents: number, allDocuments: number, forms: number, allForms: number) => `Read ${documents} of ${allDocuments} documents and ${forms} of ${allForms} forms`,
  approve: 'Go ahead',
  decline: 'Leave it',
  note: { from: 'From', decided: 'You told me this', unsure: 'The documents disagree', missing: 'Not in your documents', manual: 'Only you can fill this in', compare: 'See the documents' },
  newest: 'Newest',
  hidden: 'Hidden',
  shareTitle: (recipient: string) => `Copy for the ${recipient}`,
  checks: { textRemoved: 'Hidden text is gone', fieldsRemoved: 'Nothing can be edited', metadataRemoved: 'File details removed', originalKept: 'Your original is unchanged' } satisfies Record<PrivacyCheck, string>,
  dock: {
    listening: 'Listening', hearing: 'Hearing you', thinking: 'One moment', speaking: 'Speaking', paused: 'Paused', muted: 'Microphone off',
    mute: 'Turn the microphone off', unmute: 'Turn the microphone on', pause: 'Pause', resume: 'Resume', repeat: 'Say that again',
    slower: 'Speak slower', normal: 'Normal speed', type: 'Type instead', send: 'Send', undo: 'Undo', overview: 'See all forms', placeholder: 'Type what you would say',
  },
  heard: (sentence: string) => `“${sentence}”`,
  field: (label: string, value: string) => `${label}: ${value || 'empty'}`,
  phrases: { repeat: 'Repeat', slower: 'Slower', normal: 'Normal speed', yes: 'Yes', no: 'No', undo: 'Undo' },
} as const
