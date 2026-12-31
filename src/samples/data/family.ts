/** An invented family. No real person, number, address or account appears here. */
export const FAMILY = {
  student: { name: 'Aarav Sharma', born: '14 March 2019', gender: 'Male', nationality: 'Indian', blood: 'B positive' },
  father: { name: 'Rohan Sharma', phone: '+91 90000 14298', email: 'rohan.sharma@example.com', work: 'Civil engineer' },
  mother: { name: 'Neha Sharma', phone: '+91 90000 27731', email: 'neha.sharma@example.com', work: 'Pharmacist' },
  grandfather: {
    name: 'Suresh Sharma', relation: 'Grandfather', oldPhone: '+91 90000 55102', phone: '+91 90000 88410',
  },
  doctor: { name: 'Dr. Kavita Rao', phone: '+91 90000 66120' },
  address: {
    current: 'Flat 402, Palm Grove, HSR Layout, Bengaluru 560102',
    old: 'Flat 8, Rose Residency, Whitefield, Bengaluru 560066',
    permanent: 'B 21/88, Kamachha, Varanasi 221010',
  },
  school: { name: 'Green Valley School', previous: 'Little Oaks Primary School', className: 'Class 3' },
  health: { allergy: 'Peanuts (severe)', medication: 'Adrenaline auto-injector, kept in school bag' },
  bank: { name: 'Sample Bank, HSR Layout', account: '000012345678', ifsc: 'SAMP0000123' },
  fee: { amount: 'Rs. 48,500', due: '8 January 2027' },
} as const
