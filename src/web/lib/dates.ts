const FORMAT = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

export const formatDate = (date: string): string => {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? date : FORMAT.format(parsed)
}
