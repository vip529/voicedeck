import type { Mail } from '../../../platform/mail/resend.ts'

const BILLING_PAGE = 'https://platform.claude.com/settings/billing'

export const OUT_OF_MONEY_MAIL: Mail = {
  subject: 'VoiceDeck has no money left',
  text: [
    'The API key behind VoiceDeck has no money left, or it has reached its spending limit.',
    'Visitors can still look at the forms, but VoiceDeck does not understand new sentences.',
    `To fix it, add money or raise the limit: ${BILLING_PAGE}`,
    'VoiceDeck then goes on by itself. You get this mail once each time the money runs out.',
  ].join('\n\n'),
}
