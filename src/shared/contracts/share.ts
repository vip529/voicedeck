import { z } from 'zod'

export const SharePlanSchema = z.object({
  recipient: z.string(),
  formIds: z.array(z.string()),
  hiddenFieldIds: z.array(z.string()),
})

export const PRIVACY_CHECKS = ['textRemoved', 'fieldsRemoved', 'metadataRemoved', 'originalKept'] as const

export const PrivacyReportSchema = z.object({
  recipient: z.string(),
  passed: z.boolean(),
  hidden: z.number().int(),
  checks: z.record(z.enum(PRIVACY_CHECKS), z.boolean()),
  paths: z.array(z.string()),
})

export type SharePlan = z.infer<typeof SharePlanSchema>
export type PrivacyReport = z.infer<typeof PrivacyReportSchema>
export type PrivacyCheck = (typeof PRIVACY_CHECKS)[number]
