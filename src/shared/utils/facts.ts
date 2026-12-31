import type { FactKey } from '../contracts/document.ts'

export const factId = ({ entity, attribute, variant }: FactKey): string => [entity, attribute, variant].join('.')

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
