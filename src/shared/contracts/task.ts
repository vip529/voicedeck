import { z } from 'zod'
import { ChangeRequestSchema, ChangeSetSchema, QuestionSchema } from './change.ts'
import { WorkspaceSchema } from './document.ts'
import { PrivacyReportSchema, SharePlanSchema } from './share.ts'

const Empty = z.object({})
const Proposal = z.object({ changeSet: ChangeSetSchema, questions: z.array(QuestionSchema) })
const Written = z.object({ workspace: WorkspaceSchema, changeSet: ChangeSetSchema.nullable() })

/** Every job one agent can leave for another in Box, with its input and its output. */
export const TASKS = {
  complete: { agent: 'analyst', input: Empty, output: Proposal },
  resolve: { agent: 'analyst', input: ChangeRequestSchema, output: Proposal },
  answer: { agent: 'analyst', input: z.object({ factId: z.string(), value: z.string() }), output: Proposal },
  reread: { agent: 'analyst', input: z.object({ path: z.string() }), output: Proposal },
  planShare: {
    agent: 'analyst', input: z.object({ recipient: z.string(), needs: z.string(), formIds: z.array(z.string()) }), output: SharePlanSchema,
  },
  apply: { agent: 'editor', input: ChangeSetSchema, output: Written },
  undo: { agent: 'editor', input: Empty, output: Written },
  redo: { agent: 'editor', input: Empty, output: Written },
  finalise: { agent: 'editor', input: z.object({ formId: z.string(), final: z.boolean() }), output: Written },
  share: { agent: 'editor', input: SharePlanSchema, output: PrivacyReportSchema },
} as const

export type TaskKind = keyof typeof TASKS
export type TaskInput<K extends TaskKind> = z.infer<(typeof TASKS)[K]['input']>
export type TaskOutput<K extends TaskKind> = z.infer<(typeof TASKS)[K]['output']>
export type WorkerName = (typeof TASKS)[TaskKind]['agent']
export type KindsFor<W extends WorkerName> = { [K in TaskKind]: (typeof TASKS)[K]['agent'] extends W ? K : never }[TaskKind]

export const TaskSchema = z.object({ id: z.string(), kind: z.string(), createdAt: z.string(), input: z.unknown() })

export const PROGRESS_KINDS = ['sourceRead', 'formRead', 'formWritten'] as const

export const ProgressSchema = z.object({ kind: z.enum(PROGRESS_KINDS), id: z.string() })

export const ResultSchema = z.object({
  taskId: z.string(),
  status: z.enum(['working', 'done', 'failed']),
  progress: z.array(ProgressSchema),
  output: z.unknown(),
  error: z.string().nullable(),
  finishedAt: z.string().nullable(),
})

export type Progress = z.infer<typeof ProgressSchema>
export type Result = z.infer<typeof ResultSchema>
