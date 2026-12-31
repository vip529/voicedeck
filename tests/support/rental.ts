import { PDFDocument, StandardFonts } from 'pdf-lib'

/** Papers that have nothing to do with a school, and look nothing like the samples. Every name and number is invented. */
const LETTER = { width: 612, height: 792 } as const
const MARGIN = 54

type Row = readonly [label: string, name: string, extra?: { width?: number; limit?: number; several?: boolean }]
type Section = { title: string; rows: readonly Row[]; ticks?: readonly string[] }
type FormSpec = { title: string; prefix: string; pages: readonly (readonly Section[])[]; beside: boolean }

const FORMS: Record<string, FormSpec> = {
  'rental-application': {
    title: 'Application to rent', prefix: 'topmost[0].Page', beside: true,
    pages: [
      [
        { title: 'Applicant', rows: [['Your full legal name', 'f1'], ['Born on', 'f2', { width: 120 }], ['Driving licence no.', 'f3', { width: 160, limit: 9 }], ['Mobile', 'f4', { width: 160 }], ['E-mail', 'f5']] },
        { title: 'Where you live now', rows: [['Street, city and postcode', 'f6'], ['Monthly rent', 'f7', { width: 120 }], ['Landlord or agent', 'f8'], ['Their telephone', 'f9', { width: 160 }], ['Reason for moving', 'f10', { several: true }]] },
        { title: 'Household', rows: [['Name of second applicant', 'f11'], ['Pets (kind and name)', 'f12']], ticks: ['Smoker', 'Non-smoker'] },
      ],
      [
        { title: 'Work and income', rows: [['Employed by', 'g1'], ['Position held', 'g2'], ['Since', 'g3', { width: 120 }], ['Gross yearly salary', 'g4', { width: 160 }], ['Manager to contact', 'g5']] },
        { title: 'Someone to call', rows: [['Name', 'g6'], ['Relationship to you', 'g7', { width: 160 }], ['Telephone', 'g8', { width: 160 }]] },
        { title: 'Vehicle', rows: [['Registration plate', 'g9', { width: 120 }]], ticks: ['I agree to a credit check'] },
        { title: 'Declaration', rows: [['Signed', 'g10'], ['Date', 'g11', { width: 120 }]] },
      ],
    ],
  },
  'contents-insurance': {
    title: 'Contents insurance proposal', prefix: 'field_', beside: false,
    pages: [[
      { title: 'Policyholder', rows: [['Policyholder', 'a'], ['Date of birth', 'b'], ['Contact number', 'c'], ['Address of the insured home', 'd'], ['Occupation', 'e'], ['Employer', 'f']] },
      { title: 'Cover', rows: [['Animals living in the home', 'g'], ['Value of the bicycle', 'h'], ['Bicycle frame number', 'i']] },
      { title: 'Signature', rows: [['Signature of policyholder', 'j'], ['Signed on', 'k']] },
    ]],
  },
  'climbing-club': {
    title: 'Climbing club membership', prefix: 'm.', beside: false,
    pages: [[
      { title: 'Member', rows: [['Member name', '1'], ['Email for the newsletter', '2'], ['Phone', '3'], ['Home address', '4'], ['Blood type', '5'], ['Allergies we should know about', '6']] },
      { title: 'In case of an accident', rows: [['Emergency contact', '7'], ['Emergency phone', '8'], ['How are they related to you?', '9']] },
    ]],
  },
}

const DOCUMENTS: Record<string, { title: string; size: number; lines: readonly string[] }> = {
  'employment-letter': {
    title: 'Confirmation of employment', size: 11,
    lines: [
      'Harbour & Finch Ltd, 12 Quay Street, Bristol BS1 4XY', '3 November 2026', '',
      'To whom it may concern,', '',
      'We confirm that Nadia Okafor has worked for Harbour & Finch Ltd as a', 'Senior Set Designer since 14 March 2022. Her position is permanent and full time.',
      'Her gross annual salary is £46,500.', '', 'Please contact her manager, Tom Reddy, with any questions.', '', 'Kind regards,', 'Priya Nair, People team',
    ],
  },
  'tenancy-agreement': {
    title: 'Tenancy agreement', size: 10,
    lines: [
      'Dated 1 June 2024', '', 'Landlord:  Colin Marsh', 'Landlord phone:  0117 496 0182', 'Tenant:  Nadia Okafor', 'Property:  Flat 3, 48 Alma Road, Bristol BS8 2DJ',
      'Rent:  £1,150 per month', 'Term:  12 months, then monthly', '', 'The tenant may keep one cat, called Biscuit, at the property.',
    ],
  },
  'driving-licence': {
    title: 'Driving licence details', size: 12,
    lines: ['Issued 9 August 2023', '', 'Name   Nadia Chidinma Okafor', 'Date of birth   22 May 1991', 'Licence number   OKA-915-22', 'Vehicle registered   AB23 NKO (Fiat 500)'],
  },
  'personal-notes': {
    title: 'My details', size: 12,
    lines: [
      'Updated 2 December 2026', '', 'Mobile: 07700 900461', 'Email: nadia@okafor.example', 'Partner: Leo Brandt', 'If something happens to me: Ifeoma Okafor (sister), 07700 900873',
      'Blood group: B positive', 'Allergic to: penicillin', 'Bike: Trek, worth £900',
    ],
  },
}

const renderForm = async ({ title, prefix, pages, beside }: FormSpec): Promise<Uint8Array> => {
  const pdf = await PDFDocument.create()
  const [sans, bold] = await Promise.all([pdf.embedFont(StandardFonts.Helvetica), pdf.embedFont(StandardFonts.HelveticaBold)])
  const form = pdf.getForm()
  pages.forEach((sections, pageIndex) => {
    const page = pdf.addPage([LETTER.width, LETTER.height])
    let y = LETTER.height - MARGIN
    if (pageIndex === 0) page.drawText(title, { x: MARGIN, y: y - 14, size: 20, font: bold })
    y -= 44
    for (const { title: heading, rows, ticks = [] } of sections) {
      page.drawText(heading, { x: MARGIN, y, size: 13, font: bold })
      y -= beside ? 26 : 30
      for (const [label, name, { width = 330, limit, several = false } = {}] of rows) {
        const height = several ? 40 : 17
        page.drawText(label, { x: MARGIN, y: beside ? y + 4 : y + 6, size: 9, font: sans })
        const input = form.createTextField(`${prefix}${beside ? `${pageIndex + 1}[0].${name}[0]` : name}`)
        if (limit) input.setMaxLength(limit)
        if (several) input.enableMultiline()
        input.addToPage(page, { x: beside ? MARGIN + 150 : MARGIN, y: (beside ? y : y - 16) - (height - 17), width, height, font: sans, borderWidth: 0.6 })
        input.setFontSize(10)
        y -= (beside ? 27 : 42) + height - 17
      }
      ticks.forEach((tick, index) => {
        form.createCheckBox(`${prefix}tick${pageIndex}${index}`).addToPage(page, { x: MARGIN + index * 130, y, width: 11, height: 11 })
        page.drawText(tick, { x: MARGIN + 18 + index * 130, y: y + 2, size: 9, font: sans })
      })
      y -= ticks.length > 0 ? 38 : 14
    }
  })
  return pdf.save()
}

const renderDocument = async ({ title, size, lines }: (typeof DOCUMENTS)[string]): Promise<Uint8Array> => {
  const pdf = await PDFDocument.create()
  const [serif, bold] = await Promise.all([pdf.embedFont(StandardFonts.TimesRoman), pdf.embedFont(StandardFonts.TimesRomanBold)])
  const page = pdf.addPage([LETTER.width, LETTER.height])
  page.drawText(title, { x: MARGIN, y: LETTER.height - 80, size: 18, font: bold })
  lines.forEach((line, index) => page.drawText(line, { x: MARGIN, y: LETTER.height - 120 - index * size * 1.6, size, font: serif }))
  return pdf.save()
}

type Papers = readonly (readonly [name: string, bytes: Uint8Array])[]

export const renderRental = async (): Promise<{ forms: Papers; documents: Papers }> => ({
  forms: await Promise.all(Object.entries(FORMS).map(async ([id, spec]) => [`${id}.pdf`, await renderForm(spec)] as const)),
  documents: await Promise.all(Object.entries(DOCUMENTS).map(async ([id, spec]) => [`${id}.pdf`, await renderDocument(spec)] as const)),
})
