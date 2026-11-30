export const EVENT_TYPES = {
  waiting: {
    id: 'waiting',
    color: '#F5B700',
    hi: 'Intezaar',
    hiDeva: 'इंतज़ार',
    en: 'Waiting',
  },
  penalty: {
    id: 'penalty',
    color: '#FF4D4D',
    hi: 'Katoti / Penalty',
    hiDeva: 'कटौती / जुर्माना',
    en: 'Penalty',
  },
  customer: {
    id: 'customer',
    color: '#4DA3FF',
    hi: 'Grahak masla',
    hiDeva: 'ग्राहक समस्या',
    en: 'Customer',
  },
  accident: {
    id: 'accident',
    color: '#C77DFF',
    hi: 'Haadsa / Traffic',
    hiDeva: 'हादसा / ट्रैफ़िक',
    en: 'Accident',
  },
  payment: {
    id: 'payment',
    color: '#3DDC97',
    hi: 'Paisa / COD',
    hiDeva: 'पेमेंट / कैश',
    en: 'Payment',
  },
  other: {
    id: 'other',
    color: '#9A9FA8',
    hi: 'Anya',
    hiDeva: 'अन्य',
    en: 'Other',
  },
};

export const RIDER_PROFILE = {
  riderId: 'BLR-RDR-8842',
  name: 'Ramesh Kumar',
  zone: 'BLR · KORAMANGALA',
  shiftDate: '30 Nov 2026',
  shiftStart: '09:00',
};

export const INITIAL_ENTRIES = [
  {
    id: 'clip-1',
    time: '09:18',
    type: 'waiting',
    place: 'Empire Restaurant, Koramangala 5th Block',
    order: '3892',
    durationMin: 14,
    amountInr: 45,
    transcript:
      'Empire Restaurant pe 14 minute se khada hoon, counter wale bol rahe hain abhi pack ho raha hai.',
    seal: '#7C1E',
    prevSeal: '#0000',
  },
  {
    id: 'clip-2',
    time: '10:44',
    type: 'customer',
    place: 'BTM 2nd Stage, 16th Main',
    order: '4019',
    durationMin: 9,
    amountInr: 30,
    transcript:
      'Customer phone nahi utha raha, apartment guard bina OTP ke gate ke andar nahi jaane de raha.',
    seal: '#9B42',
    prevSeal: '#7C1E',
  },
  {
    id: 'clip-3',
    time: '11:30',
    type: 'penalty',
    place: 'HSR Layout Sector 2',
    order: '4105',
    durationMin: 0,
    amountInr: 120,
    transcript:
      'Outer Ring Road jam ki wajah se late hua, app ne bina sune ₹120 penalty kaat li.',
    seal: '#D418',
    prevSeal: '#9B42',
  },
  {
    id: 'clip-4',
    time: '12:15',
    type: 'payment',
    place: 'Truffles, St. Marks Road',
    order: '4211',
    durationMin: 6,
    amountInr: 85,
    transcript:
      'COD order tha, customer ne ₹85 kam diye aur UPI baad mein bhejunga bol ke darwaza band kar liya.',
    seal: '#E20A',
    prevSeal: '#D418',
  },
  {
    id: 'clip-5',
    time: '13:05',
    type: 'accident',
    place: 'Sony World Signal, Koramangala',
    order: '4308',
    durationMin: 11,
    amountInr: 0,
    transcript:
      'Sony Signal pe auto ne side se halka touch kiya, handle check karne ke liye 11 minute ruka.',
    seal: '#5F8C',
    prevSeal: '#E20A',
  },
  {
    id: 'clip-6',
    time: '13:52',
    type: 'waiting',
    place: 'Meghana Foods, Koramangala',
    order: '4417',
    durationMin: 22,
    amountInr: 60,
    transcript:
      'Meghana Foods Koramangala mein order 4417 ke liye 22 minute se ruka hoon, kitchen mein bahut rush hai.',
    seal: '#A3F9',
    prevSeal: '#5F8C',
  },
  {
    id: 'clip-7',
    time: '14:38',
    type: 'waiting',
    place: 'A2B Veg, Madiwala',
    order: '4489',
    durationMin: 10,
    amountInr: 0,
    transcript:
      'Madiwala A2B ke bahar pickup bay band tha, order milne mein 10 minute extra lag gaye.',
    seal: '#F12D',
    prevSeal: '#A3F9',
  },
];

export const DEMO_CAPTURE_BY_TYPE = {
  waiting: {
    type: 'waiting',
    place: 'Meghana Foods, Koramangala',
    order: '4417',
    durationMin: 22,
    amountInr: 60,
    transcript:
      'Meghana Foods Koramangala mein order 4417 ke liye 22 minute se khada hoon, counter pe abhi tak packet nahi aaya.',
  },
  penalty: {
    type: 'penalty',
    place: 'Empire Restaurant, Indiranagar',
    order: '4522',
    durationMin: 8,
    amountInr: 100,
    transcript:
      'Restaurant delay ki wajah se dispatch late hua par app ne ₹100 late penalty laga di.',
  },
  customer: {
    type: 'customer',
    place: 'Koramangala 4th Block, 80 Feet Rd',
    order: '4530',
    durationMin: 12,
    amountInr: 35,
    transcript:
      'Customer galat pin location pe tha aur call pick nahi kar raha, 12 minute gate pe intezaar kiya.',
  },
  accident: {
    type: 'accident',
    place: 'Silk Board Junction, Bengaluru',
    order: '4541',
    durationMin: 15,
    amountInr: 0,
    transcript:
      'Baarish mein Silk Board ke paas bike slip hui, chhoti kharoch hai, 15 minute side mein ruka.',
  },
  payment: {
    type: 'payment',
    place: 'HSR Layout 27th Main',
    order: '4556',
    durationMin: 7,
    amountInr: 95,
    transcript:
      'Cash on delivery ₹95 change dispute hua, customer UPI fail dikha ke payment pending chhod gaya.',
  },
};

export function createSealCode(entry, prevSeal = '#0000') {
  const raw = `${prevSeal}|${entry.time}|${entry.type}|${entry.place}|${entry.order}|${entry.durationMin}|${entry.amountInr}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = ((hash >>> 0) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `#${hex}`;
}

export function computeShiftStats(entries) {
  const totalWaitMin = entries.reduce((sum, item) => sum + (Number(item.durationMin) || 0), 0);
  const totalLostInr = entries.reduce((sum, item) => sum + (Number(item.amountInr) || 0), 0);
  return {
    totalWaitMin,
    totalEntries: entries.length,
    totalLostInr,
  };
}

export function buildComplaintText(entries, stats, chainVerified) {
  const lines = [
    'OFFICIAL RIDER SHIFT DISPUTE & EVIDENCE RECORD',
    `Rider: ${RIDER_PROFILE.name} (${RIDER_PROFILE.riderId})`,
    `Zone: ${RIDER_PROFILE.zone} | Date: ${RIDER_PROFILE.shiftDate}`,
    '',
    `Summary: ${stats.totalEntries} sealed events logged during active shift. Total uncompensated stop/wait time: ${stats.totalWaitMin} mins. Total disputed deduction / cash shortfall: Rs. ${stats.totalLostInr}.`,
    '',
    'EVIDENCE LOG:',
    ...entries.map(
      (e) =>
        `${e.time} | ${EVENT_TYPES[e.type]?.en.toUpperCase()} | ${e.place} | #${e.order} | ${e.durationMin}m | Rs.${e.amountInr} | ${e.seal}`
    ),
    '',
    `STAMP: SEALED · ${stats.totalEntries} entries · ${chainVerified ? 'chain verified' : 'chain pending check'}`,
  ];
  return lines.join('\n');
}
