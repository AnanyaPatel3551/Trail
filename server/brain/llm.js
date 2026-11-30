import { extractWithRules } from './rules.js';

const VALID_TYPES = new Set([
  'waiting',
  'penalty',
  'customer',
  'accident',
  'payment',
  'other',
]);

const SYSTEM_PROMPT = `You extract structured delivery rider incident logs from Hindi, Hinglish, or English voice transcripts in India.
Return ONLY valid JSON with no markdown or explanation matching this exact schema:
{
  "type": "waiting" | "penalty" | "customer" | "accident" | "payment" | "other",
  "orderId": string | null,
  "amount": number | null,
  "place": string | null,
  "note": string,
  "confidence": number
}
Rules:
- Convert spoken digit sequences (e.g. "chaar chaar ek saat") to digit strings ("4417").
- Convert spoken amounts (e.g. "pachas rupaye") to numbers (50).
- If place is missing from the transcript, use the provided GPS stop place if available.
- confidence must be between 0 and 1.`;

function normalizeStopPlace(stop) {
  if (!stop) return null;
  if (typeof stop === 'string') return stop.trim() || null;
  return stop.place || stop.name || stop.label || null;
}

function parseJsonResponse(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function extractWithLLM(text = '', stop = null, options = {}) {
  const apiKey = (options.apiKey ?? process.env.ANTHROPIC_API_KEY)?.trim();
  if (!apiKey) {
    return extractWithRules(text, stop);
  }

  const fetchFn = options.fetchImpl || globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 6000;
  const note = typeof text === 'string' ? text.trim() : String(text || '').trim();
  const stopPlace = normalizeStopPlace(stop);

  try {
    const response = await fetchFn('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 256,
        temperature: 0,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: JSON.stringify({ text: note, stop }),
          },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API HTTP ${response.status}`);
    }

    const data = await response.json();
    const textBlock = data?.content?.find((item) => item?.type === 'text')?.text;
    if (!textBlock) {
      throw new Error('Missing text content in Anthropic response');
    }

    const parsed = parseJsonResponse(textBlock);
    const type = VALID_TYPES.has(parsed.type) ? parsed.type : 'other';
    const orderId =
      parsed.orderId !== null && parsed.orderId !== undefined && String(parsed.orderId).trim()
        ? String(parsed.orderId).trim()
        : null;
    const amount =
      typeof parsed.amount === 'number' && Number.isFinite(parsed.amount)
        ? parsed.amount
        : null;
    const place =
      typeof parsed.place === 'string' && parsed.place.trim()
        ? parsed.place.trim()
        : stopPlace;
    const confidence =
      typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
        ? Number(Math.min(1, Math.max(0, parsed.confidence)).toFixed(2))
        : 0.85;

    return {
      type,
      orderId,
      amount,
      place,
      note: typeof parsed.note === 'string' && parsed.note.trim() ? parsed.note.trim() : note,
      confidence,
      source: 'llm',
    };
  } catch {
    return extractWithRules(text, stop);
  }
}
