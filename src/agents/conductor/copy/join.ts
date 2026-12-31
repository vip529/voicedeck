/** One paragraph of the sentences that apply. */
export const sentences = (...parts: readonly (string | false)[]): string => parts.filter((part) => part !== false).join(' ')
