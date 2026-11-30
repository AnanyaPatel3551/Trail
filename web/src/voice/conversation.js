import { DEMO_CAPTURE_BY_TYPE } from '../data/sample.js';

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

/**
 * Phase 3 stub extractor: returns a fixed structured event.
 * Phase 4 replaces this with live Claude/LLM extraction.
 */
export async function extract(text) {
  const cleaned = text?.trim();
  return {
    type: 'waiting',
    place: 'Meghana Foods, Koramangala',
    order: '4417',
    durationMin: 22,
    amountInr: 60,
    transcript:
      cleaned ||
      'Meghana Foods Koramangala mein order 4417 ke liye 22 minute se ruka hoon.',
  };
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
        draft: { ...preset },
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
