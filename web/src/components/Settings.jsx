import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  RotateCcw,
  KeyRound,
  Languages,
  AlertTriangle,
} from 'lucide-react';
import { RIDER_PROFILE, formatTime12h } from '../data/sample';
import BiText from './BiText';

export default function Settings({
  language,
  onLanguageChange,
  demoMode,
  onDemoModeChange,
  entries,
  stats,
  chainVerified,
  onDemoTamper,
  onDemoReset,
}) {
  const navigate = useNavigate();
  const [health, setHealth] = useState({ loading: true, error: false, keys: null });
  const [tamperNotice, setTamperNotice] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error('Health request failed');
        return res.json();
      })
      .then((data) => {
        if (active) {
          setHealth({ loading: false, error: false, keys: data.keys || {} });
        }
      })
      .catch(() => {
        if (active) {
          setHealth({ loading: false, error: true, keys: null });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      rider: RIDER_PROFILE,
      chainVerified,
      stats,
      entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trail-shift-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTamper = async () => {
    const tampered = await onDemoTamper?.();
    if (tampered) {
      setTamperNotice(
        `Changed ${formatTime12h(tampered.time)} duration in IndexedDB. Tap Verify on Tape.`
      );
    }
  };

  const handleResetTape = async () => {
    await onDemoReset?.();
    setTamperNotice('Clean demo chain restored.');
  };

  const renderKeyStatus = (isSet) => {
    if (health.loading) {
      return <span className="font-mono text-xs text-muted">checking...</span>;
    }
    if (health.error || !health.keys) {
      return <span className="font-mono text-xs text-muted">key not set</span>;
    }
    return isSet ? (
      <span className="font-mono text-xs font-semibold text-event-payment">set</span>
    ) : (
      <span className="font-mono text-xs text-muted">key not set</span>
    );
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-4 pb-5 pt-4">
      <header className="border-b border-border pb-3">
        <BiText
          hi="Settings"
          hiDeva="सेटिंग्स"
          en="Recorder & account preferences"
          language={language}
          hiClassName="text-xl font-bold text-text leading-tight"
          enClassName="text-xs text-muted"
        />
      </header>

      <div className="mt-4 space-y-4">
        <section className="rounded-recorder border border-border bg-surface p-4">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-brand" />
            <BiText
              hi="Bhasha / Language"
              hiDeva="भाषा / Language"
              en="Primary script with English helper"
              language={language}
              hiClassName="text-base font-semibold text-text leading-tight"
              enClassName="text-xs text-muted"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onLanguageChange('hinglish')}
              className={`min-h-tap rounded-recorder border px-3 py-2 text-sm font-semibold transition-colors ${
                language === 'hinglish'
                  ? 'border-brand bg-bg text-brand'
                  : 'border-border bg-bg text-muted hover:text-text'
              }`}
            >
              Hinglish
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('deva')}
              className={`min-h-tap rounded-recorder border px-3 py-2 text-sm font-semibold transition-colors ${
                language === 'deva'
                  ? 'border-brand bg-bg text-brand'
                  : 'border-border bg-bg text-muted hover:text-text'
              }`}
            >
              हिन्दी
            </button>
          </div>
        </section>

        <section className="rounded-recorder border border-border bg-surface px-4 py-3">
          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            onClick={() => onDemoModeChange(!demoMode)}
            className="flex min-h-tap w-full items-center justify-between gap-4 text-left"
          >
            <BiText
              hi="Demo Mode"
              hiDeva="डेमो मोड"
              en="Simulate stops, voice & tamper test"
              language={language}
              hiClassName="text-base font-semibold text-text leading-tight"
              enClassName="text-xs text-muted"
            />
            <span
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                demoMode ? 'border-brand bg-brand' : 'border-border bg-bg'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full transition-transform ${
                  demoMode ? 'translate-x-6 bg-bg' : 'translate-x-1 bg-muted'
                }`}
              />
            </span>
          </button>

          {demoMode ? (
            <div className="mt-3 space-y-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={handleTamper}
                className="flex min-h-tap w-full items-center justify-between rounded-recorder border border-event-penalty/60 bg-bg px-3.5 py-2.5 text-left transition-colors hover:border-event-penalty"
              >
                <BiText
                  hi="Tamper test"
                  hiDeva="छेड़छाड़ जाँच (Tamper test)"
                  en="Secretly alter an old entry duration in IndexedDB"
                  language={language}
                  hiClassName="text-sm font-semibold text-event-penalty leading-tight"
                  enClassName="text-[11px] text-muted"
                />
                <AlertTriangle className="h-4 w-4 shrink-0 text-event-penalty" />
              </button>

              <button
                type="button"
                onClick={handleResetTape}
                className="flex min-h-tap w-full items-center justify-between rounded-recorder border border-border bg-bg px-3.5 py-2 text-left text-xs font-mono text-muted hover:text-text"
              >
                <span>Restore clean demo tape</span>
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              {tamperNotice ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg px-3 py-2 font-mono text-[11px] text-text">
                  <span>{tamperNotice}</span>
                  <button
                    type="button"
                    onClick={() => navigate('/tape')}
                    className="shrink-0 font-bold text-brand underline"
                  >
                    Tape →
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="rounded-recorder border border-border bg-surface p-4">
          <div className="flex items-center gap-2 pb-2">
            <KeyRound className="h-4 w-4 text-brand" />
            <BiText
              hi="API Key Status"
              hiDeva="API कुंजी स्थिति"
              en="Server environment (/api/health)"
              language={language}
              hiClassName="text-base font-semibold text-text leading-tight"
              enClassName="text-xs text-muted"
            />
          </div>

          <div className="divide-y divide-border border-t border-border">
            <div className="py-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-text">ANTHROPIC_API_KEY</span>
                {renderKeyStatus(Boolean(health.keys?.anthropic))}
              </div>
              <p className="mt-1 text-xs leading-snug text-muted">
                {language === 'deva'
                  ? 'Claude AI से सटीक एंट्री और कस्टम इंग्लिश शिकायत पत्र बनाता है।'
                  : 'Claude AI se behtar extraction aur custom English complaint letter milta hai.'}
              </p>
              <p className="text-[11px] text-muted/80">
                Adds Claude Haiku extraction &amp; tailored English letters (rules work offline without it).
              </p>
            </div>

            <div className="py-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-text">SARVAM_API_KEY</span>
                {renderKeyStatus(Boolean(health.keys?.sarvam))}
              </div>
              <p className="mt-1 text-xs leading-snug text-muted">
                {language === 'deva'
                  ? 'सरवम से भारतीय भाषाओं की आवाज़ पहचान बेहतर होती है।'
                  : 'Sarvam se Hindi aur Indian bhasha speech support aur tez hota hai.'}
              </p>
              <p className="text-[11px] text-muted/80">
                Adds Sarvam Indian-language speech support (browser hi-IN speech works without it).
              </p>
            </div>
          </div>

          {health.error ? (
            <div
              role="alert"
              className="mt-2 rounded-lg border border-event-penalty/40 bg-bg px-3 py-2 text-xs text-event-penalty"
            >
              <p className="font-semibold">
                {language === 'deva'
                  ? 'सर्वर से संपर्क नहीं हो पाया'
                  : 'Server se sampark nahi ho paya'}
              </p>
              <p className="text-[11px] text-muted">
                Offline or server unreachable — key check unavailable
              </p>
            </div>
          ) : null}
        </section>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-tap w-full items-center justify-between rounded-recorder border border-border bg-surface px-4 py-3 text-left transition-colors hover:border-text/40"
          >
            <BiText
              hi="Apna data export karein"
              hiDeva="अपना डेटा एक्सपोर्ट करें"
              en="Download JSON backup of all sealed clips"
              language={language}
              hiClassName="text-base font-semibold text-text leading-tight"
              enClassName="text-xs text-muted"
            />
            <Download className="h-5 w-5 text-brand" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/onboarding')}
            className="flex min-h-tap w-full items-center justify-between rounded-recorder border border-border bg-surface px-4 py-3 text-left transition-colors hover:border-text/40"
          >
            <BiText
              hi="Intro phir se dekhein"
              hiDeva="परिचय फिर से देखें"
              en="View 3-slide onboarding"
              language={language}
              hiClassName="text-base font-semibold text-text leading-tight"
              enClassName="text-xs text-muted"
            />
            <RotateCcw className="h-5 w-5 text-muted" />
          </button>
        </div>
      </div>
    </div>
  );
}
