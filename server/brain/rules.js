const ALLOWED_TYPES = new Set([
  'waiting',
  'penalty',
  'customer',
  'accident',
  'payment',
  'other',
]);

const TYPE_PATTERNS = {
  waiting: [
    { re: /khana\s+ready\s+nahi/i, w: 3 },
    { re: /खाना\s+तैयार\s+नहीं|खाना\s+रेडी\s+नहीं|रेडी\s+नहीं/, w: 3 },
    { re: /\bready\s+nahi\b/i, w: 2.5 },
    { re: /\bpack\s+nahi\b/i, w: 2.5 },
    { re: /\b(waiting|wait|waited)\b/i, w: 2 },
    { re: /\b(intezaar|intezar)\b/i, w: 2 },
    { re: /इंतज़ार|इंतजार|वेटिंग|वेट/, w: 2 },
    { re: /\b(ruk|ruka|ruke|ruki)\b/i, w: 2 },
    { re: /रुका|रुके|रुकी|रुक/, w: 2 },
    { re: /\b(late|delay|delayed|khada|khade)\b/i, w: 1.5 },
    { re: /लेट|डिले|खड़ा|खड़े/, w: 1.5 },
    { re: /\bkitchen\b|किचन/i, w: 1.2 },
  ],
  penalty: [
    { re: /\bpais[ae]\s+kat\w*\b/i, w: 3 },
    { re: /पैसे?\s+कट/, w: 3 },
    { re: /\b(kaat\s+li\w*|katoti)\b/i, w: 2.5 },
    { re: /काट\s*ली|काट\s*लि|काटी|कटौती|जुर्माना|फाइन|पेनल्टी|पैनल्टी/, w: 2.5 },
    { re: /\b(penalty|penalties|fine|fined|deduct|deducted|deduction)\b/i, w: 2.5 },
    { re: /\b(kata|kati|kaat|kat)\b/i, w: 2 },
  ],
  customer: [
    { re: /\b(galat\s+address|wrong\s+address)\b/i, w: 3 },
    { re: /\b(phone\s+nahi\s+utha\w*|call\s+nahi\s+utha\w*|call\s+pick\s+nahi)\b/i, w: 3 },
    { re: /फ़ोन\s+नहीं\s+उठा|फोन\s+नहीं\s+उठा|कॉल\s+नहीं\s+उठा|गलत\s+पता|गलत\s+एड्रेस/, w: 3 },
    { re: /\b(customer|grahak|address)\b/i, w: 2 },
    { re: /ग्राहक|कस्टमर|पता|एड्रेस/, w: 2 },
    { re: /\b(guard|gate|otp|pin\s+galat|wrong\s+pin|unreachable)\b|गार्ड|गेट|ओटीपी/i, w: 1.5 },
  ],
  accident: [
    { re: /\b(accident|takkar|haadsa|hadsa|chot|slip)\b/i, w: 3 },
    { re: /हादसा|टक्कर|चोट|एक्सीडेंट|स्लिप/, w: 3 },
    { re: /\b(thok\w*|gir|gira|giri|injured|hospital)\b/i, w: 2 },
    { re: /गिर|ठोक/, w: 2 },
  ],
  payment: [
    { re: /\bpais[ae]\s+nahi\s+aay[ae]\b/i, w: 3 },
    { re: /पैसे?\s+नहीं\s+आए|पैसा\s+नहीं\s+आया/, w: 3 },
    { re: /\b(payment|payout|incentive|bhugtan)\b/i, w: 2.5 },
    { re: /पेमेंट|पेआउट|इंसेंटिव|भुगतान/, w: 2.5 },
    { re: /\b(cod|upi|cash)\b|कैश|यूपीआई|सीओडी/i, w: 1.8 },
  ],
};

const SPOKEN_DIGIT_MAP = {
  zero: '0',
  shunya: '0',
  shoonya: '0',
  sifar: '0',
  शून्य: '0',
  सिफर: '0',
  ज़ीरो: '0',
  one: '1',
  ek: '1',
  एक: '1',
  two: '2',
  do: '2',
  दो: '2',
  three: '3',
  teen: '3',
  tin: '3',
  तीन: '3',
  four: '4',
  chaar: '4',
  char: '4',
  चार: '4',
  five: '5',
  paanch: '5',
  panch: '5',
  पाँच: '5',
  पांच: '5',
  six: '6',
  chhah: '6',
  chhe: '6',
  che: '6',
  छह: '6',
  छे: '6',
  seven: '7',
  saat: '7',
  sat: '7',
  सात: '7',
  eight: '8',
  aath: '8',
  ath: '8',
  आठ: '8',
  nine: '9',
  nau: '9',
  नौ: '9',
};

const NUMBER_WORDS = {
  zero: 0,
  shunya: 0,
  ek: 1,
  one: 1,
  एक: 1,
  do: 2,
  two: 2,
  दो: 2,
  teen: 3,
  three: 3,
  तीन: 3,
  chaar: 4,
  char: 4,
  four: 4,
  चार: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  पाँच: 5,
  पांच: 5,
  chhah: 6,
  chhe: 6,
  che: 6,
  six: 6,
  छह: 6,
  छे: 6,
  saat: 7,
  sat: 7,
  seven: 7,
  सात: 7,
  aath: 8,
  ath: 8,
  eight: 8,
  आठ: 8,
  nau: 9,
  nine: 9,
  नौ: 9,
  das: 10,
  ten: 10,
  दस: 10,
  gyarah: 11,
  eleven: 11,
  ग्यारह: 11,
  barah: 12,
  twelve: 12,
  बारह: 12,
  terah: 13,
  thirteen: 13,
  तेरह: 13,
  chaudah: 14,
  fourteen: 14,
  चौदह: 14,
  pandrah: 15,
  fifteen: 15,
  पंद्रह: 15,
  solah: 16,
  sixteen: 16,
  सोलह: 16,
  satrah: 17,
  seventeen: 17,
  सत्रह: 17,
  atharah: 18,
  eighteen: 18,
  अठारह: 18,
  unnis: 19,
  nineteen: 19,
  उन्नीस: 19,
  bees: 20,
  bis: 20,
  twenty: 20,
  बीस: 20,
  pachees: 25,
  pachis: 25,
  पच्चीस: 25,
  tees: 30,
  tis: 30,
  thirty: 30,
  तीस: 30,
  paintees: 35,
  पैंतीस: 35,
  chalis: 40,
  chaalis: 40,
  forty: 40,
  चालीस: 40,
  pachas: 50,
  pachaas: 50,
  fifty: 50,
  पचास: 50,
  saath: 60,
  sath: 60,
  sixty: 60,
  साठ: 60,
  sattar: 70,
  seventy: 70,
  सत्तर: 70,
  pachattar: 75,
  पचहत्तर: 75,
  assi: 80,
  eighty: 80,
  अस्सी: 80,
  nabbe: 90,
  ninety: 90,
  नब्बे: 90,
};

const NON_PLACE_TOKENS = new Set([
  'main',
  'mai',
  'hum',
  'ham',
  'aaj',
  'abhi',
  'kal',
  'yahan',
  'wahan',
  'order',
  'app',
  'customer',
  'grahak',
  'phone',
  'call',
  'wait',
  'waiting',
  'penalty',
  'payment',
  'payout',
  'accident',
  'paise',
  'paisa',
  'rupaye',
  'kitchen',
  'gate',
  'delivery',
  'cod',
  'upi',
  'mujhe',
  'mera',
  'meri',
  'mere',
  'ne',
  'ke',
  'ki',
  'ka',
  'bina',
  'galti',
  'मैं',
  'हम',
  'आज',
  'कल',
  'अभी',
  'यहाँ',
  'वहाँ',
  'ऑर्डर',
  'ग्राहक',
  'कस्टमर',
  'ऐप',
  'पेमेंट',
  'पेनल्टी',
  'के',
  'की',
  'का',
]);

const DISQUALIFYING_PLACE_RE =
  /\b(order|cod|upi|payment|payout|penalty|fine|galti|waiting)\b|ऑर्डर|पेमेंट|जुर्माना|कटौती|पेनल्टी|कस्टमर/i;

function detectType(text) {
  let bestType = 'other';
  let bestScore = 0;

  for (const [type, rules] of Object.entries(TYPE_PATTERNS)) {
    let score = 0;
    for (const { re, w } of rules) {
      if (re.test(text)) {
        score += w;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  }

  return { type: bestType, matched: bestScore > 0 };
}

function parseSpokenAmountValue(tokens) {
  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === 'dedh' || tok === 'डेढ़') {
      if (tokens[i + 1] === 'sau' || tokens[i + 1] === 'सौ' || tokens[i + 1] === 'hundred') {
        current += 150;
        i += 1;
      } else {
        current += 150;
      }
      matchedAny = true;
      continue;
    }
    if (tok === 'dhai' || tok === 'ढाई') {
      if (tokens[i + 1] === 'sau' || tokens[i + 1] === 'सौ' || tokens[i + 1] === 'hundred') {
        current += 250;
        i += 1;
      } else {
        current += 250;
      }
      matchedAny = true;
      continue;
    }
    if (tok === 'sau' || tok === 'सौ' || tok === 'hundred') {
      current = (current || 1) * 100;
      matchedAny = true;
      continue;
    }
    if (tok === 'hazaar' || tok === 'hazar' || tok === 'thousand' || tok === 'हज़ार' || tok === 'हजार') {
      total += (current || 1) * 1000;
      current = 0;
      matchedAny = true;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, tok)) {
      current += NUMBER_WORDS[tok];
      matchedAny = true;
    } else if (matchedAny) {
      // Stop if we hit a non-number word after starting, wait — we parse backward from currency!
      return null;
    }
  }

  return matchedAny ? total + current : null;
}

function extractAmount(text) {
  const prefixMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d+(?:,\d+)*(?:\.\d+)?)/i);
  if (prefixMatch) {
    return Number(prefixMatch[1].replace(/,/g, ''));
  }

  const suffixMatch = text.match(
    /(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rupaye|rupay|rupaya|rupees?|rs\.?|inr|रुपये|रुपए|रुपया)(?=\s|$|[.,!?।])/i
  );
  if (suffixMatch) {
    return Number(suffixMatch[1].replace(/,/g, ''));
  }

  const tokens = text
    .toLowerCase()
    .replace(/[₹,?!।.]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const currencyWords = new Set([
    'rupaye',
    'rupay',
    'rupaya',
    'rupee',
    'rupees',
    'rs',
    'inr',
    'रुपये',
    'रुपए',
    'रुपया',
  ]);

  const spokenNumSet = new Set([
    ...Object.keys(NUMBER_WORDS),
    'sau',
    'सौ',
    'hundred',
    'hazaar',
    'hazar',
    'thousand',
    'हज़ार',
    'हजार',
    'dedh',
    'डेढ़',
    'dhai',
    'ढाई',
  ]);

  for (let i = 0; i < tokens.length; i += 1) {
    if (!currencyWords.has(tokens[i])) continue;
    const windowTokens = [];
    for (let j = i - 1; j >= 0 && j >= i - 5; j -= 1) {
      if (spokenNumSet.has(tokens[j])) {
        windowTokens.unshift(tokens[j]);
      } else {
        break;
      }
    }
    if (windowTokens.length > 0) {
      const value = parseSpokenAmountValue(windowTokens);
      if (value !== null && value > 0) {
        return value;
      }
    }
  }

  return null;
}

function extractOrderId(text) {
  const explicitMatch = text.match(
    /(?:#|(?:order|id|number|no\.?|ऑर्डर|नंबर)\s*(?:#|:|-|is|hai|number|no\.?)?\s*)(\d{3,8})\b/i
  );
  if (explicitMatch) {
    return explicitMatch[1];
  }

  // Spoken digit-by-digit sequence (e.g. "chaar chaar ek saat" -> "4417")
  const tokens = text
    .toLowerCase()
    .replace(/[#,?!।.:]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const currencyAfter = new Set([
    'rupaye',
    'rupay',
    'rupaya',
    'rupee',
    'rupees',
    'rs',
    'inr',
    'रुपये',
    'रुपए',
    'रुपया',
  ]);

  let i = 0;
  while (i < tokens.length) {
    let digits = '';
    let j = i;
    while (j < tokens.length) {
      const tok = tokens[j];
      if ((tok === 'double' || tok === 'डबल') && SPOKEN_DIGIT_MAP[tokens[j + 1]]) {
        digits += SPOKEN_DIGIT_MAP[tokens[j + 1]].repeat(2);
        j += 2;
        continue;
      }
      if (SPOKEN_DIGIT_MAP[tok]) {
        digits += SPOKEN_DIGIT_MAP[tok];
        j += 1;
        continue;
      }
      break;
    }

    if (digits.length >= 3 && digits.length <= 8 && !currencyAfter.has(tokens[j])) {
      return digits;
    }
    i = j > i ? j : i + 1;
  }

  // Standalone 3-8 digit numbers not attached to currency, time, or duration
  const masked = text
    .replace(/(?:₹|rs\.?|inr)\s*\d+(?:,\d+)*(?:\.\d+)?/gi, ' ')
    .replace(
      /\d+(?:,\d+)*(?:\.\d+)?\s*(?:rupaye|rupay|rupaya|rupees?|rs\.?|inr|रुपये|रुपए|रुपया|mins?|minutes?|min)(?=\s|$|[.,!?।])/gi,
      ' '
    )
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ');

  const standalone = masked.match(/\b(\d{3,8})\b/);
  if (standalone) {
    return standalone[1];
  }

  return null;
}

function cleanPlaceCandidate(raw) {
  if (!raw) return null;
  const words = raw
    .trim()
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, '')
    .split(/\s+/);

  while (words.length > 0 && NON_PLACE_TOKENS.has(words[0].toLowerCase())) {
    words.shift();
  }
  while (words.length > 0 && /^(mein|me|pe|par|at|near|outside|from|in)$/i.test(words[words.length - 1])) {
    words.pop();
  }

  const candidate = words.join(' ').trim();
  if (candidate.length < 3) return null;
  if (NON_PLACE_TOKENS.has(candidate.toLowerCase())) return null;
  if (DISQUALIFYING_PLACE_RE.test(candidate)) return null;
  if (/^\d+$/.test(candidate)) return null;
  const allSpokenDigits = candidate
    .toLowerCase()
    .split(/\s+/)
    .every((w) => Boolean(SPOKEN_DIGIT_MAP[w]));
  if (allSpokenDigits) return null;
  return candidate;
}

function extractPlace(text, stop) {
  const patterns = [
    /(?:^|[,.]\s*|(?:at|near|outside|from|in)\s+)([A-Za-z0-9][A-Za-z0-9\s'&.-]{2,48}?)\s+(?:mein|me|pe|par|ke\s+bahar|ke\s+paas|ke\s+samne)\b/i,
    /\b(?:at|near|outside|from)\s+([A-Z0-9][A-Za-z0-9\s'&.,-]{2,48}?)(?=\s+(?:for|order|my|wait|waiting|since|because|due|with|while|when|during|delivering|pe|mein)\b|[.,!?]|$)/,
    /(?:^|[,.।]\s*)([^\s,।]+(?:\s+[^\s,।]+){0,4})\s+(?:में|पे|पर|के\s+बाहर|के\s+पास)/,
  ];

  for (const re of patterns) {
    const match = text.match(re);
    if (match) {
      const cleaned = cleanPlaceCandidate(match[1]);
      if (cleaned) return cleaned;
    }
  }

  const fallback =
    typeof stop === 'string'
      ? stop
      : stop?.place || stop?.name || stop?.label || null;
  return fallback || null;
}

export function extractWithRules(text = '', stop = null) {
  const note = typeof text === 'string' ? text.trim() : String(text || '').trim();
  const { type: detectedType, matched } = detectType(note);
  const type = ALLOWED_TYPES.has(detectedType) ? detectedType : 'other';
  const orderId = extractOrderId(note);
  const amount = extractAmount(note);
  const place = extractPlace(note, stop);

  let confidence = matched ? 0.72 : 0.45;
  if (!note) confidence = 0.25;
  if (orderId) confidence += 0.1;
  if (amount !== null) confidence += 0.08;
  if (place) confidence += 0.08;
  confidence = Number(Math.min(0.98, confidence).toFixed(2));

  return {
    type,
    orderId,
    amount,
    place,
    note,
    confidence,
    source: 'rules',
  };
}
