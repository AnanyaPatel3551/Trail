import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  INITIAL_ENTRIES,
  computeShiftStats,
  createSealCode,
} from './data/sample';
import {
  ASK_PROMPT_TEXT,
  CONVERSATION_STATES,
  RETRY_PROMPT_TEXT,
  conversationReducer,
  detectYesNo,
  extract,
  initialConversationState,
} from './voice/conversation';
import { listen } from './voice/listen';
import { speak, stopSpeaking, unlockSpeech } from './voice/speak';
import PhoneFrame from './components/PhoneFrame';
import BottomNav from './components/BottomNav';
import Onboarding from './components/Onboarding';
import Shift from './components/Shift';
import Tape from './components/Tape';
import Hisaab from './components/Hisaab';
import Complaint from './components/Complaint';
import Settings from './components/Settings';
import PromptTakeover from './components/PromptTakeover';
import ConfirmCard from './components/ConfirmCard';

function nowHHMM() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function TrailApp() {
  const navigate = useNavigate();
  const [onboarded, setOnboarded] = useState(
    () => window.localStorage.getItem('trail_onboarded') === 'true'
  );
  const [language, setLanguage] = useState('hinglish');
  const [demoMode, setDemoMode] = useState(true);
  const [entries, setEntries] = useState(INITIAL_ENTRIES);
  const [chainVerified, setChainVerified] = useState(true);
  const [conversation, dispatch] = useReducer(
    conversationReducer,
    initialConversationState
  );
  const [confirmVoiceHint, setConfirmVoiceHint] = useState('');

  const listenAbortRef = useRef(null);
  const stats = useMemo(() => computeShiftStats(entries), [entries]);
  const latestEntry = entries[entries.length - 1] || null;

  const sealAndAppendEntry = (draft, { unclear = false } = {}) => {
    const prevSeal = latestEntry?.seal || '#0000';
    const time = draft?.time || nowHHMM();
    const record = unclear
      ? {
          id: `clip-${Date.now()}`,
          time,
          type: 'waiting',
          place: 'End-of-shift review',
          order: '----',
          durationMin: 0,
          amountInr: 0,
          transcript:
            draft?.rawTranscript ||
            '(Awaaz saaf nahi aayi — saved for end-of-shift review)',
          unclear: true,
        }
      : {
          id: `clip-${Date.now()}`,
          time,
          type: draft.type || 'other',
          place: draft.place || 'Koramangala 5th Block',
          order: draft.orderId || draft.order || '----',
          durationMin: Number(draft.durationMin) || 0,
          amountInr:
            draft.amount !== null && draft.amount !== undefined
              ? Number(draft.amount) || 0
              : Number(draft.amountInr) || 0,
          transcript: draft.note || draft.transcript || '',
          confidence: draft.confidence ?? null,
          source: draft.source || 'rules',
        };

    const newEntry = {
      ...record,
      prevSeal,
      seal: createSealCode(record, prevSeal),
    };

    setEntries((prev) => [...prev, newEntry]);
    setChainVerified(true);
  };

  useEffect(() => {
    const { phase, rawTranscript, retried, correctionMode } = conversation;

    if (phase === CONVERSATION_STATES.ASKING) {
      let cancelled = false;
      speak(ASK_PROMPT_TEXT, { vibrate: true }).then(() => {
        if (!cancelled) {
          dispatch({ type: 'PROMPT_SPOKEN' });
        }
      });
      return () => {
        cancelled = true;
        stopSpeaking();
      };
    }

    if (phase === CONVERSATION_STATES.RETRY) {
      let cancelled = false;
      speak(RETRY_PROMPT_TEXT, { vibrate: true }).then(() => {
        if (!cancelled) {
          dispatch({ type: 'PROMPT_SPOKEN' });
        }
      });
      return () => {
        cancelled = true;
        stopSpeaking();
      };
    }

    if (phase === CONVERSATION_STATES.LISTENING) {
      let cancelled = false;
      const controller = new AbortController();
      listenAbortRef.current = controller;

      listen({
        lang: 'hi-IN',
        timeoutMs: 8000,
        beep: true,
        signal: controller.signal,
        onInterim: (text) => {
          if (!cancelled) {
            dispatch({ type: 'INTERIM_RESULT', text });
          }
        },
      }).then((res) => {
        if (cancelled || res.cancelled) return;
        if (res.unsupported) {
          dispatch({ type: 'SPEECH_UNSUPPORTED' });
          return;
        }
        if (res.transcript?.trim()) {
          dispatch({
            type: 'LISTEN_SUCCESS',
            transcript: res.transcript,
            confidence: res.confidence,
          });
        } else {
          dispatch({ type: 'LISTEN_FAIL', transcript: res.transcript || '' });
        }
      });

      return () => {
        cancelled = true;
        controller.abort();
        if (listenAbortRef.current === controller) {
          listenAbortRef.current = null;
        }
      };
    }

    if (phase === CONVERSATION_STATES.UNDERSTANDING) {
      let cancelled = false;
      const gpsStop = {
        place: latestEntry?.place || 'Koramangala 5th Block, Bengaluru',
      };
      extract(rawTranscript, gpsStop).then((extracted) => {
        if (!cancelled) {
          dispatch({
            type: 'UNDERSTANDING_DONE',
            draft: {
              ...extracted,
              durationMin: extracted.type === 'waiting' ? 22 : 0,
              time: nowHHMM(),
            },
          });
        }
      });
      return () => {
        cancelled = true;
      };
    }

    if (phase === CONVERSATION_STATES.CONFIRMING) {
      let cancelled = false;
      const controller = new AbortController();
      listenAbortRef.current = controller;
      setConfirmVoiceHint('Speaking confirmation...');

      speak('Kya yeh sahi hai? Haan ya nahi boliye').then(async () => {
        if (cancelled) return;
        setConfirmVoiceHint('Listening: say "Haan" or "Nahi"');
        const res = await listen({
          lang: 'hi-IN',
          timeoutMs: 8000,
          beep: true,
          signal: controller.signal,
          onInterim: (text) => {
            if (!cancelled) setConfirmVoiceHint(`Heard: "${text}"`);
          },
        });
        if (cancelled || res.cancelled) return;
        if (res.unsupported) {
          setConfirmVoiceHint('');
          return;
        }
        const intent = detectYesNo(res.transcript);
        if (intent) {
          dispatch({
            type: 'CONFIRM_VOICE_ANSWER',
            transcript: res.transcript,
          });
        } else {
          setConfirmVoiceHint('Tap Haan or Nahi below');
        }
      });

      return () => {
        cancelled = true;
        setConfirmVoiceHint('');
        stopSpeaking();
        controller.abort();
        if (listenAbortRef.current === controller) {
          listenAbortRef.current = null;
        }
      };
    }

    if (phase === CONVERSATION_STATES.SAVED) {
      if (conversation.draft) {
        sealAndAppendEntry(conversation.draft);
      }
      dispatch({ type: 'RESET' });
      navigate('/tape');
    }

    if (phase === CONVERSATION_STATES.SAVED_AS_UNCLEAR) {
      sealAndAppendEntry({ rawTranscript }, { unclear: true });
      dispatch({ type: 'RESET' });
      navigate('/tape');
    }

    return undefined;
  }, [
    conversation.phase,
    conversation.retried,
    conversation.correctionMode,
  ]);

  const handleCompleteOnboarding = () => {
    unlockSpeech();
    window.localStorage.setItem('trail_onboarded', 'true');
    setOnboarded(true);
    navigate('/');
  };

  const handleOpenPrompt = () => {
    unlockSpeech();
    dispatch({ type: 'START_PROMPT' });
  };

  const handleCloseConversation = () => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    dispatch({ type: 'RESET' });
  };

  const handleFallbackSelect = (eventType) => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    dispatch({ type: 'FALLBACK_SELECT', eventType });
  };

  const handleSubmitText = (text) => {
    listenAbortRef.current?.abort();
    dispatch({ type: 'LISTEN_SUCCESS', transcript: text, confidence: 1 });
  };

  const handleFinishListeningEarly = () => {
    const partial = conversation.interimTranscript?.trim();
    listenAbortRef.current?.abort();
    if (partial) {
      dispatch({ type: 'LISTEN_SUCCESS', transcript: partial, confidence: 0.9 });
    } else {
      dispatch({ type: 'LISTEN_FAIL', transcript: '' });
    }
  };

  const handleSimulateUnclear = () => {
    listenAbortRef.current?.abort();
    dispatch({ type: 'LISTEN_FAIL', transcript: conversation.interimTranscript || '' });
  };

  const handleConfirmYes = (editedDraft) => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    dispatch({ type: 'CONFIRM_YES', draft: editedDraft });
  };

  const handleRejectForCorrection = () => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    dispatch({ type: 'CONFIRM_NO' });
  };

  const handleVerifyChain = () => {
    const valid = entries.every((entry, idx) =>
      idx === 0 ? true : entry.prevSeal === entries[idx - 1].seal
    );
    setChainVerified(valid);
  };

  const overlay = (
    <>
      <PromptTakeover
        conversation={conversation}
        demoMode={demoMode}
        language={language}
        onClose={handleCloseConversation}
        onFallbackSelect={handleFallbackSelect}
        onSubmitText={handleSubmitText}
        onFinishListeningEarly={handleFinishListeningEarly}
        onSimulateUnclear={handleSimulateUnclear}
      />
      <ConfirmCard
        isOpen={conversation.phase === CONVERSATION_STATES.CONFIRMING}
        draft={conversation.draft}
        voiceHint={confirmVoiceHint}
        onConfirm={handleConfirmYes}
        onRejectForCorrection={handleRejectForCorrection}
        onCancel={handleCloseConversation}
        language={language}
      />
    </>
  );

  return (
    <PhoneFrame overlay={overlay}>
      <Routes>
        <Route
          path="/onboarding"
          element={
            <Onboarding
              onComplete={handleCompleteOnboarding}
              language={language}
            />
          }
        />
        <Route
          path="/"
          element={
            onboarded ? (
              <>
                <Shift
                  stats={stats}
                  latestEntry={latestEntry}
                  demoMode={demoMode}
                  language={language}
                  onOpenPrompt={handleOpenPrompt}
                />
                <BottomNav language={language} />
              </>
            ) : (
              <Navigate to="/onboarding" replace />
            )
          }
        />
        <Route
          path="/tape"
          element={
            <>
              <Tape
                entries={[...entries].reverse()}
                chainVerified={chainVerified}
                onVerifyChain={handleVerifyChain}
                language={language}
              />
              <BottomNav language={language} />
            </>
          }
        />
        <Route
          path="/hisaab"
          element={
            <>
              <Hisaab entries={entries} stats={stats} language={language} />
              <BottomNav language={language} />
            </>
          }
        />
        <Route
          path="/complaint"
          element={
            <>
              <Complaint
                entries={entries}
                stats={stats}
                chainVerified={chainVerified}
                language={language}
              />
              <BottomNav language={language} />
            </>
          }
        />
        <Route
          path="/settings"
          element={
            <>
              <Settings
                language={language}
                onLanguageChange={setLanguage}
                demoMode={demoMode}
                onDemoModeChange={setDemoMode}
                entries={entries}
                stats={stats}
                chainVerified={chainVerified}
              />
              <BottomNav language={language} />
            </>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PhoneFrame>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <TrailApp />
    </BrowserRouter>
  );
}
