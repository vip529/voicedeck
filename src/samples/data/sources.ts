import type { Attribute, Entity, Variant } from '../../shared/contracts/document.ts'
import type { SourceRow, SourceSpec } from '../types.ts'
import { FAMILY } from './family.ts'

const row = (label: string, value: string, entity: Entity, attribute: Attribute, variant: Variant = 'none'): SourceRow =>
  ({ label, value, truth: { entity, attribute, variant } })

const { student, father, mother, grandfather, doctor, address, school, health, bank, fee } = FAMILY

export const SOURCES: readonly SourceSpec[] = [
  {
    id: 'previous-application', title: 'Previous school application', issuer: school.previous, date: '2024-04-02',
    sections: [
      {
        title: 'Child and parents',
        rows: [
          row('Child', student.name, 'student', 'fullName'),
          row('Gender', student.gender, 'student', 'gender'),
          row('Father', father.name, 'father', 'fullName'),
          row('Father mobile', father.phone, 'father', 'phone'),
          row('Mother', mother.name, 'mother', 'fullName'),
        ],
      },
      {
        title: 'Contact',
        rows: [
          row('Current address', address.old, 'household', 'address', 'current'),
          row('Emergency contact (grandfather)', grandfather.name, 'grandfather', 'fullName'),
          row('Emergency phone (grandfather)', grandfather.oldPhone, 'grandfather', 'phone'),
        ],
      },
    ],
    footer: 'Received at the admissions desk on 2 April 2024.',
  },
  {
    id: 'family-profile', title: 'Family profile', issuer: 'Kept by the Sharma family', date: '2026-11-20',
    sections: [
      {
        title: 'Rohan, father',
        rows: [
          row('Mobile', father.phone, 'father', 'phone'),
          row('Email', father.email, 'father', 'email'),
          row('Work', father.work, 'father', 'occupation'),
        ],
      },
      {
        title: 'Neha, mother',
        rows: [
          row('Mobile', mother.phone, 'mother', 'phone'),
          row('Email', mother.email, 'mother', 'email'),
          row('Work', mother.work, 'mother', 'occupation'),
        ],
      },
      {
        title: 'Aarav',
        rows: [
          row('Applying for', school.className, 'student', 'classApplied'),
          row('School until now', school.previous, 'student', 'previousSchool'),
        ],
      },
    ],
    footer: 'Aarav is applying to Green Valley School.',
  },
  {
    id: 'birth-certificate', title: 'Birth certificate', issuer: 'Sample Registrar of Births', date: '2019-03-25',
    sections: [
      {
        title: 'Particulars',
        rows: [
          row('Name', student.name, 'student', 'fullName'),
          row('Date of birth', student.born, 'student', 'dateOfBirth'),
          row('Sex', student.gender, 'student', 'gender'),
          row('Nationality', student.nationality, 'student', 'nationality'),
          row('Father', father.name, 'father', 'fullName'),
          row('Mother', mother.name, 'mother', 'fullName'),
          row('Permanent address of parents', address.permanent, 'household', 'address', 'permanent'),
        ],
      },
    ],
    footer: 'Specimen. Not a legal document.',
  },
  {
    id: 'electricity-bill', title: 'Electricity bill', issuer: 'Sample Power Company', date: '2026-12-05',
    sections: [
      {
        title: 'Connection',
        rows: [
          row('Billed to', father.name, 'father', 'fullName'),
          row('Supply address', address.current, 'household', 'address', 'current'),
          { label: 'Consumer number', value: 'SPC-00417' },
          { label: 'Units used', value: '212' },
        ],
      },
    ],
    footer: 'Issued on 5 December 2026. Accepted as proof of current address.',
  },
  {
    id: 'medical-record', title: 'Medical record', issuer: 'Sample Children\'s Clinic', date: '2026-08-14',
    sections: [
      {
        title: 'Patient',
        rows: [
          row('Patient', student.name, 'student', 'fullName'),
          row('Blood group', student.blood, 'student', 'bloodGroup'),
          row('Allergies', health.allergy, 'student', 'allergies'),
          row('Medication', health.medication, 'student', 'medication'),
        ],
      },
      {
        title: 'Treating doctor',
        rows: [
          row('Doctor', doctor.name, 'doctor', 'fullName'),
          row('Clinic phone', doctor.phone, 'doctor', 'phone'),
        ],
      },
    ],
    footer: 'Last reviewed on 14 August 2026.',
  },
  {
    id: 'emergency-contacts', title: 'Emergency contact sheet', issuer: 'Little Oaks Primary School', date: '2026-06-10',
    sections: [
      {
        title: 'Call in this order',
        rows: [
          row('First', grandfather.name, 'grandfather', 'fullName'),
          row('Relation to child', grandfather.relation, 'grandfather', 'relation'),
          row('Phone of Suresh Sharma', grandfather.phone, 'grandfather', 'phone'),
          row('Second', father.name, 'father', 'fullName'),
          row('Phone of Rohan Sharma', father.phone, 'father', 'phone'),
        ],
      },
    ],
    footer: 'Updated on 10 June 2026.',
  },
  {
    id: 'fee-letter', title: 'Fee letter and bank details', issuer: school.name, date: '2026-12-18',
    sections: [
      {
        title: 'Admission fee',
        rows: [
          row('Amount', fee.amount, 'school', 'feeAmount'),
          row('Last date for payment', fee.due, 'school', 'feeDueDate'),
        ],
      },
      {
        title: 'Account to be debited',
        rows: [
          row('Bank', bank.name, 'bank', 'bankName'),
          row('Account number', bank.account, 'bank', 'accountNumber'),
          row('IFSC', bank.ifsc, 'bank', 'ifsc'),
        ],
      },
    ],
    footer: 'Specimen account. No payment can be made with these details.',
  },
]

/** Dropped into Box during the demo to show that VoiceDeck notices. */
export const UPDATED_ADDRESS_PROOF: SourceSpec = {
  id: 'electricity-bill', title: 'Electricity bill', issuer: 'Sample Power Company', date: '2026-12-30',
  sections: [
    {
      title: 'Connection',
      rows: [
        row('Billed to', father.name, 'father', 'fullName'),
        row('Supply address', 'Villa 17, Lotus Enclave, Indiranagar, Bengaluru 560038', 'household', 'address', 'current'),
        { label: 'Consumer number', value: 'SPC-00583' },
        { label: 'Units used', value: '34' },
      ],
    },
  ],
  footer: 'Issued on 30 December 2026. Accepted as proof of current address.',
}
