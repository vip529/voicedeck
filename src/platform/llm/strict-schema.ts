import { z } from 'zod'

/** Limits that a strict answer can't carry. They are still checked when the answer comes back. */
const CHECKED_AFTERWARDS = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'minLength', 'maxLength', 'maxItems'] as const

/** A model can be held to a schema exactly, but only if its choices are written as "anyOf". */
export const toStrictSchema = (schema: z.ZodType): Record<string, unknown> =>
  z.toJSONSchema(schema, {
    target: 'draft-7',
    override: ({ jsonSchema }) => {
      CHECKED_AFTERWARDS.forEach((limit) => Reflect.deleteProperty(jsonSchema, limit))
      if (!jsonSchema.oneOf) return
      jsonSchema.anyOf = jsonSchema.oneOf
      delete jsonSchema.oneOf
    },
  })
