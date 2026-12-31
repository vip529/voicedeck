import { z } from 'zod'
import { CHANGE_REASONS, KEPT_REASONS, QUESTION_KINDS } from '../constants/domain.ts'
import { AttributeSchema, CandidateSchema, DetailSchema, EntitySchema, FieldValueSchema, PurposeSchema, VariantSchema } from './document.ts'

export const FieldChangeSchema = z.object({ fieldId: z.string(), from: FieldValueSchema, to: FieldValueSchema })

export const KeptFieldSchema = z.object({ fieldId: z.string(), reason: z.enum(KEPT_REASONS) })

/** Everything one instruction would do. It is shown first, applied as a whole, and can be reversed as a whole. */
export const ChangeSetSchema = z.object({
  id: z.string(),
  reason: z.enum(CHANGE_REASONS),
  value: z.string().nullable(),
  changes: z.array(FieldChangeSchema),
  kept: z.array(KeptFieldSchema),
  facts: z.array(z.object({ factId: z.string(), from: z.string().nullable(), to: z.string().nullable() })),
})

export const SelectorSchema = z.object({
  entity: EntitySchema,
  attribute: AttributeSchema,
  detail: DetailSchema.describe('The fourth part of the fact id, or empty when it has none'),
  variant: VariantSchema.nullable().describe('null when the user did not say which one'),
})

export const ChangeRequestSchema = z.object({
  target: SelectorSchema,
  value: z.string().min(1),
  exceptPurposes: z.array(PurposeSchema),
  exceptEntities: z.array(EntitySchema),
  exceptForms: z.array(z.string()),
  onlyForms: z.array(z.string()),
  everyVariant: z.boolean().describe('true only if the user insists on also changing the other kinds, such as permanent'),
})

export const QuestionSchema = z.object({
  id: z.string(),
  kind: z.enum(QUESTION_KINDS),
  factId: z.string(),
  fieldIds: z.array(z.string()),
  candidates: z.array(CandidateSchema),
  suggestion: z.string().nullable(),
})

export type FieldChange = z.infer<typeof FieldChangeSchema>
export type KeptField = z.infer<typeof KeptFieldSchema>
export type ChangeSet = z.infer<typeof ChangeSetSchema>
export type ChangeRequest = z.infer<typeof ChangeRequestSchema>
export type Selector = z.infer<typeof SelectorSchema>
export type Question = z.infer<typeof QuestionSchema>
