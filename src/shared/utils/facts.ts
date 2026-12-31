import type { FactKey } from '../contracts/document.ts'

const NUMBER = /^\d+$/
const FIRST = '1'

/** Models write the same detail in slightly different ways. For people and attributes on the shared list only a number means anything. */
export const detailOf = ({ entity, attribute, detail }: Omit<FactKey, 'variant'>): string => {
  const plain = detail.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
  if (attribute === 'other' || entity === 'other') return plain
  return NUMBER.test(plain) && plain !== FIRST ? plain : ''
}

export const factId = (key: FactKey): string => [key.entity, key.attribute, key.variant, detailOf(key)].filter((part) => part !== '').join('.')

/** Two spellings of one value should not look like a conflict. */
export const normalise = (value: string): string => {
  const plain = value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
  const digits = plain.replace(/^91(?=\d{10}$)/, '')
  return /^\d+$/.test(digits) ? digits : plain
}

export const sameValue = (a: string, b: string): boolean => normalise(a) === normalise(b)

export const isPartOfName = (short: string, long: string): boolean => {
  const words = long.toLowerCase().split(/\s+/)
  const parts = short.toLowerCase().split(/\s+/)
  return parts.length < words.length && parts.every((part) => words.includes(part))
}
