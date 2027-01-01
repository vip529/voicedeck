/** Cuts a list into parts of about this size. What belongs to the item before it, such as a cell in the same row, is never cut off. */
export const inParts = <T>(items: readonly T[], size: number, belongs: (item: T, before: T) => boolean = () => false): T[][] =>
  items.reduce<T[][]>((parts, item) => {
    const part = parts.at(-1)
    const before = part?.at(-1)
    if (part && before !== undefined && (part.length < size || belongs(item, before))) part.push(item)
    else parts.push([item])
    return parts
  }, [])
