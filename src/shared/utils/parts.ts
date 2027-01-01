import type { FieldPart } from '../constants/domain.ts'

type Address = { street: string; unit: string; city: string; state: string; zip: string }

const STATE_AND_ZIP = /^([A-Z]{2})\s+(\d{5}(?:-\d{4})?)$/
const UNIT = /^(?:apt\.?|apartment|unit|suite|ste\.?|#)\s*(.+)$/i
const UNIT_AT_END = /\s+((?:apt\.?|apartment|unit|suite|ste\.?|#)\s*\S+)$/i

/** Only an address that is clearly written the American way is taken apart. */
const parseAddress = (value: string): Address | null => {
  const pieces = value.split(',').map((piece) => piece.trim()).filter(Boolean)
  const [, state, zip] = pieces.at(-1)?.match(STATE_AND_ZIP) ?? []
  const city = pieces.at(-2)
  if (!state || !zip || !city || pieces.length < 3) return null
  const before = pieces.slice(0, -2)
  const unitPiece = before.slice(1).find((piece) => UNIT.test(piece))
  const line = before.filter((piece) => piece !== unitPiece).join(', ')
  const unitInLine = unitPiece ? undefined : line.match(UNIT_AT_END)?.[1]
  const unit = (unitPiece ?? unitInLine ?? '').replace(UNIT, '$1')
  return { street: unitInLine ? line.replace(UNIT_AT_END, '') : line, unit, city, state, zip }
}

const words = (value: string): string[] => value.trim().split(/\s+/)
const fromAddress = (read: (address: Address) => string) => (value: string): string => {
  const address = parseAddress(value)
  return address ? read(address) : ''
}

const TAKE: Record<FieldPart, (value: string) => string> = {
  whole: (value) => value,
  firstNames: (value) => words(value).slice(0, -1).join(' '),
  lastName: (value) => (words(value).length > 1 ? words(value).at(-1) ?? '' : ''),
  street: fromAddress(({ street }) => street),
  unit: fromAddress(({ unit }) => unit),
  streetAndUnit: fromAddress(({ street, unit }) => (unit ? `${street}, Apt ${unit}` : street)),
  city: fromAddress(({ city }) => city),
  state: fromAddress(({ state }) => state),
  zip: fromAddress(({ zip }) => zip),
  cityStateZip: fromAddress(({ city, state, zip }) => `${city}, ${state} ${zip}`),
}

/** What goes into one box. The fact stays whole, so changing an address changes every box that shows a piece of it. Empty if there is no such part. */
export const partOf = (value: string, part: FieldPart): string => TAKE[part](value)
