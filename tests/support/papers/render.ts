import { readFile } from 'node:fs/promises'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { EXTENSIONS } from '../../../src/shared/constants/paths.ts'
import { type Layout, LAYOUTS } from './layouts.ts'
import type { DocumentSpec, FormSpec, Papers, PaperSet } from './types.ts'

const BLANKS = new URL('../../../examples/us-tax/forms/', import.meta.url)

const LETTER = { width: 612, height: 792 } as const
const MARGIN = 54
const GUTTER = 24
const TEXT = { title: 20, heading: 13, label: 9, value: 10 } as const
const BOX = { width: 330, height: 17, tall: 40, border: 0.6 } as const
const TICK = { size: 11, apart: 130, gap: 38 } as const
const SECTION_GAP = 14
const SHEET = { title: 18, titleY: 80, textY: 120, leading: 1.6 } as const

const columnWidth = (LETTER.width - 2 * MARGIN - GUTTER) / 2

const renderForm = async ({ title, layout: layoutId, nameOf, pages }: FormSpec): Promise<Uint8Array> => {
  const layout: Layout = LAYOUTS[layoutId]
  const pdf = await PDFDocument.create()
  const [sans, bold] = await Promise.all([pdf.embedFont(StandardFonts.Helvetica), pdf.embedFont(StandardFonts.HelveticaBold)])
  const form = pdf.getForm()
  pages.forEach((sections, pageIndex) => {
    const page = pdf.addPage([LETTER.width, LETTER.height])
    let y = LETTER.height - MARGIN
    if (pageIndex === 0) page.drawText(title, { x: MARGIN, y: y - SECTION_GAP, size: TEXT.title, font: bold })
    y -= 44
    for (const { title: heading, rows, ticks = [] } of sections) {
      page.drawText(heading, { x: MARGIN, y, size: TEXT.heading, font: bold })
      y -= layout.heading
      rows.forEach(([label, name, { width = BOX.width, limit, several = false } = {}], index) => {
        const column = index % layout.columns
        const x = MARGIN + column * (columnWidth + GUTTER)
        const height = several ? BOX.tall : BOX.height
        const extra = height - BOX.height
        page.drawText(label, { x: x + layout.label.x, y: y + layout.label.y, size: TEXT.label, font: sans })
        const input = form.createTextField(nameOf(name, pageIndex))
        if (limit) input.setMaxLength(limit)
        if (several) input.enableMultiline()
        input.addToPage(page, {
          x: x + layout.box.x, y: y + layout.box.y - extra, height, font: sans, borderWidth: BOX.border,
          width: layout.columns > 1 ? Math.min(width, columnWidth) : width,
        })
        input.setFontSize(TEXT.value)
        if (column === layout.columns - 1 || index === rows.length - 1) y -= layout.step + extra
      })
      ticks.forEach((tick, index) => {
        const x = MARGIN + index * TICK.apart
        form.createCheckBox(nameOf(`tick${index}`, pageIndex)).addToPage(page, { x, y, width: TICK.size, height: TICK.size })
        page.drawText(tick, { x: x + 18, y: y + 2, size: TEXT.label, font: sans })
      })
      y -= ticks.length > 0 ? TICK.gap : SECTION_GAP
    }
  })
  return pdf.save()
}

const renderDocument = async ({ title, size, lines }: DocumentSpec): Promise<Uint8Array> => {
  const pdf = await PDFDocument.create()
  const [serif, bold] = await Promise.all([pdf.embedFont(StandardFonts.TimesRoman), pdf.embedFont(StandardFonts.TimesRomanBold)])
  const page = pdf.addPage([LETTER.width, LETTER.height])
  page.drawText(title, { x: MARGIN, y: LETTER.height - SHEET.titleY, size: SHEET.title, font: bold })
  lines.forEach((line, index) =>
    page.drawText(line, { x: MARGIN, y: LETTER.height - SHEET.textY - index * size * SHEET.leading, size, font: serif }))
  return pdf.save()
}

const renderAll = <Spec>(specs: Record<string, Spec>, render: (spec: Spec) => Promise<Uint8Array>) =>
  Promise.all(Object.entries(specs).map(async ([id, spec]) => [`${id}${EXTENSIONS.pdf}`, await render(spec)] as const))

const readBlank = async (id: string) => {
  const name = `${id}${EXTENSIONS.pdf}`
  return [name, new Uint8Array(await readFile(new URL(name, BLANKS)))] as const
}

export const renderPapers = async ({ blanks = [], forms, documents }: PaperSet): Promise<Papers> => ({
  forms: [...await Promise.all(blanks.map(readBlank)), ...await renderAll(forms, renderForm)],
  documents: await renderAll(documents, renderDocument),
})
