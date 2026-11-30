import { useNavigate } from 'react-router-dom';
import { FileText, ChevronRight, Volume2 } from 'lucide-react';
import { EVENT_TYPES, buildHisaabSpokenSummary } from '../data/sample';
import { speak } from '../voice/speak';
import BiText from './BiText';

export default function Hisaab({ entries, entriesLoaded = true, stats, language }) {
  const navigate = useNavigate();

  const breakdown = Object.values(EVENT_TYPES)
    .map((meta) => {
      const matching = entries.filter((e) => e.type === meta.id);
      const minutes = matching.reduce(
        (sum, e) => sum + (Number(e.stopMinutes ?? e.durationMin) || 0),
        0
      );
      const amount = matching.reduce(
        (sum, e) => sum + (Number(e.amount ?? e.amountInr) || 0),
        0
      );
      return {
        ...meta,
        count: matching.length,
        minutes,
        amount,
      };
    })
    .filter((item) => item.id !== 'other' || item.count > 0);

  const maxCount = Math.max(1, ...breakdown.map((b) => b.count));

  const handleSpeakSummary = () => {
    speak(buildHisaabSpokenSummary(stats));
  };

  return (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-4 pb-5 pt-4">
      <div className="space-y-4">
        <header className="flex items-center justify-between border-b border-border pb-3">
          <BiText
            hi="Aaj ka Hisaab"
            hiDeva="आज का हिसाब"
            en="Today's shift ledger"
            language={language}
            hiClassName="text-xl font-bold text-text leading-tight"
            enClassName="text-xs text-muted"
          />
          <button
            type="button"
            onClick={handleSpeakSummary}
            aria-label="Listen to Hisaab summary"
            className="flex min-h-tap items-center gap-1.5 rounded-recorder border border-border bg-surface px-3 py-2 font-mono text-xs text-text hover:border-brand"
          >
            <Volume2 className="h-4 w-4 text-brand" />
            <span>Sunao</span>
          </button>
        </header>

        <section className="rounded-recorder border border-border bg-surface p-4">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted">
            WAIT EARNINGS LOSS · {stats.waitingMinutes}M × ₹102/HR
          </p>
          <p className="mt-1 font-mono text-5xl font-bold tracking-tight text-brand">
            ₹{stats.waitLossInr}
          </p>
          <p className="mt-1 text-xs text-muted">
            {stats.penaltyCount > 0
              ? `${stats.penaltyCount} penalty dispute available · ₹${stats.totalLostInr} deducted/shortfall`
              : `₹${stats.totalLostInr} disputed deductions / shortfalls`}
          </p>

          <div className="mt-4 flex divide-x divide-border border-t border-border pt-3">
            <div className="flex-1 pr-3">
              <p className="font-mono text-2xl font-bold text-text">
                {stats.waitingMinutes}m
              </p>
              <p className="text-xs text-muted">
                {language === 'deva' ? 'फ़्री इंतज़ार · Waited' : 'Free wait time'}
              </p>
            </div>
            <div className="flex-1 pl-4">
              <p className="font-mono text-2xl font-bold text-text">
                {stats.totalEntries}
              </p>
              <p className="text-xs text-muted">
                {language === 'deva' ? 'सील्ड क्लिप्स · Clips' : 'Sealed entries'}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-recorder border border-border bg-surface p-4">
          {entriesLoaded && entries.length === 0 ? (
            <div className="py-3 text-center">
              <BiText
                hi="Aaj abhi tak koi entry nahi"
                hiDeva="आज अभी तक कोई एंट्री नहीं"
                en="No incidents recorded yet — Shift screen par mic dabayein"
                language={language}
                hiClassName="text-base font-semibold text-text"
                enClassName="text-xs text-muted mt-1"
              />
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between">
                <BiText
                  hi="Har tarah ki ghatna"
                  hiDeva="हर तरह की घटना"
                  en="Breakdown by event type"
                  language={language}
                  hiClassName="text-base font-semibold text-text leading-tight"
                  enClassName="text-xs text-muted"
                />
                <span className="font-mono text-xs text-muted">COUNT / LOSS</span>
              </div>

              <div className="space-y-3.5">
                {breakdown.map((item) => {
                  const widthPct =
                    item.count === 0
                      ? 0
                      : Math.max(12, Math.round((item.count / maxCount) * 100));
                  return (
                    <div key={item.id}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-medium text-text">
                          {language === 'deva' ? item.hiDeva : item.hi}{' '}
                          <span className="text-xs text-muted">/ {item.en}</span>
                        </span>
                        <span className="font-mono text-xs text-muted">
                          {item.count}x · {item.minutes}m
                          {item.amount > 0 ? ` · ₹${item.amount}` : ''}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-bg">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={() => navigate('/complaint')}
          className="flex min-h-tap w-full items-center justify-between rounded-recorder bg-brand px-5 py-3.5 text-left text-bg transition-opacity active:opacity-90"
        >
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-bg" strokeWidth={2.2} />
            <BiText
              hi="Complaint banao"
              hiDeva="शिकायत पत्र बनाओ"
              en="Generate official complaint letter"
              language={language}
              hiClassName="text-lg font-bold text-bg leading-tight"
              enClassName="text-xs font-medium text-bg/80 leading-tight"
            />
          </div>
          <ChevronRight className="h-6 w-6 text-bg" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
