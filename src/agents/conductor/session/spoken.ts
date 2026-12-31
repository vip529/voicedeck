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
