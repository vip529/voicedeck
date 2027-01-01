import { z } from 'zod'
import {
  ATTRIBUTES, CATEGORIES, ENTITIES, FIELD_NEEDS, FIELD_PARTS, FIELD_STATES, FORM_STATUSES, PURPOSES, VARIANTS
} from '../constants/domain.ts'

export const EntitySchema = z.enum(ENTITIES)
export const AttributeSchema = z.enum(ATTRIBUTES)
export const VariantSchema = z.enum(VARIANTS)
export const PurposeSchema = z.enum(PURPOSES)
export const CategorySchema = z.enum(CATEGORIES)

/** PDF points, measured from the top left corner of the page. */
export const RectSchema = z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })

export const PageSizeSchema = z.object({ width: z.number(), height: z.number() })

export const EvidenceSchema = z.object({
  documentId: z.string(),
  documentName: z.string(),
  documentDate: z.string().nullable(),
  page: z.number().int(),
  rect: RectSchema,
  quote: z.string(),
})

export const CandidateSchema = z.object({ value: z.string(), evidence: z.array(EvidenceSchema) })

/** Tells apart what the shared list has no word for, and several people of one kind, such as reference 1 and 2. */
export const DetailSchema = z.string().default('')

export const FactKeySchema = z.object({ entity: EntitySchema, attribute: AttributeSchema, variant: VariantSchema, detail: DetailSchema })

/** One real-world piece of information, however many documents mention it. */
export const FactSchema = FactKeySchema.extend({
  id: z.string(),
  candidates: z.array(CandidateSchema),
})

/** One box on one form, linked to the fact it asks for. */
export const FieldSchema = FactKeySchema.extend({
  id: z.string(),
  formId: z.string(),
  pdfName: z.string(),
  label: z.string(),
  section: z.string(),
  page: z.number().int(),
  rect: RectSchema,
  purpose: PurposeSchema,
  part: z.enum(FIELD_PARTS).default('whole'),
  need: z.enum(FIELD_NEEDS).default('ask'),
  factId: z.string(),
})

export const FormSchema = z.object({
  id: z.string(),
  title: z.string(),
  path: z.string(),
  sha: z.string(),
  pages: z.array(PageSizeSchema),
  /** Tick boxes, lists and the like, which VoiceDeck does not fill in. */
  leftOut: z.number().int(),
})

export const SourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  path: z.string(),
  sha: z.string(),
  date: z.string().nullable(),
  pages: z.array(PageSizeSchema),
})

/** What the documents say and what the forms ask. Written only by the Analyst. */
export const GraphSchema = z.object({
  sources: z.array(SourceSchema),
  forms: z.array(FormSchema),
  facts: z.array(FactSchema),
  fields: z.array(FieldSchema),
})

export const FieldValueSchema = z.object({ value: z.string(), state: z.enum(FIELD_STATES) })

/** What is written on the forms right now. Written only by the Editor. */
export const WorkspaceSchema = z.object({
  revision: z.number().int(),
  values: z.record(z.string(), FieldValueSchema),
  facts: z.record(z.string(), z.string()),
  status: z.record(z.string(), z.enum(FORM_STATUSES)),
  undo: z.array(z.string()),
  redo: z.array(z.string()),
})

export type Entity = z.infer<typeof EntitySchema>
export type Attribute = z.infer<typeof AttributeSchema>
export type Variant = z.infer<typeof VariantSchema>
export type Purpose = z.infer<typeof PurposeSchema>
export type Category = z.infer<typeof CategorySchema>
export type Rect = z.infer<typeof RectSchema>
export type Evidence = z.infer<typeof EvidenceSchema>
export type Candidate = z.infer<typeof CandidateSchema>
export type FactKey = z.infer<typeof FactKeySchema>
export type Fact = z.infer<typeof FactSchema>
export type Field = z.infer<typeof FieldSchema>
export type Form = z.infer<typeof FormSchema>
export type Source = z.infer<typeof SourceSchema>
export type Graph = z.infer<typeof GraphSchema>
export type FieldValue = z.infer<typeof FieldValueSchema>
export type Workspace = z.infer<typeof WorkspaceSchema>
export type PageSize = z.infer<typeof PageSizeSchema>
