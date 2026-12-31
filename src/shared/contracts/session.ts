import { z } from 'zod'
import { LANGUAGES } from '../constants/domain.ts'
import { ChangeSetSchema, QuestionSchema } from './change.ts'
import { GraphSchema, WorkspaceSchema } from './document.ts'
import { PrivacyReportSchema, SharePlanSchema } from './share.ts'

export const LanguageSchema = z.enum(LANGUAGES)

/** Where the camera points. */
export const ViewSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('package') }),
  z.object({ mode: z.literal('focus'), formId: z.string(), fieldId: z.string().nullable() }),
  z.object({ mode: z.literal('compare'), factId: z.string() }),
])

export const ACTIVITIES = ['idle', 'thinking', 'reading', 'matching', 'planning', 'writing', 'checking'] as const
export const ActivitySchema = z.enum(ACTIVITIES)

export const SessionStateSchema = z.object({
  workspace: WorkspaceSchema,
  preview: ChangeSetSchema.nullable(),
  share: SharePlanSchema.nullable(),
  question: QuestionSchema.nullable(),
  questionsLeft: z.number().int(),
  report: PrivacyReportSchema.nullable(),
  view: ViewSchema,
  activity: z.object({ conductor: ActivitySchema, analyst: ActivitySchema, editor: ActivitySchema }),
  read: z.object({ sources: z.array(z.string()), forms: z.array(z.string()) }),
  heard: z.string().nullable(),
  busy: z.boolean(),
})

export const SpokenLineSchema = z.object({
  id: z.string(), text: z.string(), language: LanguageSchema, view: ViewSchema.nullable(),
})

export const ServerEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('graph'), graph: GraphSchema }),
  z.object({ type: z.literal('state'), state: SessionStateSchema }),
  z.object({ type: z.literal('say'), lines: z.array(SpokenLineSchema) }),
])

export type Language = z.infer<typeof LanguageSchema>
export type View = z.infer<typeof ViewSchema>
export type Activity = z.infer<typeof ActivitySchema>
export type SessionState = z.infer<typeof SessionStateSchema>
export type SpokenLine = z.infer<typeof SpokenLineSchema>
export type ServerEvent = z.infer<typeof ServerEventSchema>
