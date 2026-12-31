import { PDFDocument, StandardFonts } from 'pdf-lib'
import type { SourceSpec } from '../types.ts'
import { INK, PAGE, SPACE, TYPE } from './style.ts'

export const renderSource = async (spec: SourceSpec): Promise<Uint8Array> => {
  const pdf = await PDFDocument.create()
  pdf.setTitle(spec.title)
  pdf.setCreationDate(new Date(spec.date))
  pdf.setModificationDate(new Date(spec.date))
  const page = pdf.addPage([PAGE.width, PAGE.height])
  const [serif, sans, bold] = await Promise.all([
    pdf.embedFont(StandardFonts.TimesRoman), pdf.embedFont(StandardFonts.Helvetica), pdf.embedFont(StandardFonts.HelveticaBold),
  ])
  const right = PAGE.width - PAGE.margin
  let y = PAGE.height - PAGE.margin

  page.drawText(spec.issuer, { x: PAGE.margin, y: y - 8, size: TYPE.subtitle, font: bold, color: INK.text })
  page.drawText(spec.title, { x: PAGE.margin, y: y - 40, size: TYPE.title, font: serif, color: INK.text })
  page.drawText(`Date ${spec.date}`, { x: PAGE.margin, y: y - 56, size: TYPE.subtitle, font: sans, color: INK.muted })
  y -= SPACE.header

  for (const section of spec.sections) {
    page.drawLine({ start: { x: PAGE.margin, y }, end: { x: right, y }, thickness: 0.7, color: INK.rule })
    y -= SPACE.sectionTitle
    page.drawText(section.title, { x: PAGE.margin, y: y + SPACE.sectionRoom, size: TYPE.section, font: bold, color: INK.text })
    for (const item of section.rows) {
      y -= SPACE.sourceRow
      page.drawText(item.label, { x: PAGE.margin, y: y + 6, size: TYPE.label + 1, font: sans, color: INK.muted })
      page.drawText(item.value, { x: PAGE.margin + SPACE.sourceLabel, y: y + 6, size: TYPE.value, font: sans, color: INK.text })
    }
    y -= SPACE.sectionGap
  }
  page.drawText(spec.footer, { x: PAGE.margin, y: PAGE.margin, size: TYPE.footer, font: sans, color: INK.muted })
  return pdf.save()
}
