import { getSealCode } from '../store/chain.js';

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

export const INITIAL_ENTRY_TEMPLATES = [
  {
    id: 'clip-1',
    time: '09:18',
    lat: 12.9345,
    lng: 77.6266,
    type: 'waiting',
    place: 'Empire Restaurant, Koramangala 5th Block',
    orderId: '3892',
    stopMinutes: 14,
    amount: 45,
    transcript:
      'Empire Restaurant pe 14 minute se khada hoon, counter wale bol rahe hain abhi pack ho raha hai.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
  },
  {
    id: 'clip-2',
    time: '10:44',
    lat: 12.9166,
    lng: 77.6101,
    type: 'customer',
    place: 'BTM 2nd Stage, 16th Main',
    orderId: '4019',
    stopMinutes: 9,
    amount: 30,
    transcript:
      'Customer phone nahi utha raha, apartment guard bina OTP ke gate ke andar nahi jaane de raha.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
  },
  {
    id: 'clip-3',
    time: '11:30',
    lat: 12.9121,
    lng: 77.6446,
    type: 'penalty',
    place: 'HSR Layout Sector 2',
    orderId: '4105',
    stopMinutes: 0,
    amount: 120,
    transcript:
      'Outer Ring Road jam ki wajah se late hua, app ne bina sune ₹120 penalty kaat li.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
  },
  {
    id: 'clip-4',
    time: '12:15',
    lat: 12.9718,
    lng: 77.6012,
    type: 'payment',
    place: 'Truffles, St. Marks Road',
    orderId: '4211',
    stopMinutes: 6,
    amount: 85,
    transcript:
      'COD order tha, customer ne ₹85 kam diye aur UPI baad mein bhejunga bol ke darwaza band kar liya.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
  },
  {
    id: 'clip-5',
    time: '13:05',
    lat: 12.9363,
    lng: 77.6285,
    type: 'accident',
    place: 'Sony World Signal, Koramangala',
    orderId: '4308',
    stopMinutes: 11,
    amount: 0,
    transcript:
      'Sony Signal pe auto ne side se halka touch kiya, handle check karne ke liye 11 minute ruka.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
  },
  {
    id: 'clip-6',
    time: '14:15',
    lat: 12.9341,
    lng: 77.6213,
    type: 'waiting',
    place: 'Meghana Foods, Koramangala',
    orderId: '4417',
    stopMinutes: 22,
    amount: 60,
    transcript:
      'Meghana Foods Koramangala mein order 4417 ke liye 22 minute se ruka hoon, kitchen mein bahut rush hai.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
  },
  {
    id: 'clip-7',
    time: '14:38',
    lat: 12.9226,
    lng: 77.6174,
    type: 'waiting',
    place: 'A2B Veg, Madiwala',
    orderId: '4489',
    stopMinutes: 10,
    amount: 0,
    transcript:
      'Madiwala A2B ke bahar pickup bay band tha, order milne mein 10 minute extra lag gaye.',
    lang: 'hi-IN',
    source: 'rules',
    confirmed: true,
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

export function formatTime12h(timeStr) {
  if (!timeStr) return '--:--';
  const match = String(timeStr).match(/^(\d{1,2}):(\d{2})/);
  if (!match) {
    const d = new Date(timeStr);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    }
    return String(timeStr);
  }
  const hour24 = Number(match[1]);
  const mins = match[2];
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${mins} ${period}`;
}

export const COMPLAINT_PLATFORMS = [
  'Swiggy',
  'Zomato',
  'Zepto',
  'Blinkit',
  'Karnataka gig worker portal',
  'Union',
];

export const ZOMATO_HOURLY_RATE_INR = 102;

export function computeShiftStats(entries) {
  const totalWaitMin = entries.reduce(
    (sum, item) => sum + (Number(item.stopMinutes ?? item.durationMin) || 0),
    0
  );
  const waitingMinutes = entries.reduce(
    (sum, item) =>
      item.type === 'waiting'
        ? sum + (Number(item.stopMinutes ?? item.durationMin) || 0)
        : sum,
    0
  );
  const effectiveWaitMinutes = waitingMinutes > 0 ? waitingMinutes : totalWaitMin;
  const waitLossInr = Math.round(
    effectiveWaitMinutes * (ZOMATO_HOURLY_RATE_INR / 60)
  );
  const penaltyCount = entries.filter((item) => item.type === 'penalty').length;
  const totalLostInr = entries.reduce(
    (sum, item) => sum + (Number(item.amount ?? item.amountInr) || 0),
    0
  );
  return {
    totalWaitMin,
    waitingMinutes: effectiveWaitMinutes,
    waitLossInr,
    penaltyCount,
    totalEntries: entries.length,
    totalLostInr,
  };
}

export function buildHisaabSpokenSummary(stats) {
  const mins = stats.waitingMinutes ?? stats.totalWaitMin ?? 0;
  const loss = stats.waitLossInr ?? Math.round(mins * (102 / 60));
  const penaltyPart =
    stats.penaltyCount > 0
      ? ` ${stats.penaltyCount === 1 ? 'Ek' : stats.penaltyCount} penalty dispute kar sakte ho.`
      : '';
  return `Aaj aapne ${mins} minute free mein wait kiya, lagbhag ${loss} rupaye ka nuksaan.${penaltyPart}`;
}

export function buildComplaintText(
  entries,
  stats,
  chainVerified,
  platform = 'Swiggy',
  verifiedAt = null
) {
  const verifiedLabel =
    verifiedAt ||
    new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

  const rows = entries.map((e) => {
    const order = e.orderId || e.order || '----';
    const mins = Number(e.stopMinutes ?? e.durationMin) || 0;
    const typeLabel = EVENT_TYPES[e.type]?.en || 'Other';
    const seal = getSealCode(e.hash);
    return `${e.time} | ${e.place || 'Unknown'} | ${typeLabel} | ${mins}m | #${order} | ${seal}`;
  });

  const lines = [
    `To: ${platform} Partner Grievance & Rider Support`,
    `From: ${RIDER_PROFILE.name} (${RIDER_PROFILE.riderId}) · ${RIDER_PROFILE.zone}`,
    `Date: ${RIDER_PROFILE.shiftDate}`,
    '',
    'Subject: Request for Wait-Time Compensation & Penalty Reversal',
    '',
    `Dear ${platform} Team,`,
    '',
    `During my delivery shift on ${RIDER_PROFILE.shiftDate}, my Trail black-box log recorded ${stats.totalEntries} verified events totalling ${stats.waitingMinutes ?? stats.totalWaitMin} minutes of uncompensated waiting (approx. Rs. ${stats.waitLossInr} lost earnings at Rs. 102/hr) and Rs. ${stats.totalLostInr} in disputed deductions/shortfalls. Kindly review the tamper-evident log below and credit the due amount.`,
    '',
    'EVIDENCE TABLE (Time | Place | Type | Duration | Order | Seal):',
    ...rows,
    '',
    chainVerified
      ? `Chain verified at ${verifiedLabel}`
      : `Chain check failed at ${verifiedLabel}`,
    `SEALED · ${stats.totalEntries} entries · ${chainVerified ? 'chain verified' : 'chain broken'}`,
  ];
  return lines.join('\n');
}
