import type { Field, Form } from '../../../shared/contracts/document.ts'
import { EXTENSIONS } from '../../../shared/constants/paths.ts'
import { factId } from '../../../shared/utils/facts.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { openPdf, readFields, readLines, readPageSize } from '../../../platform/pdf/read.ts'
import type { StoredFile } from '../../../platform/store/types.ts'
import { describeForm, FormReadingSchema, READ_FORM } from '../prompts/read-form.ts'
import { describeBoxes, titleOf } from './layout.ts'

const UNKNOWN = { entity: 'other', attribute: 'other', variant: 'none', purpose: 'general' } as const

export const readForm = async (llm: Llm, file: StoredFile, bytes: Uint8Array): Promise<{ form: Form; fields: Field[] }> => {
  const document = openPdf(bytes)
  const lines = readLines(document)
  const pdfFields = readFields(document)
  const boxes = describeBoxes(pdfFields, lines)
  const formId = file.name.slice(0, -EXTENSIONS.pdf.length)
  const title = titleOf(lines, formId)
  const reading = await llm.ask({
    system: READ_FORM, schema: FormReadingSchema, effort: 'smart', prompt: describeForm(title, boxes),
  })
  const meanings = new Map(reading.fields.map(({ name, ...meaning }) => [name, meaning]))
  const fields = pdfFields.map((pdfField, index): Field => {
    const id = `${formId}:${pdfField.name}`
    const meaning = meanings.get(pdfField.name) ?? UNKNOWN
    // Two boxes nobody understands are not the same question.
    const fact = meaning.attribute === 'other' ? id : factId(meaning)
    return {
      ...meaning, id, formId, pdfName: pdfField.name, page: pdfField.page, rect: pdfField.rect,
      label: boxes[index]?.label ?? pdfField.name, section: boxes[index]?.section ?? '', factId: fact,
    }
  })
  return { form: { id: formId, title, path: file.path, sha: file.sha, page: readPageSize(document) }, fields }
}
