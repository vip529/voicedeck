import { PDFDocument, StandardFonts } from 'pdf-lib'
import type { FormSpec } from '../types.ts'
import { INK, PAGE, SPACE, TYPE } from './style.ts'

const PDF_FIELD_PREFIX = 'Text'
const EPOCH = new Date('2026-12-26T00:00:00Z')

export const renderForm = async (spec: FormSpec, issuer: string): Promise<Uint8Array> => {
  const pdf = await PDFDocument.create()
  pdf.setTitle(spec.title)
  pdf.setCreationDate(EPOCH)
  pdf.setModificationDate(EPOCH)
  const page = pdf.addPage([PAGE.width, PAGE.height])
  const [serif, sans, bold] = await Promise.all([
    pdf.embedFont(StandardFonts.TimesRoman), pdf.embedFont(StandardFonts.Helvetica), pdf.embedFont(StandardFonts.HelveticaBold),
  ])
  const form = pdf.getForm()
  const inner = PAGE.width - PAGE.margin * 2
  const column = (inner + PAGE.gutter) / PAGE.columns
  let y = PAGE.height - PAGE.margin

  page.drawText(issuer, { x: PAGE.margin, y: y - 8, size: TYPE.subtitle, font: bold, color: INK.text })
  const codeWidth = sans.widthOfTextAtSize(spec.code, TYPE.footer)
  page.drawText(spec.code, { x: PAGE.width - PAGE.margin - codeWidth, y: y - 8, size: TYPE.footer, font: sans, color: INK.muted })
  page.drawText(spec.title, { x: PAGE.margin, y: y - 40, size: TYPE.title, font: serif, color: INK.text })
  page.drawText(spec.subtitle, { x: PAGE.margin, y: y - 56, size: TYPE.subtitle, font: sans, color: INK.muted })
  y -= SPACE.header

  let index = 0
  for (const section of spec.sections) {
    page.drawLine({ start: { x: PAGE.margin, y }, end: { x: PAGE.width - PAGE.margin, y }, thickness: 0.7, color: INK.rule })
    y -= SPACE.sectionTitle
    page.drawText(section.title, { x: PAGE.margin, y: y + SPACE.sectionRoom, size: TYPE.section, font: bold, color: INK.text })
    let used = 0
    for (const item of section.fields) {
      if (used + item.span > PAGE.columns) {
        used = 0
        y -= SPACE.labelGap + SPACE.fieldHeight + SPACE.rowGap
      }
      const x = PAGE.margin + used * column
      const width = item.span * column - PAGE.gutter
      page.drawText(item.label, { x, y: y - SPACE.labelGap, size: TYPE.label, font: sans, color: INK.muted })
      index += 1
      const input = form.createTextField(`${PDF_FIELD_PREFIX}${index}`)
      const box = { x, y: y - SPACE.labelGap - SPACE.labelRoom - SPACE.fieldHeight, width, height: SPACE.fieldHeight }
      page.drawRectangle({ ...box, borderWidth: 0.7, borderColor: INK.box })
      input.addToPage(page, {
        x: box.x + SPACE.inset, y: box.y + 1, width: box.width - SPACE.inset - 1, height: box.height - 2, borderWidth: 0, font: sans,
      })
      input.setFontSize(TYPE.value)
      used += item.span
    }
    y -= SPACE.labelGap + SPACE.fieldHeight + SPACE.sectionGap
  }
  return pdf.save()
}
