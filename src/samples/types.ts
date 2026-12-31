import type { Attribute, Entity, Purpose, Variant } from '../shared/contracts/document.ts'

export type FieldTruth = { entity: Entity; attribute: Attribute; variant: Variant; purpose: Purpose }

/** `span` is out of 12 columns. `truth` is never shown to an agent; tests use it to grade them. */
export type FormFieldSpec = { label: string; span: number; truth: FieldTruth }
export type FormSection = { title: string; fields: FormFieldSpec[] }
export type FormSpec = { id: string; title: string; subtitle: string; code: string; sections: FormSection[] }

export type SourceRow = { label: string; value: string; truth?: Omit<FieldTruth, 'purpose'> }
export type SourceSection = { title: string; rows: SourceRow[] }
export type SourceSpec = {
  id: string
  title: string
  issuer: string
  date: string
  sections: SourceSection[]
  footer: string
}
