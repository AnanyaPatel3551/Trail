import { DEMO_CAPTURE_BY_TYPE } from '../data/sample.js';
import { extractWithRules } from './rules.js';

export const CONVERSATION_STATES = {
  IDLE: 'idle',
  ASKING: 'asking',
  LISTENING: 'listening',
  RETRY: 'retry',
  UNDERSTANDING: 'understanding',
  CONFIRMING: 'confirming',
  SAVED: 'saved',
  SAVED_AS_UNCLEAR: 'savedAsUnclear',
};

export const RETRY_PROMPT_TEXT = 'Awaaz saaf nahi aayi, ek baar phir boliye';
export const RETRY_PROMPT_TEXT_DEVA = 'आवाज़ साफ़ नहीं आई, एक बार फिर बोलिए';

export const ASK_PROMPT_TEXT = 'Aap 22 minute se ruke ho, kya hua?';
export const ASK_PROMPT_TEXT_DEVA = 'आप 22 मिनट से रुके हो, क्या हुआ?';

export const CORRECTION_PROMPT_TEXT = 'Theek hai, sahi baat bataiye';
export const CORRECTION_PROMPT_TEXT_DEVA = 'ठीक है, सही बात बताइए';

const YES_TOKENS = new Set([
  'haan',
  'ha',
  'sahi',
  'yes',
  'theek',
  'thik',
  'ok',
  'okay',
  'हाँ',
  'हां',
  'सही',
  'ठीक',
  'ओके',
]);

const NO_TOKENS = new Set([
  'nahi',
  'nahin',
  'no',
  'galat',
  'नहीं',
  'ना',
  'गलत',
]);

export function detectVoiceCommand(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  if (
    /\b(aaj\s+ka\s+hisaab|hisaab\s+batao|hisaab|hisab)\b/i.test(trimmed) ||
    /आज\s+का\s+हिसाब|हिसाब\s+बताओ|हिसाब/.test(trimmed)
  ) {
    return 'hisaab';
  }

  if (
    /\b(complaint\s+banao|make\s+complaint|complaint)\b/i.test(trimmed) ||
    /शिकायत\s+बनाओ|कंप्लेंट\s+बनाओ|कम्प्लेंट\s+बनाओ|शिकायत\s+पत्र/.test(trimmed)
  ) {
    return 'complaint';
  }

  return null;
}

export function detectYesNo(text) {
  if (!text || typeof text !== 'string') return null;
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const token of tokens) {
    if (NO_TOKENS.has(token)) return 'no';
  }
  for (const token of tokens) {
    if (YES_TOKENS.has(token)) return 'yes';
  }
  return null;
}

const VALID_TYPES = new Set([
  'waiting',
  'penalty',
  'customer',
  'accident',
  'payment',
  'other',
]);

function normalizeExtracted(data, text, stop) {
  if (!data || typeof data !== 'object' || !VALID_TYPES.has(data.type)) {
    return extractWithRules(text, stop);
  }
  const stopPlace =
    typeof stop === 'string'
      ? stop
      : stop?.place || stop?.name || stop?.label || null;

  return {
    type: data.type,
    orderId: data.orderId ? String(data.orderId) : null,
    amount:
      typeof data.amount === 'number' && Number.isFinite(data.amount)
        ? data.amount
        : null,
    place:
      typeof data.place === 'string' && data.place.trim()
        ? data.place.trim()
        : stopPlace,
    note: typeof data.note === 'string' ? data.note : String(text || '').trim(),
    confidence:
      typeof data.confidence === 'number' && Number.isFinite(data.confidence)
        ? data.confidence
        : 0.7,
    source: data.source === 'llm' ? 'llm' : 'rules',
  };
}

/**
 * Calls POST /api/extract; falls back to local rules parser if offline or on any error.
 */
export async function extract(text, stop = null) {
  const isOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline || typeof fetch !== 'function') {
    return extractWithRules(text, stop);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const response = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, stop }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return extractWithRules(text, stop);
    }

    const data = await response.json();
    return normalizeExtracted(data, text, stop);
  } catch {
    return extractWithRules(text, stop);
  }
}

export const initialConversationState = {
  phase: CONVERSATION_STATES.IDLE,
  promptText: ASK_PROMPT_TEXT,
  promptTextDeva: ASK_PROMPT_TEXT_DEVA,
  interimTranscript: '',
  rawTranscript: '',
  retried: false,
  correctionMode: false,
  unsupportedSpeech: false,
  micDenied: false,
  draft: null,
};

export function conversationReducer(state, action) {
  switch (action.type) {
    case 'START_PROMPT':
      return {
        ...initialConversationState,
        phase: CONVERSATION_STATES.ASKING,
      };

    case 'PROMPT_SPOKEN':
      if (
        state.phase !== CONVERSATION_STATES.ASKING &&
        state.phase !== CONVERSATION_STATES.RETRY
      ) {
        return state;
      }
      return {
        ...state,
        phase: CONVERSATION_STATES.LISTENING,
        interimTranscript: '',
      };

    case 'INTERIM_RESULT':
      return {
        ...state,
        interimTranscript: action.text || '',
        rawTranscript: action.text?.trim() ? action.text.trim() : state.rawTranscript,
      };

    case 'SPEECH_UNSUPPORTED':
      return {
        ...state,
        unsupportedSpeech: true,
        micDenied: Boolean(action.permissionDenied),
      };

    case 'LISTEN_SUCCESS': {
      const cleaned = (action.transcript || '').trim();
      if (!cleaned) {
        if (!state.retried) {
          return {
            ...state,
            phase: CONVERSATION_STATES.RETRY,
            retried: true,
            interimTranscript: '',
            promptText: RETRY_PROMPT_TEXT,
            promptTextDeva: RETRY_PROMPT_TEXT_DEVA,
          };
        }
        return {
          ...state,
          phase: CONVERSATION_STATES.SAVED_AS_UNCLEAR,
          rawTranscript: state.rawTranscript || '',
        };
      }
      return {
        ...state,
        phase: CONVERSATION_STATES.UNDERSTANDING,
        interimTranscript: cleaned,
        rawTranscript: cleaned,
      };
    }

    case 'LISTEN_FAIL': {
      const preserved = (action.transcript || state.rawTranscript || '').trim();
      if (!state.retried) {
        return {
          ...state,
          phase: CONVERSATION_STATES.RETRY,
          retried: true,
          interimTranscript: '',
          rawTranscript: preserved,
          promptText: RETRY_PROMPT_TEXT,
          promptTextDeva: RETRY_PROMPT_TEXT_DEVA,
        };
      }
      return {
        ...state,
        phase: CONVERSATION_STATES.SAVED_AS_UNCLEAR,
        rawTranscript: preserved,
      };
    }

    case 'UNDERSTANDING_DONE':
      return {
        ...state,
        phase: CONVERSATION_STATES.CONFIRMING,
        draft: action.draft,
        correctionMode: false,
      };

    case 'FALLBACK_SELECT': {
      const preset =
        DEMO_CAPTURE_BY_TYPE[action.eventType] || DEMO_CAPTURE_BY_TYPE.waiting;
      return {
        ...state,
        phase: CONVERSATION_STATES.CONFIRMING,
        draft: {
          type: preset.type,
          orderId: preset.order,
          amount: preset.amountInr,
          place: preset.place,
          note: preset.transcript,
          durationMin: preset.durationMin,
          confidence: 1,
          source: 'rules',
        },
        rawTranscript: preset.transcript,
        correctionMode: false,
      };
    }

    case 'CONFIRM_VOICE_ANSWER': {
      const intent = detectYesNo(action.transcript);
      if (intent === 'yes') {
        return {
          ...state,
          phase: CONVERSATION_STATES.SAVED,
        };
      }
      if (intent === 'no') {
        return {
          ...state,
          phase: CONVERSATION_STATES.LISTENING,
          correctionMode: true,
          retried: false,
          interimTranscript: '',
          promptText: CORRECTION_PROMPT_TEXT,
          promptTextDeva: CORRECTION_PROMPT_TEXT_DEVA,
        };
      }
      return state;
    }

    case 'CONFIRM_YES':
      return {
        ...state,
        phase: CONVERSATION_STATES.SAVED,
        draft: action.draft || state.draft,
      };

    case 'CONFIRM_NO':
      return {
        ...state,
        phase: CONVERSATION_STATES.LISTENING,
        correctionMode: true,
        retried: false,
        interimTranscript: '',
        promptText: CORRECTION_PROMPT_TEXT,
        promptTextDeva: CORRECTION_PROMPT_TEXT_DEVA,
      };

    case 'UPDATE_DRAFT':
      return {
        ...state,
        draft: action.draft,
      };

    case 'RESET':
      return { ...initialConversationState };

    default:
      return state;
  }
}
