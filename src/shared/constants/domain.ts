/** The vocabulary every agent shares. Add a value here and the prompts, types and UI follow. */
export const ENTITIES = [
  'applicant', 'coApplicant', 'spouse', 'child', 'student', 'father', 'mother', 'grandfather', 'grandmother', 'household',
  'emergencyContact', 'reference', 'doctor', 'school', 'employer', 'landlord', 'company', 'bank', 'other',
] as const

export const ATTRIBUTES = [
  'fullName', 'dateOfBirth', 'gender', 'nationality', 'maritalStatus', 'relation', 'occupation', 'phone', 'email', 'address',
  'classApplied', 'previousSchool', 'pickupPoint', 'bloodGroup', 'allergies', 'medication',
  'feeAmount', 'feeDueDate', 'bankName', 'accountNumber', 'ifsc', 'signature', 'signedDate', 'other',
] as const

export const VARIANTS = ['none', 'current', 'permanent', 'previous'] as const

export const PURPOSES = ['general', 'emergency', 'pickup', 'billing', 'consent'] as const

export const CATEGORIES = ['identity', 'contact', 'address', 'medical', 'financial', 'education', 'consent'] as const

export const LANGUAGES = ['en', 'hi'] as const

export const FORM_STATUSES = ['blank', 'draft', 'final'] as const

/** Some boxes take only a piece of a name or an address. */
export const FIELD_PARTS = [
  'whole', 'firstNames', 'lastName', 'street', 'unit', 'streetAndUnit', 'city', 'state', 'zip', 'cityStateZip',
] as const
export type FieldPart = (typeof FIELD_PARTS)[number]

/** Whether to ask for a box that the documents do not answer. Some boxes only the person can settle, such as sums, and some may not apply. */
export const FIELD_NEEDS = ['ask', 'optional', 'person'] as const

export const FIELD_STATES = ['empty', 'filled', 'uncertain', 'missing', 'manual'] as const

type Attribute = (typeof ATTRIBUTES)[number]
type Entity = (typeof ENTITIES)[number]

/** Some information belongs to one kind of owner, whatever a form calls them. */
export const OWNER_OF: Partial<Record<Attribute, Entity>> = { bankName: 'bank', accountNumber: 'bank', ifsc: 'bank' }

type Category = (typeof CATEGORIES)[number]

export const CATEGORY_BY_ATTRIBUTE: Record<Attribute, Category> = {
  fullName: 'identity', dateOfBirth: 'identity', gender: 'identity', nationality: 'identity', maritalStatus: 'identity', relation: 'identity',
  occupation: 'identity', phone: 'contact', email: 'contact', address: 'address', pickupPoint: 'address',
  classApplied: 'education', previousSchool: 'education',
  bloodGroup: 'medical', allergies: 'medical', medication: 'medical',
  feeAmount: 'financial', feeDueDate: 'financial', bankName: 'financial', accountNumber: 'financial', ifsc: 'financial',
  signature: 'consent', signedDate: 'consent', other: 'identity',
}

/** Named first when a copy hides something. */
export const SENSITIVE_CATEGORIES: readonly Category[] = ['medical', 'financial']

/** Only a person may fill these in. No agent ever writes to them. */
export const MANUAL_ATTRIBUTES: readonly Attribute[] = ['signature', 'signedDate']

/** Two papers can easily use different words for these, so an unanswered one is compared with everything that was found. */
export const LOOSE_ENTITIES: readonly (typeof ENTITIES)[number][] = ['emergencyContact', 'reference', 'company', 'other']

/** There can be any number of these, so only the detail tells one from another. */
export const NAMED_BY_DETAIL: readonly (typeof ENTITIES)[number][] = ['company', 'other']

/** The fact that holds who should be called, when a document only gives a name. */
export const EMERGENCY_NOTE = { entity: 'emergencyContact', attribute: 'other', variant: 'none', detail: 'whom to call' } as const

/** Why a field that looks related was left alone. */
export const KEPT_REASONS = ['purpose', 'variant', 'form', 'final', 'entity'] as const

export const CHANGE_REASONS = ['complete', 'change', 'answer', 'source', 'undo', 'redo'] as const

export const QUESTION_KINDS = ['conflict', 'missing'] as const
