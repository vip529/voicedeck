import { z } from 'zod'
import { LANGUAGES } from '../constants/domain.ts'
import { EXAMPLE_IDS } from '../constants/examples.ts'
import { PACKAGE_IDS } from '../constants/packages.ts'
import { REFUSALS } from '../constants/uploads.ts'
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

export const ACTIVITIES = ['idle', 'thinking', 'reading', 'planning', 'writing', 'checking'] as const
export const ActivitySchema = z.enum(ACTIVITIES)

export const SessionStateSchema = z.object({
  workspace: WorkspaceSchema,
  preview: ChangeSetSchema.nullable(),
  share: SharePlanSchema.nullable(),
  question: QuestionSchema.nullable(),
  /** Whether VoiceDeck just asked if every answer should be cleared. */
  startingOver: z.boolean(),
  questionsLeft: z.number().int(),
  report: PrivacyReportSchema.nullable(),
  view: ViewSchema,
  activity: z.object({ conductor: ActivitySchema, analyst: ActivitySchema, editor: ActivitySchema }),
  read: z.object({ sources: z.array(z.string()), forms: z.array(z.string()) }),
  heard: z.string().nullable(),
  rate: z.number(),
  busy: z.boolean(),
  /** The key behind the model has no money left. What is filled can still be seen, approved and undone. */
  outOfMoney: z.boolean(),
})

export const LibraryFileSchema = z.object({ id: z.string(), name: z.string(), path: z.string(), sha: z.string() })

/** The files as they are in Box right now, before anything has been read. */
export const LibrarySchema = z.object({ forms: z.array(LibraryFileSchema), documents: z.array(LibraryFileSchema) })

/** The set of ready papers on the desk, as long as nobody added or removed anything. */
export const ReadySetSchema = z.enum(EXAMPLE_IDS).nullable()

/** What the start screen shows of one package. */
export const PackageSummarySchema = z.object({ id: z.enum(PACKAGE_IDS), library: LibrarySchema, started: z.boolean(), readySet: ReadySetSchema })

/** `isVisitor` is true for everyone but the owner of this VoiceDeck. */
export const WelcomeSchema = z.object({ isVisitor: z.boolean(), packages: z.array(PackageSummarySchema) })

/** The answer to an added file. It is kept only when there is no refusal. */
export const UploadAnswerSchema = z.object({ refusal: z.enum(REFUSALS).nullable() })

export const SpokenLineSchema = z.object({
  id: z.string(), text: z.string(), language: LanguageSchema, view: ViewSchema.nullable(),
})

export const ServerEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('library'), library: LibrarySchema }),
  z.object({ type: z.literal('graph'), graph: GraphSchema }),
  z.object({ type: z.literal('state'), state: SessionStateSchema }),
  z.object({ type: z.literal('say'), lines: z.array(SpokenLineSchema) }),
])

export type Language = z.infer<typeof LanguageSchema>
export type View = z.infer<typeof ViewSchema>
export type Activity = z.infer<typeof ActivitySchema>
export type SessionState = z.infer<typeof SessionStateSchema>
export type Library = z.infer<typeof LibrarySchema>
export type Welcome = z.infer<typeof WelcomeSchema>
export type PackageSummary = z.infer<typeof PackageSummarySchema>
export type LibraryFile = z.infer<typeof LibraryFileSchema>
export type SpokenLine = z.infer<typeof SpokenLineSchema>
export type ServerEvent = z.infer<typeof ServerEventSchema>

/** What VoiceDeck remembers about a person between visits. */
export const PreferencesSchema = z.object({ language: LanguageSchema, rate: z.number() })
export type Preferences = z.infer<typeof PreferencesSchema>
