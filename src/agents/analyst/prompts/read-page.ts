import { z } from 'zod'
import { FIELD_NEEDS, FIELD_PARTS } from '../../../shared/constants/domain.ts'
import { BoxMeaningSchema, READ_FORM } from './read-form.ts'

export const PageReadingSchema = z.object({
  fields: z.array(BoxMeaningSchema.extend({
    label: z.string().describe('What the form prints for this box, in a few words. A line number goes first'),
    section: z.string().describe('The part of the form it is in'),
    part: z.enum(FIELD_PARTS),
    need: z.enum(FIELD_NEEDS),
  })),
})

export const READ_PAGE = `${READ_FORM}
You see the page as text, drawn to scale, with every box at its place as [box1]. Find what belongs to a box from the words above it, beside it and at the top of its column. Words on the left of a line belong to the box at its right end.
- part: when a box takes only a piece of a name or an address. The entity and attribute are still those of the whole name or address. "First name and middle initial" is fullName with part "firstNames". Otherwise "whole".
- Rows of a table: the first row has detail "1", the next one "2" and so on, also for who or what the row is about, such as "care provider 1". Two lines for one address in the same row are "streetAndUnit" and "cityStateZip".
- need: "calculated" if the person has to add, subtract, multiply, compare or look up something first, or copy the result of another line or form. "optional" if the box only applies to some people, such as a spouse, a foreign address, other income, or the second and later rows of a table. Otherwise "ask".`

export const describePage = (title: string, sketch: string, names: readonly string[]): string =>
  `Form: ${title}\nReturn these boxes only: ${names.join(', ')}\n\n${sketch}`
