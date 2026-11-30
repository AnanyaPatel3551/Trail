import { useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  INITIAL_ENTRIES,
  computeShiftStats,
  createSealCode,
} from './data/sample';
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

function TrailApp() {
  const navigate = useNavigate();
  const [onboarded, setOnboarded] = useState(
    () => window.localStorage.getItem('trail_onboarded') === 'true'
  );
  const [language, setLanguage] = useState('hinglish');
  const [demoMode, setDemoMode] = useState(true);
  const [entries, setEntries] = useState(INITIAL_ENTRIES);
  const [chainVerified, setChainVerified] = useState(true);
  const [promptOpen, setPromptOpen] = useState(false);
  const [pendingDraft, setPendingDraft] = useState(null);

  const stats = useMemo(() => computeShiftStats(entries), [entries]);
  const latestEntry = entries[entries.length - 1] || null;

  const handleCompleteOnboarding = () => {
    window.localStorage.setItem('trail_onboarded', 'true');
    setOnboarded(true);
    navigate('/');
  };

  const handleCapture = (captured) => {
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    setPromptOpen(false);
    setPendingDraft({
      ...captured,
      time: nowTime,
    });
  };

  const handleConfirmEntry = (finalDraft) => {
    const prevSeal = latestEntry?.seal || '#0000';
    const newEntry = {
      id: `clip-${Date.now()}`,
      time: finalDraft.time,
      type: finalDraft.type,
      place: finalDraft.place,
      order: finalDraft.order,
      durationMin: Number(finalDraft.durationMin) || 0,
      amountInr: Number(finalDraft.amountInr) || 0,
      transcript: finalDraft.transcript,
      prevSeal,
      seal: createSealCode(finalDraft, prevSeal),
    };
    setEntries((prev) => [...prev, newEntry]);
    setChainVerified(true);
    setPendingDraft(null);
    navigate('/tape');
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
        isOpen={promptOpen}
        onClose={() => setPromptOpen(false)}
        onCapture={handleCapture}
        language={language}
      />
      <ConfirmCard
        draft={pendingDraft}
        onConfirm={handleConfirmEntry}
        onCancel={() => setPendingDraft(null)}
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
                  onOpenPrompt={() => setPromptOpen(true)}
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
