import type { PaperSet } from '../types.ts'

/** Two real forms of the US tax office, with an invented family. Numbers that start with 000 are never given to anyone. */
export const US_TAX: PaperSet = {
  blanks: ['form-1040', 'form-2441'],
  forms: {},
  documents: {
    'family-details': {
      title: 'Our family details', size: 11,
      lines: [
        'Updated 4 January 2025', '', 'Me: Maya Elena Torres', 'Born: March 9, 1988', 'Social security number: 000-00-4417', 'Occupation: Dental hygienist',
        'Phone: 555-0142', 'Email: maya@torres.example', '', 'Husband: Daniel Torres', 'His social security number: 000-00-8203', 'His occupation: Line cook', '',
        'We live at 218 Juniper Street, Apt 4B, Dayton, OH 45402.', 'Until June 2023 we lived at 77 Mill Road, Akron, OH 44301.', '',
        'Our children:', 'Sofia Torres, daughter, social security number 000-00-6150', 'Lucas Torres, son, social security number 000-00-6151',
      ],
    },
    'wage-statement': {
      title: 'Wage statement 2024', size: 10,
      lines: [
        'Employer: Bright Smile Dental LLC, 40 Main Street, Dayton, OH 45402', 'Employer identification number: 00-1112223', '',
        'Employee: Maya E. Torres', 'Wages, tips, other compensation: $41,300.00', 'Federal income tax withheld: $2,960.00', 'Issued 15 January 2025',
      ],
    },
    'day-care-receipt': {
      title: 'Day care receipt for 2024', size: 11,
      lines: [
        'Little Acorns Day Care', '1501 Maple Avenue, Dayton, OH 45405', 'Employer identification number: 00-4455667', '',
        'Received from Maya Torres in 2024:', 'Care of Sofia Torres: $2,400', 'Care of Lucas Torres: $3,100', 'Total paid: $5,500', '', 'Issued 8 January 2025',
      ],
    },
    'bank-interest': {
      title: 'Interest statement 2024', size: 11,
      lines: ['Gem City Credit Union', 'Account holder: Maya Torres', 'Taxable interest paid in 2024: $64.00', 'Routing number: 000000000', 'Account number: 5500 1288', 'Issued 20 January 2025'],
    },
  },
  answers: {
    'form-1040': {
      f1_04: 'Maya Elena', f1_05: 'Torres', f1_06: '000-00-4417', f1_07: 'Daniel', f1_08: 'Torres', f1_09: '000-00-8203',
      f1_10: '218 Juniper Street', f1_11: '4B', f1_12: 'Dayton', f1_13: 'OH', f1_14: '45402',
      f1_20: 'Sofia Torres', f1_21: '000-00-6150', f1_22: 'daughter', f1_23: 'Lucas Torres', f1_24: '000-00-6151', f1_25: 'son',
      f1_32: '$41,300.00', f1_43: '$64.00', f2_11: '$2,960.00', f2_25: '000000000', f2_26: '5500 1288',
      f2_33: 'Dental hygienist', f2_35: 'Line cook', f2_37: '555-0142', f2_38: 'maya@torres.example',
    },
    'form-2441': {
      f1_1: 'Maya Elena Torres', f1_2: '000-00-4417',
      f1_3: 'Little Acorns Day Care', f1_4: '1501 Maple Avenue', f1_5: 'Dayton, OH 45405', f1_6: '00-4455667', f1_7: '$5,500',
      f1_18: 'Sofia', f1_19: 'Torres', f1_20: '000-00-6150', f1_21: '$2,400', f1_22: 'Lucas', f1_23: 'Torres', f1_24: '000-00-6151', f1_25: '$3,100',
      f2_5: '$5,500',
    },
  },
}
