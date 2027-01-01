const REPEATS = { double: 2, triple: 3 } as const
const REPEATED_DIGIT = /\b(double|triple) (\d)\b/gi
const SPOKEN_DIGITS = /\b\d(?:,? \d)+\b/g

const HINDI_DIGITS = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ'] as const
const DIGIT_OF = new Map<string, number>([...HINDI_DIGITS.map((word, digit) => [word, digit] as const), ['पाँच', 5], ['छः', 6], ['छे', 6], ['छ', 6], ['ज़ीरो', 0], ['जीरो', 0]])
/** "एक दो" can also mean "one or two", so only a longer row is a number. */
const ENOUGH_DIGITS = 4
const HINDI_ROW = new RegExp(`(?<!\\p{L})(?:(?:${[...DIGIT_OF.keys()].join('|')})(?![\\p{L}\\p{M}])[, ]*){${ENOUGH_DIGITS},}`, 'gu')

/** "नौ आठ चार पांच कर दो" has a number in it, and then a word that only looks like one. */
const joinHindiDigits = (text: string): string => text.replace(HINDI_ROW, (row) => `${row.split(/[, ]+/).map((word) => DIGIT_OF.get(word) ?? '').join('')} `)

/** People say "9, double 0, 7 1". Joined into one number it is easier to read, and to count. */
export const joinSpokenDigits = (text: string): string => joinHindiDigits(text)
  .replace(REPEATED_DIGIT, (_all, word: string, digit: string) => Array(REPEATS[word.toLowerCase() as keyof typeof REPEATS]).fill(digit).join(' '))
  .replace(SPOKEN_DIGITS, (digits) => digits.replace(/\D/g, ''))
