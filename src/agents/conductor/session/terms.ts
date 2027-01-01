import type { Attribute, Graph } from '../../../shared/contracts/document.ts'

/** Short sentences that are easily heard as something else, such as "and do everything". */
const COMMANDS = ['fill my forms', 'undo', 'undo that', 'undo everything', 'redo', 'redo everything', 'clear everything', 'start over', 'go ahead', 'use that one', 'skip that', 'show me both', 'emergency contact'] as const

/** What is said as a name. Numbers and dates are heard well without help. */
const NAMES: readonly Attribute[] = ['fullName', 'address', 'pickupPoint', 'previousSchool', 'bankName']

const PART_OF_ADDRESS = ','
const HAS_LETTERS = /\p{L}{3}/u
/** The speech service takes about 500 tokens, and works best with fewer than 50 terms. */
const MOST_TERMS = 45

/** Words to listen for: the commands, and the people and places in the papers. */
export const termsFor = ({ facts }: Graph): string[] => {
  const names = facts.filter(({ attribute }) => NAMES.includes(attribute))
    .flatMap(({ candidates }) => candidates.flatMap(({ value }) => value.split(PART_OF_ADDRESS)))
    .map((name) => name.trim()).filter((name) => HAS_LETTERS.test(name))
  return [...new Set([...COMMANDS, ...names])].slice(0, MOST_TERMS)
}
