import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  INITIAL_ENTRY_TEMPLATES,
  computeShiftStats,
} from './data/sample';
import { verifyChain } from './store/chain';
import {
  appendEntry,
  attachPendingServerStamp,
  demoResetTape,
  demoTamperOldEntry,
  getAllEntries,
  seedEntriesIfEmpty,
} from './store/db';
import { requestServerStamp } from './store/stamp';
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
  const [entries, setEntries] = useState([]);
  const [chainStatus, setChainStatus] = useState({ ok: true, brokenAt: null });
  const [conversation, dispatch] = useReducer(
    conversationReducer,
    initialConversationState
  );
  const [confirmVoiceHint, setConfirmVoiceHint] = useState('');

  const listenAbortRef = useRef(null);
  const stats = useMemo(() => computeShiftStats(entries), [entries]);
  const latestEntry = entries[entries.length - 1] || null;

  const syncPendingStamps = useCallback(async (currentEntries) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const list = currentEntries || (await getAllEntries());
    const pending = list.filter((e) => !e.serverStamp || e.serverStamp === 'pending');
    if (pending.length === 0) return;

    let changed = false;
    for (const item of pending) {
      // eslint-disable-next-line no-await-in-loop
      const stamp = await requestServerStamp(item.hash);
      if (stamp && stamp !== 'pending') {
        // eslint-disable-next-line no-await-in-loop
        await attachPendingServerStamp(item.id, stamp);
        changed = true;
      }
    }

    if (changed) {
      const updated = await getAllEntries();
      setEntries(updated);
    }
  }, []);

  useEffect(() => {
    let active = true;
    seedEntriesIfEmpty(INITIAL_ENTRY_TEMPLATES).then(async (loaded) => {
      if (!active) return;
      setEntries(loaded);
      const status = await verifyChain(loaded);
      if (active) setChainStatus(status);
      await syncPendingStamps(loaded);
    });

    const handleOnline = () => {
      syncPendingStamps();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
    };
  }, [syncPendingStamps]);

  const sealAndAppendEntry = useCallback(
    async (draft, { unclear = false } = {}) => {
      const time = draft?.time || nowHHMM();
      const entryFields = unclear
        ? {
            time,
            lat: 12.9341,
            lng: 77.6213,
            place: 'End-of-shift review',
            stopMinutes: 0,
            type: 'other',
            orderId: null,
            amount: null,
            transcript:
              draft?.rawTranscript ||
              '(Awaaz saaf nahi aayi — saved for end-of-shift review)',
            lang: 'hi-IN',
            source: 'rules',
            confirmed: false,
            serverStamp: 'pending',
          }
        : {
            time,
            lat: 12.9341,
            lng: 77.6213,
            place: draft.place || 'Koramangala 5th Block',
            stopMinutes: Number(draft.durationMin ?? draft.stopMinutes) || 0,
            type: draft.type || 'other',
            orderId: draft.orderId || draft.order || null,
            amount:
              draft.amount !== null && draft.amount !== undefined
                ? Number(draft.amount)
                : draft.amountInr ?? null,
            transcript: draft.note || draft.transcript || '',
            lang: 'hi-IN',
            source: draft.source || 'rules',
            confirmed: true,
            serverStamp: 'pending',
          };

      const saved = await appendEntry(entryFields);
      const stamp = await requestServerStamp(saved.hash);
      if (stamp && stamp !== 'pending') {
        await attachPendingServerStamp(saved.id, stamp);
      }

      const updated = await getAllEntries();
      setEntries(updated);
      const status = await verifyChain(updated);
      setChainStatus(status);
    },
    []
  );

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
      const draftToSave = conversation.draft;
      dispatch({ type: 'RESET' });
      if (draftToSave) {
        sealAndAppendEntry(draftToSave).then(() => {
          navigate('/tape');
        });
      } else {
        navigate('/tape');
      }
    }

    if (phase === CONVERSATION_STATES.SAVED_AS_UNCLEAR) {
      dispatch({ type: 'RESET' });
      sealAndAppendEntry({ rawTranscript }, { unclear: true }).then(() => {
        navigate('/tape');
      });
    }

    return undefined;
  }, [
    conversation.phase,
    conversation.retried,
    conversation.correctionMode,
    navigate,
    sealAndAppendEntry,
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

  const handleVerifyChain = async () => {
    const latest = await getAllEntries();
    setEntries(latest);
    const status = await verifyChain(latest);
    setChainStatus(status);
    return status;
  };

  const handleDemoTamper = async () => {
    const tampered = await demoTamperOldEntry();
    const updated = await getAllEntries();
    setEntries(updated);
    return tampered;
  };

  const handleDemoReset = async () => {
    const clean = await demoResetTape(INITIAL_ENTRY_TEMPLATES);
    setEntries(clean);
    const status = await verifyChain(clean);
    setChainStatus(status);
    await syncPendingStamps(clean);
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
                entries={entries}
                chainStatus={chainStatus}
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
                chainVerified={chainStatus.ok}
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
                chainVerified={chainStatus.ok}
                onDemoTamper={handleDemoTamper}
                onDemoReset={handleDemoReset}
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
