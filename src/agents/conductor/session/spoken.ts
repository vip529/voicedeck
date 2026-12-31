import type { Attribute } from '../../../shared/contracts/document.ts'
import type { Language } from '../../../shared/contracts/session.ts'

const LAST_DIGITS = 4
const ENDING: Record<Language, (digits: string) => string> = {
  en: (digits) => `the one ending in ${digits}`,
  hi: (digits) => `${digits} पर ख़त्म होने वाला`,
}

/** Nobody wants to hear a whole phone number or postcode read out. */
export const spokenValue = (value: string, attribute: Attribute, language: Language): string => {
  if (attribute === 'phone' || attribute === 'accountNumber') {
    return ENDING[language](value.replace(/\D/g, '').slice(-LAST_DIGITS).split('').join(' '))
  }
  return attribute === 'address' ? value.split(',').slice(0, 2).join(',') : value
}

const LOCALE: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN' }
const MOMENT: Record<Language, (time: string, day: string | null) => string> = {
  en: (time, day) => `${day ? `on ${day} ` : ''}at ${time}`,
  hi: (time, day) => `${day ? `${day} को ` : ''}${time} बजे`,
}

/** "at 6:30 am", with the day in front if it is not today. Nothing for a moment that is unknown or already over. */
export const spokenMoment = (date: string | null, language: Language, timeZone: string, now = new Date()): string | null => {
  const moment = date ? new Date(date) : null
  if (!moment || moment <= now) return null
  const format = (value: Date, options: Intl.DateTimeFormatOptions): string => new Intl.DateTimeFormat(LOCALE[language], { ...options, timeZone }).format(value)
  const dayOf = (value: Date): string => format(value, { weekday: 'long', day: 'numeric', month: 'long' })
  return MOMENT[language](format(moment, { hour: 'numeric', minute: '2-digit' }), dayOf(moment) === dayOf(now) ? null : dayOf(moment))
}
