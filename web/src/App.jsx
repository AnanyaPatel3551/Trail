import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  INITIAL_ENTRY_TEMPLATES,
  buildHisaabSpokenSummary,
  computeShiftStats,
  formatTime12h,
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
  detectVoiceCommand,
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
  const [entriesLoaded, setEntriesLoaded] = useState(false);
  const [chainStatus, setChainStatus] = useState({ ok: true, brokenAt: null });
  const [conversation, dispatch] = useReducer(
    conversationReducer,
    initialConversationState
  );
  const [confirmVoiceHint, setConfirmVoiceHint] = useState('');

  // End-of-shift recall state (unclear entries + skipped stops)
  const [skippedStops, setSkippedStops] = useState([]);
  const [resolvedUnclearIds, setResolvedUnclearIds] = useState([]);
  const [recallQueue, setRecallQueue] = useState([]);
  const [recallTotal, setRecallTotal] = useState(0);

  const listenAbortRef = useRef(null);
  const stats = useMemo(() => computeShiftStats(entries), [entries]);
  const latestEntry = entries[entries.length - 1] || null;
  const activeRecallItem = recallQueue[0] || null;

  const pendingRecallItems = useMemo(() => {
    const unclear = entries
      .filter((e) => e.confirmed === false && !resolvedUnclearIds.includes(e.id))
      .map((e) => ({
        id: e.id,
        time: e.time,
        place: e.place || 'Recorded stop',
        stopMinutes: Number(e.stopMinutes) || 0,
        transcript: e.transcript || '',
        kind: 'unclear',
      }));
    return [...unclear, ...skippedStops];
  }, [entries, resolvedUnclearIds, skippedStops]);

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
      setEntriesLoaded(true);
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

  const advanceRecallOrFinish = useCallback(
    (resolvedItem) => {
      if (!resolvedItem) return;
      if (resolvedItem.kind === 'unclear') {
        setResolvedUnclearIds((prev) =>
          prev.includes(resolvedItem.id) ? prev : [...prev, resolvedItem.id]
        );
      } else {
        setSkippedStops((prev) => prev.filter((s) => s.id !== resolvedItem.id));
      }

      const remaining = recallQueue.slice(1);
      setRecallQueue(remaining);
      if (remaining.length > 0) {
        dispatch({ type: 'START_PROMPT' });
      } else {
        setRecallTotal(0);
        navigate('/hisaab');
        speak(buildHisaabSpokenSummary(stats));
      }
    },
    [recallQueue, navigate, stats]
  );

  useEffect(() => {
    const { phase, rawTranscript, retried, correctionMode } = conversation;

    if (phase === CONVERSATION_STATES.ASKING) {
      let cancelled = false;
      const question = activeRecallItem
        ? `${formatTime12h(activeRecallItem.time)} pe ${activeRecallItem.place} par kya hua tha?`
        : ASK_PROMPT_TEXT;

      speak(question, { vibrate: true }).then(() => {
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
          dispatch({
            type: 'SPEECH_UNSUPPORTED',
            permissionDenied: Boolean(res.permissionDenied),
          });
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
      const command = !activeRecallItem ? detectVoiceCommand(rawTranscript) : null;
      if (command === 'hisaab') {
        dispatch({ type: 'RESET' });
        navigate('/hisaab');
        speak(buildHisaabSpokenSummary(stats));
        return undefined;
      }
      if (command === 'complaint') {
        dispatch({ type: 'RESET' });
        navigate('/complaint');
        return undefined;
      }

      let cancelled = false;
      const gpsStop = {
        place:
          activeRecallItem?.place ||
          latestEntry?.place ||
          'Koramangala 5th Block, Bengaluru',
      };
      extract(rawTranscript, gpsStop).then((extracted) => {
        if (!cancelled) {
          dispatch({
            type: 'UNDERSTANDING_DONE',
            draft: {
              ...extracted,
              durationMin:
                activeRecallItem?.stopMinutes ||
                (extracted.type === 'waiting' ? 22 : 0),
              time: activeRecallItem?.time || nowHHMM(),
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
      const currentRecall = activeRecallItem;
      dispatch({ type: 'RESET' });

      if (draftToSave) {
        sealAndAppendEntry(draftToSave).then(() => {
          if (currentRecall) {
            advanceRecallOrFinish(currentRecall);
          } else {
            navigate('/tape');
          }
        });
      } else if (currentRecall) {
        advanceRecallOrFinish(currentRecall);
      } else {
        navigate('/tape');
      }
    }

    if (phase === CONVERSATION_STATES.SAVED_AS_UNCLEAR) {
      const currentRecall = activeRecallItem;
      dispatch({ type: 'RESET' });
      if (currentRecall) {
        advanceRecallOrFinish(currentRecall);
      } else {
        sealAndAppendEntry({ rawTranscript }, { unclear: true }).then(() => {
          navigate('/tape');
        });
      }
    }

    return undefined;
  }, [
    conversation.phase,
    conversation.retried,
    conversation.correctionMode,
    activeRecallItem,
    navigate,
    sealAndAppendEntry,
    advanceRecallOrFinish,
    stats,
  ]);

  const handleCompleteOnboarding = () => {
    unlockSpeech();
    window.localStorage.setItem('trail_onboarded', 'true');
    setOnboarded(true);
    navigate('/');
  };

  const handleOpenPrompt = () => {
    unlockSpeech();
    setRecallQueue([]);
    setRecallTotal(0);
    dispatch({ type: 'START_PROMPT' });
  };

  const handleEndShift = () => {
    unlockSpeech();
    if (pendingRecallItems.length > 0) {
      setRecallQueue(pendingRecallItems);
      setRecallTotal(pendingRecallItems.length);
      dispatch({ type: 'START_PROMPT' });
      return;
    }
    navigate('/hisaab');
    speak(buildHisaabSpokenSummary(stats));
  };

  const handleCloseConversation = () => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    setRecallQueue([]);
    setRecallTotal(0);
    dispatch({ type: 'RESET' });
  };

  const handleSkipForLater = () => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    setSkippedStops((prev) => [
      ...prev,
      {
        id: `skip-${Date.now()}`,
        time: nowHHMM(),
        place: latestEntry?.place || 'Koramangala 5th Block',
        stopMinutes: 22,
        transcript: '',
        kind: 'skipped',
      },
    ]);
    dispatch({ type: 'RESET' });
  };

  const handleSkipRecallItem = () => {
    stopSpeaking();
    listenAbortRef.current?.abort();
    const current = activeRecallItem;
    dispatch({ type: 'RESET' });
    if (current) {
      advanceRecallOrFinish(current);
    }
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
    setSkippedStops([]);
    setResolvedUnclearIds([]);
    const status = await verifyChain(clean);
    setChainStatus(status);
    await syncPendingStamps(clean);
  };

  const overlay = (
    <>
      <PromptTakeover
        conversation={conversation}
        recallItem={activeRecallItem}
        recallProgress={{
          index: recallTotal > 0 ? recallTotal - recallQueue.length : 0,
          total: recallTotal,
        }}
        demoMode={demoMode}
        language={language}
        onClose={handleCloseConversation}
        onSkipForLater={handleSkipForLater}
        onSkipRecallItem={handleSkipRecallItem}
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
                  pendingRecallCount={pendingRecallItems.length}
                  demoMode={demoMode}
                  language={language}
                  onOpenPrompt={handleOpenPrompt}
                  onEndShift={handleEndShift}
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
                entriesLoaded={entriesLoaded}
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
              <Hisaab
                entries={entries}
                entriesLoaded={entriesLoaded}
                stats={stats}
                language={language}
              />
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
                entriesLoaded={entriesLoaded}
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
