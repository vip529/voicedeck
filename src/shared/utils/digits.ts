const REPEATS = { double: 2, triple: 3 } as const
const REPEATED_DIGIT = /\b(double|triple) (\d)\b/gi
const SPOKEN_DIGITS = /\b\d(?:,? \d)+\b/g

/** People say "9, double 0, 7 1". Joined into one number it is easier to read, and to count. */
export const joinSpokenDigits = (text: string): string => text
  .replace(REPEATED_DIGIT, (_all, word: string, digit: string) => Array(REPEATS[word.toLowerCase() as keyof typeof REPEATS]).fill(digit).join(' '))
  .replace(SPOKEN_DIGITS, (digits) => digits.replace(/\D/g, ''))
