import { z } from 'zod'
import { FIELD_NEEDS, FIELD_PARTS } from '../../../shared/constants/domain.ts'
import { BoxMeaningSchema, READ_FORM } from './read-form.ts'

export const PageReadingSchema = z.object({
  fields: z.array(BoxMeaningSchema.extend({
    label: z.string().describe('What the form prints for this box, in a few words. A line number goes first. A short line that continues a heading, such as "a Form(s) W-2" under "Tax withheld from", needs the words of that heading too'),
    section: z.string().describe('The part of the form it is in'),
    part: z.enum(FIELD_PARTS),
    need: z.enum(FIELD_NEEDS),
  })),
})

export const READ_PAGE = `${READ_FORM}
You see the page as text, drawn to scale, with every box at its place as [box1____], as wide as it is on the page. Its name is what stands before the line. Find what belongs to a box from the words above it, beside it and at the top of its column. In a table, look straight up from the left edge and the right edge of the box: every heading between them belongs to it. One box below both "First name" and "Last name" takes the whole name, and the box next to it belongs to the next heading. Words on the left of a line belong to the box at its right end.
- part: when a box takes only a piece of a name or an address. The entity and attribute are still those of the whole name or address. "First name and middle initial" is fullName with part "firstNames". Otherwise "whole". A foreign address is not the home address. All its boxes are entity "other", attribute "other", and detail says which part, such as "foreign postal code".
- Rows of a table: the first row has detail "1", the next one "2" and so on, also for who or what the row is about, such as "care provider 1". "Relationship to you" is attribute "relation" of that person. Two lines for one address in the same row are "streetAndUnit" and "cityStateZip".
- need: "person" if only a person can settle it. That is every box in a part that someone else fills in, such as a paid preparer or an office. It is also when they have to add, subtract, multiply, compare or look up something first, or copy the result of another line or form, and when the words before the box say that it belongs to a tick or a special case, such as "check the box and enter their name" or "If you checked this box, enter the name". That holds even when the name itself is well known. An amount that stands on a paper the person was given, such as a wage or bank statement, is never "person". "optional" if the box does not apply to everyone, such as a spouse, a foreign address, kinds of income, benefits, payments or losses that many people do not have, a whole part of the form that only some people complete, or the second and later rows of a table. "ask" is for what everyone who uses this form must fill in.`

export const describePage = (title: string, sketch: string, names: readonly string[]): string =>
  `Form: ${title}\nReturn these boxes only: ${names.join(', ')}\n\n${sketch}`
