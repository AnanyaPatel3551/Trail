import { useState } from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { EVENT_TYPES } from '../data/sample';
import BiText from './BiText';

export default function Tape({
  entries,
  chainVerified,
  onVerifyChain,
  language,
}) {
  const [verifying, setVerifying] = useState(false);

  const handleVerify = () => {
    setVerifying(true);
    setTimeout(() => {
      onVerifyChain();
      setVerifying(false);
    }, 350);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3.5">
        <BiText
          hi="Aaj ka Tape"
          hiDeva="आज का टेप"
          en="Sealed shift timeline"
          language={language}
          hiClassName="text-xl font-bold text-text leading-tight"
          enClassName="text-xs text-muted"
        />

        <button
          type="button"
          onClick={handleVerify}
          className={`flex min-h-tap items-center gap-2 rounded-recorder border px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
            chainVerified
              ? 'border-event-payment/60 bg-surface text-event-payment'
              : 'border-border bg-surface text-text hover:border-brand'
          }`}
        >
          {chainVerified ? (
            <CheckCircle2 className="h-4 w-4 text-event-payment" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-brand" />
          )}
          <span>
            {verifying
              ? 'Checking...'
              : chainVerified
                ? `Verified · ${entries.length}/${entries.length}`
                : 'Verify chain'}
          </span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="relative pl-14">
          <div
            aria-hidden="true"
            className="absolute bottom-2 left-[44px] top-2 w-px bg-border"
          />

          <div className="space-y-4">
            {entries.map((entry) => {
              const meta = EVENT_TYPES[entry.type] || EVENT_TYPES.waiting;
              const stripeColor = entry.unclear ? '#9A9FA8' : meta.color;
              return (
                <article key={entry.id} className="relative">
                  <div className="absolute -left-14 top-3 flex w-[46px] items-center justify-end gap-1.5">
                    <span className="font-mono text-xs font-medium text-muted">
                      {entry.time}
                    </span>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: stripeColor }}
                    />
                  </div>

                  <div
                    className="rounded-recorder border border-border bg-surface p-3.5"
                    style={{ borderLeftWidth: '4px', borderLeftColor: stripeColor }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="font-mono text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: stripeColor }}
                        >
                          {entry.unclear
                            ? 'UNCLEAR · END-OF-SHIFT REVIEW'
                            : `${language === 'deva' ? meta.hiDeva : meta.hi} · ${meta.en}`}
                        </span>
                        <h2 className="mt-0.5 text-base font-semibold leading-snug text-text">
                          {entry.place}
                        </h2>
                      </div>
                      <span className="shrink-0 rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-xs font-semibold text-text">
                        {entry.seal}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
                      <span>#{entry.order}</span>
                      <span>{entry.durationMin}m</span>
                      {entry.amountInr > 0 ? (
                        <span className="text-brand">₹{entry.amountInr}</span>
                      ) : null}
                    </div>

                    <p className="mt-2 text-sm leading-snug text-text/90">
                      “{entry.transcript}”
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
