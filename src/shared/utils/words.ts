const NOT_A_WORD = /[^\p{L}\p{M}\p{N}\s]/gu

/** Lower case, without punctuation, so that the same sentence always looks the same. */
export const plainWords = (text: string): string[] => text.toLowerCase().replace(NOT_A_WORD, ' ').split(/\s+/).filter((word) => word !== '')
