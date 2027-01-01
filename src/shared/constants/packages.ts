import type { Entity } from '../contracts/document.ts'

export type PackageSettings = {
  /** Its own folder in Box, so that packages never mix. */
  folder: string
  /** Who "my" refers to. */
  speaker: Entity
  /** Whether files can be added and removed in the browser. */
  editable: boolean
  /** What every prompt should know about these papers. */
  about: string
}

/** Every set of papers VoiceDeck keeps. Add one here, and the agents, the addresses and the start screen follow. */
export const PACKAGE_IDS = ['own', 'school'] as const
export type PackageId = (typeof PACKAGE_IDS)[number]

export const PACKAGES: Record<PackageId, PackageSettings> = {
  own: {
    folder: 'my-papers',
    speaker: 'applicant',
    editable: true,
    about: `These are one person's own papers, and the forms can be about anything: a rental, a job, an insurance, a visa, a club.
- The person the forms are for is always "applicant", whatever a form calls them (tenant, patient, member, employee, insured, customer).
- The home address of the applicant is always "household".
- A child of the applicant is "child". If there are several, detail is their number, in the order the papers name them. An attribute "other" ends with it, such as "social security number 1".
- An emergency contact who is not the applicant's spouse, parent or grandparent is "emergencyContact".`,
  },
  school: {
    folder: 'school-sample',
    speaker: 'father',
    editable: false,
    about: `These are the papers of a family that is filling in school forms for a child.
- The child is "student". Father, mother and grandparents are named as such, also when a form calls them guardian, payer or emergency contact.
- Every address of the family is "household", also a payer's billing address or the child's pick up address, and never a single person. The place where the school bus should stop is "pickupPoint" of "household".
- Fee amounts and due dates belong to "school".
- The first emergency contact on a form who is not a parent is "grandfather", unless the form says otherwise.`,
  },
}

export const isPackageId = (value: string): value is PackageId => PACKAGE_IDS.some((id) => id === value)
