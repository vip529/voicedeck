import type { PaperSet } from '../types.ts'

/** An ordinary set: the documents agree, and two answers are simply not there. */
export const MOUNTAIN_TREK: PaperSet = {
  forms: {
    'trek-registration': {
      title: 'Trek registration', layout: 'grid', nameOf: (name) => `Text${name}`,
      pages: [[
        { title: 'Trekker', rows: [['Full name', '1'], ['Date of birth', '2'], ['WhatsApp number', '3'], ['Email address', '4'], ['Postal address', '5'], ['Blood group', '6']] },
        { title: 'Health', rows: [['Allergies', '7'], ['Medicines you carry', '8'], ['Medical conditions', '9'], ['Highest altitude reached before', '10']] },
        { title: 'Gear on hire', rows: [['Boot size', '11'], ['Jacket size', '12']], ticks: ['Sleeping bag', 'Walking poles'] },
        { title: 'Whom do we call if something goes wrong?', rows: [['Name', '13'], ['Relation', '14'], ['Phone', '15']] },
        { title: 'I accept the risks of the trek', rows: [['Signature of trekker', '16'], ['Date', '17']] },
      ]],
    },
    'travel-insurance': {
      title: 'Travel insurance request', layout: 'beside', nameOf: (name) => `ins_${name}`,
      pages: [[
        { title: 'Person to insure', rows: [['Name as in passport', 'q1'], ['Passport no.', 'q2', { width: 160 }], ['Passport valid until', 'q3', { width: 160 }], ['Nationality', 'q4', { width: 160 }], ['Born on', 'q5', { width: 160 }], ['Telephone', 'q6', { width: 160 }], ['E-mail', 'q7']] },
        { title: 'Trek to insure', rows: [['Name of the trek', 'q8'], ['Trek starts on', 'q9', { width: 160 }], ['Trek ends on', 'q10', { width: 160 }]] },
        { title: 'Health', rows: [['Conditions we should know of', 'q11', { several: true }]] },
        { title: 'Declaration', rows: [['Signed', 'q12'], ['On', 'q13', { width: 160 }]] },
      ]],
    },
    'guesthouse-booking': {
      title: 'Pine Ridge Guesthouse: booking', layout: 'above', nameOf: (name) => `untitled${name}`,
      pages: [[
        { title: 'Your stay', rows: [['Guest', '1'], ['Mobile', '2'], ['Check in', '3'], ['Check out', '4'], ['Number of guests', '5'], ['Second guest', '6']] },
        { title: 'Meals', rows: [['Food preference', '7'], ['Anything you cannot eat', '8']] },
      ]],
    },
  },
  documents: {
    'passport-details': {
      title: 'Passport details', size: 12,
      lines: ['Name: Meera Anand Kulkarni', 'Nationality: Indian', 'Date of birth: 17 September 1994', 'Passport number: X0000417', 'Issued: 4 February 2022', 'Valid until: 3 February 2032'],
    },
    'trek-voucher': {
      title: 'Your trek is confirmed', size: 11,
      lines: [
        'Issued 12 December 2026', '', 'Hello Meera,', '', 'You and Devika Shah are booked on the Hampta Pass trek in Himachal Pradesh, India.',
        'The trek starts on 14 May 2027 and ends on 19 May 2027.', '',
        'You both stay at Pine Ridge Guesthouse in Manali the night before and the night after:', 'check in on 13 May 2027, check out on 20 May 2027.',
      ],
    },
    'doctors-note': {
      title: 'Fitness certificate', size: 11,
      lines: [
        '2 December 2026', '', 'I examined Meera Kulkarni today. She is fit to trek up to 4,500 metres.', '', 'She has mild asthma and carries a salbutamol inhaler.',
        'She is allergic to peanuts.', 'Blood group: O negative', '', 'Dr Farah Siddiqui',
      ],
    },
    'about-me': {
      title: 'About me', size: 12,
      lines: [
        'Updated 10 December 2026', '', 'Phone: +91 90000 41726', 'Email: meera@kulkarni.example', 'Home: 7 Tamarind Court, Aundh, Pune 411007', 'Shoes and boots: UK size 6', 'I am vegetarian.',
        'In an emergency: my brother, Nikhil Kulkarni, +91 90000 53318',
      ],
    },
  },
}
