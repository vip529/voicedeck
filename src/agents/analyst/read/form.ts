import type { FactKey, Field, Form, Purpose } from '../../../shared/contracts/document.ts'
import { idFromName } from '../../../shared/utils/files.ts'
import { factId } from '../../../shared/utils/facts.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { openPdf, readForm as readBoxes, readLines, readPageSizes } from '../../../platform/pdf/read.ts'
import type { StoredFile } from '../../../platform/store/types.ts'
import { describeForm, type FormBox, FormReadingSchema, READ_FORM } from '../prompts/read-form.ts'
import { describeBoxes, titleOf } from './layout.ts'

type Meaning = FactKey & { purpose: Purpose }

/** A long form is read in parts at the same time, which is faster and loses nothing. */
const BOXES_AT_ONCE = 24

const inParts = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))

const ask = async (llm: Llm, about: string, title: string, boxes: readonly FormBox[]): Promise<Map<string, Meaning>> => {
  const readings = await Promise.all(inParts(boxes, BOXES_AT_ONCE).map((part) => llm.ask({
    system: `${READ_FORM}\n${about}`, schema: FormReadingSchema, effort: 'smart', prompt: describeForm(title, part),
  })))
  return new Map(readings.flatMap(({ fields }) => fields).map(({ name, ...meaning }) => [name, meaning]))
}

export const readForm = async (llm: Llm, about: string, file: StoredFile, bytes: Uint8Array): Promise<{ form: Form; fields: Field[] }> => {
  const document = openPdf(bytes)
  const lines = readLines(document)
  const { fields: pdfFields, leftOut } = readBoxes(document)
  const formId = idFromName(file.name)
  const title = titleOf(lines, formId)
  const boxes = describeBoxes(pdfFields, lines)
  const meanings = await ask(llm, about, title, boxes)
  const fields = pdfFields.map(({ name, page, rect, kind }, index): Field => {
    const id = `${formId}:${name}`
    const { label, section } = boxes[index] ?? { label: name, section: '' }
    const read = meanings.get(boxes[index]?.name ?? '')
    // Two boxes nobody understands are not the same question, so each one is named after itself.
    const unnamed = !read || (read.attribute === 'other' && read.detail === '')
    const meaning: Meaning = {
      entity: 'other', variant: 'none', purpose: 'general', ...read,
      attribute: kind === 'signature' ? 'signature' : read?.attribute ?? 'other', detail: unnamed ? id : read.detail,
    }
    return { ...meaning, id, formId, pdfName: name, page, rect, label, section, factId: factId(meaning) }
  })
  return { form: { id: formId, title, path: file.path, sha: file.sha, pages: readPageSizes(document), leftOut }, fields }
}
