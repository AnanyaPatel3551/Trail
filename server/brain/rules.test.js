import { describe, expect, it } from 'vitest';
import { extractWithRules } from './rules.js';
import { extractWithLLM } from './llm.js';
import { extractWithRules as webExtractWithRules } from '../../web/src/voice/rules.js';

const RIDER_SENTENCES = [
  {
    label: '1. Hinglish waiting + spoken Hindi order + place',
    text: 'Meghana Foods Koramangala mein order chaar chaar ek saat ke liye ruka hoon, khana ready nahi hai',
    stop: { place: 'Koramangala 5th Block' },
    expected: {
      type: 'waiting',
      orderId: '4417',
      amount: null,
      place: 'Meghana Foods Koramangala',
    },
  },
  {
    label: '2. English waiting + #order + GPS stop fallback',
    text: 'Waiting outside for 20 minutes on order #7821, kitchen delay',
    stop: { place: 'Empire Restaurant, Indiranagar' },
    expected: {
      type: 'waiting',
      orderId: '7821',
      amount: null,
      place: 'Empire Restaurant, Indiranagar',
    },
  },
  {
    label: '3. Hindi Devanagari waiting + spoken Hindi digits',
    text: 'ट्रफल्स चर्च स्ट्रीट पे ऑर्डर एक दो तीन चार के लिए पच्चीस मिनट से इंतज़ार कर रहा हूँ',
    stop: null,
    expected: {
      type: 'waiting',
      orderId: '1234',
      amount: null,
      place: 'ट्रफल्स चर्च स्ट्रीट',
    },
  },
  {
    label: '4. Hinglish penalty + spoken Hinglish amount (pachas rupaye)',
    text: 'App ne bina galti order 5190 pe pachas rupaye penalty kaat li',
    stop: { place: 'HSR Layout' },
    expected: {
      type: 'penalty',
      orderId: '5190',
      amount: 50,
      place: 'HSR Layout',
    },
  },
  {
    label: '5. English penalty + ₹120 + 6-digit order',
    text: 'Unfair deduction of ₹120 fine on order 330112 due to heavy rain',
    stop: { place: 'HSR Layout Sector 2' },
    expected: {
      type: 'penalty',
      orderId: '330112',
      amount: 120,
      place: 'HSR Layout Sector 2',
    },
  },
  {
    label: '6. Hindi Devanagari penalty + numeric rupees + place',
    text: 'आउटर रिंग रोड में ट्रैफिक के बाद 150 रुपये जुर्माना काट लिया',
    stop: null,
    expected: {
      type: 'penalty',
      orderId: null,
      amount: 150,
      place: 'आउटर रिंग रोड',
    },
  },
  {
    label: '7. Hinglish customer + spoken English digits + place',
    text: 'BTM 2nd Stage pe customer phone nahi utha raha, galat address hai order seven three two one five',
    stop: null,
    expected: {
      type: 'customer',
      orderId: '73215',
      amount: null,
      place: 'BTM 2nd Stage',
    },
  },
  {
    label: '8. English customer + 6-digit order + GPS fallback',
    text: 'Wrong address given by customer on order 664420 and guard denied gate entry',
    stop: { place: 'Koramangala 4th Block' },
    expected: {
      type: 'customer',
      orderId: '664420',
      amount: null,
      place: 'Koramangala 4th Block',
    },
  },
  {
    label: '9. Hindi Devanagari customer + spoken Devanagari order',
    text: 'ग्राहक फ़ोन नहीं उठा रहा, ऑर्डर पाँच छह सात आठ में गलत पता है',
    stop: { place: 'Jayanagar 4th Block' },
    expected: {
      type: 'customer',
      orderId: '5678',
      amount: null,
      place: 'Jayanagar 4th Block',
    },
  },
  {
    label: '10. Hinglish accident + landmark place',
    text: 'Sony World Signal ke paas auto ne takkar maar di, bike gir gayi aur chot lagi',
    stop: null,
    expected: {
      type: 'accident',
      orderId: null,
      amount: null,
      place: 'Sony World Signal',
    },
  },
  {
    label: '11. English accident + near place + 5-digit order',
    text: 'Minor bike accident near Silk Board flyover while delivering order 99812',
    stop: null,
    expected: {
      type: 'accident',
      orderId: '99812',
      amount: null,
      place: 'Silk Board flyover',
    },
  },
  {
    label: '12. Hinglish payment + ₹85 + 4-digit order',
    text: 'COD order 4211 mein customer ne ₹85 kam diya aur payout bhi nahi aaya',
    stop: { place: 'St. Marks Road' },
    expected: {
      type: 'payment',
      orderId: '4211',
      amount: 85,
      place: 'St. Marks Road',
    },
  },
  {
    label: '13. English payment + spoken English amount + 6-digit order',
    text: 'Night surge payout and two hundred rupees incentive not received for order 812034',
    stop: { place: 'Indiranagar 100 Feet Road' },
    expected: {
      type: 'payment',
      orderId: '812034',
      amount: 200,
      place: 'Indiranagar 100 Feet Road',
    },
  },
  {
    label: '14. Hindi Devanagari payment + spoken Hindi amount (सौ रुपये)',
    text: 'कल के पेमेंट में सौ रुपये कम आए, इंसेंटिव के पैसे नहीं आए',
    stop: { place: 'BTM Layout' },
    expected: {
      type: 'payment',
      orderId: null,
      amount: 100,
      place: 'BTM Layout',
    },
  },
  {
    label: '15. English other category + GPS stop fallback',
    text: 'Stopped briefly to refill fuel and drink water',
    stop: { place: 'Madiwala Checkpost' },
    expected: {
      type: 'other',
      orderId: null,
      amount: null,
      place: 'Madiwala Checkpost',
    },
  },
];

describe('Trail extraction rules (15 rider sentences)', () => {
  it.each(RIDER_SENTENCES)('$label', ({ text, stop, expected }) => {
    const serverRes = extractWithRules(text, stop);
    const webRes = webExtractWithRules(text, stop);

    expect(serverRes).toMatchObject({
      ...expected,
      note: text,
      source: 'rules',
    });
    expect(typeof serverRes.confidence).toBe('number');
    expect(serverRes.confidence).toBeGreaterThan(0);
    expect(serverRes.confidence).toBeLessThanOrEqual(1);

    // Offline web copy must match server rules output identically
    expect(webRes).toEqual(serverRes);
  });

  it('extractWithLLM falls back to rules when ANTHROPIC_API_KEY is missing or API errors', async () => {
    const sample = RIDER_SENTENCES[0];
    const noKeyRes = await extractWithLLM(sample.text, sample.stop, { apiKey: '' });
    expect(noKeyRes.source).toBe('rules');
    expect(noKeyRes.orderId).toBe('4417');

    const errorFallback = await extractWithLLM(sample.text, sample.stop, {
      apiKey: 'test-key',
      fetchImpl: async () => {
        throw new Error('network timeout');
      },
    });
    expect(errorFallback.source).toBe('rules');
    expect(errorFallback.type).toBe('waiting');
  });

  it('handles Devanagari Hinglish loanwords from Chrome hi-IN SpeechRecognition', () => {
    const res = webExtractWithRules(
      'प्रफल्स इंद्रानगर पे ऑर्डर 7821 के ₹50 पेनल्टी काट ली।',
      { place: 'Indiranagar' }
    );
    expect(res).toMatchObject({
      type: 'penalty',
      orderId: '7821',
      amount: 50,
      place: 'प्रफल्स इंद्रानगर',
      source: 'rules',
    });
  });
});
