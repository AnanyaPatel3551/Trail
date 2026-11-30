import { useEffect, useState } from 'react';
import { Mic, PauseCircle, Navigation, AlertTriangle } from 'lucide-react';
import { EVENT_TYPES, RIDER_PROFILE } from '../data/sample';
import { getSealCode } from '../store/chain';
import BiText from './BiText';

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function Shift({
  stats,
  latestEntry,
  demoMode,
  language,
  onOpenPrompt,
}) {
  const [isStopped, setIsStopped] = useState(true);
  const [stopSeconds, setStopSeconds] = useState(12 * 60 + 4);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
      if (isStopped) {
        setStopSeconds((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isStopped]);

  const toggleStatus = () => {
    if (isStopped) {
      setIsStopped(false);
    } else {
      setStopSeconds(12 * 60 + 4);
      setIsStopped(true);
    }
  };

  const latestColor = latestEntry ? EVENT_TYPES[latestEntry.type]?.color : '#FF5F1F';

  return (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-4 pb-5 pt-4">
      <div className="space-y-4">
        <header className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-brand" />
            <span className="font-mono text-xs font-semibold tracking-wider text-text">
              REC
            </span>
            <span className="font-mono text-xs text-muted">· {RIDER_PROFILE.zone}</span>
          </div>
          <div className="flex items-center gap-2">
            {demoMode ? (
              <span className="rounded border border-brand/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand">
                DEMO
              </span>
            ) : null}
            <span className="font-mono text-xs text-muted">{clockText}</span>
          </div>
        </header>

        <section className="rounded-recorder border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-muted">
              {isStopped ? 'STATIONARY · BLACK BOX ARMED' : 'MOVING · LISTENING'}
            </span>
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: isStopped ? '#F5B700' : '#3DDC97' }}
            />
          </div>

          {isStopped ? (
            <div className="mt-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-bold text-text">
                  {language === 'deva' ? 'रुके हुए:' : 'Ruke hue:'}
                </span>
                <span className="font-mono text-4xl font-bold tracking-tight text-event-waiting">
                  {formatClock(stopSeconds)}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Stopped timer running — tap mic to log reason
              </p>
            </div>
          ) : (
            <div className="mt-3">
              <h1 className="text-3xl font-bold leading-tight text-text">
                {language === 'deva' ? 'राइड चल रही है' : 'Ride chal rahi hai'}
              </h1>
              <p className="mt-1 text-xs text-muted">
                On the move — Trail auto-prompts if you stop
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleStatus}
              className="flex min-h-tap flex-1 items-center justify-center gap-2 rounded-recorder border border-border bg-bg px-3 py-2 text-sm font-medium text-text transition-colors hover:border-text/40"
            >
              {isStopped ? (
                <>
                  <Navigation className="h-4 w-4 text-event-payment" />
                  <BiText
                    hi="Ride shuru"
                    hiDeva="राइड शुरू"
                    en="Mark moving"
                    language={language}
                    hiClassName="text-sm font-semibold text-text leading-tight"
                    enClassName="text-[11px] text-muted leading-tight"
                  />
                </>
              ) : (
                <>
                  <PauseCircle className="h-4 w-4 text-event-waiting" />
                  <BiText
                    hi="Ruk gaya"
                    hiDeva="रुक गया"
                    en="Simulate stop"
                    language={language}
                    hiClassName="text-sm font-semibold text-text leading-tight"
                    enClassName="text-[11px] text-muted leading-tight"
                  />
                </>
              )}
            </button>

            {demoMode ? (
              <button
                type="button"
                onClick={onOpenPrompt}
                className="flex min-h-tap items-center justify-center gap-2 rounded-recorder border border-brand/60 bg-bg px-3.5 py-2 text-left transition-colors hover:border-brand"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-brand" />
                <BiText
                  hi="22m alert"
                  hiDeva="22m अलर्ट"
                  en="Test prompt"
                  language={language}
                  hiClassName="text-sm font-semibold text-brand leading-tight"
                  enClassName="text-[11px] text-muted leading-tight"
                />
              </button>
            ) : null}
          </div>
        </section>

        <section
          aria-label="Today stats"
          className="flex items-stretch divide-x divide-border rounded-recorder border border-border bg-surface"
        >
          <div className="flex-1 px-3 py-3.5">
            <p className="font-mono text-2xl font-bold text-text">{stats.totalWaitMin}m</p>
            <p className="mt-0.5 text-xs text-muted">
              {language === 'deva' ? 'रुका समय · Wait' : 'Ruka samay · Wait'}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="font-mono text-2xl font-bold text-text">{stats.totalEntries}</p>
            <p className="mt-0.5 text-xs text-muted">
              {language === 'deva' ? 'क्लिप · Entries' : 'Clips · Entries'}
            </p>
          </div>
          <div className="flex-1 px-3 py-3.5">
            <p className="font-mono text-2xl font-bold text-brand">₹{stats.totalLostInr}</p>
            <p className="mt-0.5 text-xs text-muted">
              {language === 'deva' ? 'नुकसान · Lost' : 'Nuksaan · ₹ Lost'}
            </p>
          </div>
        </section>

        {latestEntry ? (
          <section className="rounded-recorder border border-border bg-surface px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                LAST SEALED CLIP
              </span>
              <span className="font-mono text-xs font-semibold text-text">
                {getSealCode(latestEntry.hash)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2.5">
              <span
                className="h-3 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: latestColor }}
              />
              <p className="truncate text-sm font-medium text-text">{latestEntry.place}</p>
              <span className="ml-auto shrink-0 font-mono text-xs text-muted">
                {latestEntry.time}
              </span>
            </div>
          </section>
        ) : null}
      </div>

      <div className="flex flex-col items-center pt-4">
        <button
          type="button"
          onClick={onOpenPrompt}
          aria-label="Bolne ke liye dabayein / Record voice clip"
          className="flex h-24 w-24 items-center justify-center rounded-full bg-brand text-bg transition-transform active:scale-95"
        >
          <Mic className="h-10 w-10" strokeWidth={2.25} />
        </button>
        <div className="mt-2.5 text-center">
          <BiText
            hi="Bolne ke liye dabayein"
            hiDeva="बोलने के लिए दबाएँ"
            en="Tap to record proof"
            language={language}
            hiClassName="text-sm font-semibold text-text"
            enClassName="text-xs text-muted"
          />
        </div>
      </div>
    </div>
  );
}
