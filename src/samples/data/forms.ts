import type { Attribute, Entity, Purpose, Variant } from '../../shared/contracts/document.ts'
import type { FormFieldSpec, FormSpec } from '../types.ts'

type Options = { span?: number; variant?: Variant; purpose?: Purpose }

const field = (label: string, entity: Entity, attribute: Attribute, options: Options = {}): FormFieldSpec => ({
  label,
  span: options.span ?? 6,
  truth: { entity, attribute, variant: options.variant ?? 'none', purpose: options.purpose ?? 'general' },
})

const signOff = (label: string): FormFieldSpec[] => [
  field(label, 'father', 'signature', { span: 7, purpose: 'consent' }),
  field('Date', 'father', 'signedDate', { span: 5, purpose: 'consent' }),
]

export const FORMS: readonly FormSpec[] = [
  {
    id: 'admission', title: 'Admission application', subtitle: 'Academic year 2027 to 2028', code: 'GVS/ADM/01',
    sections: [
      {
        title: 'The child',
        fields: [
          field('Full name of student', 'student', 'fullName'),
          field('Date of birth', 'student', 'dateOfBirth', { span: 3 }),
          field('Gender', 'student', 'gender', { span: 3 }),
          field('Class applied for', 'student', 'classApplied', { span: 3 }),
          field('Nationality', 'student', 'nationality', { span: 4 }),
          field('Last school attended', 'student', 'previousSchool', { span: 5 }),
        ],
      },
      {
        title: 'Parents',
        fields: [
          field("Father's name", 'father', 'fullName'),
          field("Father's mobile", 'father', 'phone', { span: 3 }),
          field("Father's occupation", 'father', 'occupation', { span: 3 }),
          field("Mother's name", 'mother', 'fullName'),
          field("Mother's mobile", 'mother', 'phone', { span: 3 }),
          field("Mother's occupation", 'mother', 'occupation', { span: 3 }),
          field("Father's email", 'father', 'email', { span: 7 }),
          field('School SMS alerts to father on', 'father', 'phone', { span: 5 }),
        ],
      },
      {
        title: 'Where you live',
        fields: [
          field('Address for correspondence', 'household', 'address', { span: 12, variant: 'current' }),
          field('Permanent address', 'household', 'address', { span: 12, variant: 'permanent' }),
        ],
      },
      { title: 'Declaration', fields: signOff('Signature of father') },
    ],
  },
  {
    id: 'transport', title: 'School bus request', subtitle: 'Transport office', code: 'GVS/TRN/04',
    sections: [
      {
        title: 'Passenger',
        fields: [
          field("Child's name", 'student', 'fullName'),
          field('Joining class', 'student', 'classApplied', { span: 6 }),
          field('Pick up address', 'household', 'address', { span: 12, variant: 'current', purpose: 'pickup' }),
          field('Nearest bus stop', 'household', 'pickupPoint', { span: 12, purpose: 'pickup' }),
        ],
      },
      {
        title: 'Who the driver should call',
        fields: [
          field('Guardian contact (father)', 'father', 'phone', { purpose: 'pickup' }),
          field('Alternate contact (mother)', 'mother', 'phone', { purpose: 'pickup' }),
        ],
      },
      {
        title: 'In an emergency',
        fields: [
          field('First emergency contact, not a parent', 'grandfather', 'fullName', { purpose: 'emergency' }),
          field('Phone of first emergency contact', 'grandfather', 'phone', { purpose: 'emergency' }),
          field('Second emergency contact (father)', 'father', 'fullName', { purpose: 'emergency' }),
          field('Phone of second emergency contact', 'father', 'phone', { purpose: 'emergency' }),
        ],
      },
      { title: 'Consent', fields: signOff('Parent signature (father)') },
    ],
  },
  {
    id: 'medical', title: 'Medical and emergency form', subtitle: 'School infirmary', code: 'GVS/MED/02',
    sections: [
      {
        title: 'Pupil',
        fields: [
          field('Name of pupil', 'student', 'fullName'),
          field('Born on', 'student', 'dateOfBirth', { span: 3 }),
          field('Blood group', 'student', 'bloodGroup', { span: 3 }),
          field('Known allergies', 'student', 'allergies', { span: 12 }),
          field('Medicines the school should know about', 'student', 'medication', { span: 12 }),
        ],
      },
      {
        title: 'Doctor and parent',
        fields: [
          field('Family doctor', 'doctor', 'fullName', { span: 4 }),
          field("Doctor's phone", 'doctor', 'phone', { span: 4 }),
          field('Parent phone (father)', 'father', 'phone', { span: 4 }),
        ],
      },
      {
        title: 'Emergency contacts',
        fields: [
          field('1. Name, someone other than a parent', 'grandfather', 'fullName', { span: 5, purpose: 'emergency' }),
          field('1. Relation', 'grandfather', 'relation', { span: 3, purpose: 'emergency' }),
          field('1. Phone', 'grandfather', 'phone', { span: 4, purpose: 'emergency' }),
          field('2. Name (father)', 'father', 'fullName', { span: 8, purpose: 'emergency' }),
          field('2. Phone', 'father', 'phone', { span: 4, purpose: 'emergency' }),
        ],
      },
      { title: 'Consent to treatment', fields: signOff('Signed by father') },
    ],
  },
  {
    id: 'fees', title: 'Fee payment mandate', subtitle: 'Accounts office', code: 'GVS/ACC/07',
    sections: [
      {
        title: 'Payment for',
        fields: [
          field('Student', 'student', 'fullName'),
          field('Class', 'student', 'classApplied', { span: 6 }),
          field('Amount payable', 'school', 'feeAmount', { purpose: 'billing' }),
          field('Pay before', 'school', 'feeDueDate', { purpose: 'billing' }),
        ],
      },
      {
        title: 'Payer',
        fields: [
          field('Name of payer (father)', 'father', 'fullName', { purpose: 'billing' }),
          field('Payer mobile', 'father', 'phone', { purpose: 'billing' }),
          field('Email for receipts', 'father', 'email', { span: 12, purpose: 'billing' }),
          field('Billing address', 'household', 'address', { span: 12, variant: 'current', purpose: 'billing' }),
        ],
      },
      {
        title: 'Bank account',
        fields: [
          field('Bank and branch', 'bank', 'bankName', { span: 12, purpose: 'billing' }),
          field('Account number', 'bank', 'accountNumber', { purpose: 'billing' }),
          field('IFSC', 'bank', 'ifsc', { purpose: 'billing' }),
        ],
      },
      { title: 'Authorisation', fields: signOff('Signature of payer') },
    ],
  },
  {
    id: 'club', title: 'After-school club', subtitle: 'Activities desk', code: 'GVS/CLB/11',
    sections: [
      {
        title: 'Member',
        fields: [
          field('Member name', 'student', 'fullName'),
          field('Birth date', 'student', 'dateOfBirth', { span: 3 }),
          field('Allergies', 'student', 'allergies', { span: 3 }),
          field('Home address', 'household', 'address', { span: 12, variant: 'current' }),
          field('Permanent residence', 'household', 'address', { span: 12, variant: 'permanent' }),
        ],
      },
      {
        title: 'Parent or guardian',
        fields: [
          field('Name (father)', 'father', 'fullName'),
          field('Daytime number', 'father', 'phone', { span: 3 }),
          field('WhatsApp updates to', 'father', 'phone', { span: 3 }),
        ],
      },
      {
        title: 'Going home',
        fields: [
          field('Person collecting the child (mother)', 'mother', 'fullName', { purpose: 'pickup' }),
          field('Their mobile', 'mother', 'phone', { span: 6, purpose: 'pickup' }),
          field('If nobody answers, emergency call to father on', 'father', 'phone', { span: 12, purpose: 'emergency' }),
        ],
      },
      { title: 'Agreement', fields: signOff("Father's signature") },
    ],
  },
]
