import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, AlertOctagon, Disc3 } from 'lucide-react';
import { EVENT_TYPES, formatTime12h } from '../data/sample';
import { getSealCode } from '../store/chain';
import BiText from './BiText';

export default function Tape({
  entries,
  entriesLoaded = true,
  chainStatus,
  onVerifyChain,
  language,
}) {
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(false);
  const [scanIndex, setScanIndex] = useState(-1);

  const reversedEntries = [...entries].reverse();
  const brokenEntry =
    !chainStatus.ok && chainStatus.brokenAt !== null
      ? entries[chainStatus.brokenAt] || null
      : null;

  useEffect(() => {
    setScanIndex(-1);
    setVerifying(false);
  }, [entries.length]);

  const handleVerify = async () => {
    if (verifying) return;
    setVerifying(true);
    setScanIndex(0);

    const resultPromise = onVerifyChain();

    for (let i = 0; i < reversedEntries.length; i += 1) {
      setScanIndex(i);
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 85));
    }

    await resultPromise;
    setScanIndex(-1);
    setVerifying(false);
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
            verifying
              ? 'border-brand bg-surface text-brand'
              : !chainStatus.ok
                ? 'border-event-penalty bg-surface text-event-penalty'
                : 'border-event-payment/60 bg-surface text-event-payment'
          }`}
        >
          {verifying ? (
            <ShieldCheck className="h-4 w-4 text-brand" />
          ) : !chainStatus.ok ? (
            <AlertOctagon className="h-4 w-4 text-event-penalty" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-event-payment" />
          )}
          <span>
            {verifying
              ? 'Verifying...'
              : !chainStatus.ok
                ? 'Broken · Verify'
                : `Verified · ${entries.length}/${entries.length}`}
          </span>
        </button>
      </header>

      {brokenEntry ? (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2.5 border-b border-event-penalty/40 bg-event-penalty/15 px-4 py-2.5 font-mono text-xs font-semibold text-event-penalty"
        >
          <AlertOctagon className="h-4 w-4 shrink-0" />
          <span>Chain broken at {formatTime12h(brokenEntry.time)}</span>
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {!entriesLoaded ? null : reversedEntries.length === 0 ? (
          <div className="rounded-recorder border border-border bg-surface p-5 text-center">
            <Disc3 className="mx-auto h-8 w-8 text-muted" />
            <div className="mt-3">
              <BiText
                hi="Abhi koi clip record nahi hui"
                hiDeva="अभी कोई क्लिप रिकॉर्ड नहीं हुई"
                en="No clips recorded yet — tap mic on Shift to record proof"
                language={language}
                hiClassName="text-base font-semibold text-text"
                enClassName="text-xs text-muted mt-1"
              />
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-4 min-h-tap rounded-recorder bg-brand px-5 py-2.5 text-sm font-bold text-bg"
            >
              {language === 'deva' ? 'शिफ़्ट पर जाएँ · Shift' : 'Shift par jayein · Home'}
            </button>
          </div>
        ) : (
        <div className="relative pl-14">
          <div
            aria-hidden="true"
            className="absolute bottom-2 left-[44px] top-2 w-px bg-border"
          />

          <div className="space-y-4">
            {reversedEntries.map((entry, idx) => {
              const meta = EVENT_TYPES[entry.type] || EVENT_TYPES.other;
              const isBroken = brokenEntry?.id === entry.id;
              const isScanning = verifying && idx === scanIndex;
              const isScannedOk = verifying && idx < scanIndex;
              const isUnclear = entry.confirmed === false;
              const stripeColor = isBroken
                ? '#FF4D4D'
                : isUnclear
                  ? '#9A9FA8'
                  : meta.color;
              const orderLabel = entry.orderId || '----';
              const mins = Number(entry.stopMinutes) || 0;
              const amt = Number(entry.amount) || 0;
              const isPendingStamp = !entry.serverStamp || entry.serverStamp === 'pending';

              return (
                <article key={entry.id} className="relative">
                  <div className="absolute -left-14 top-3 flex w-[46px] items-center justify-end gap-1.5">
                    <span
                      className={`font-mono text-xs font-medium ${
                        isBroken ? 'font-bold text-event-penalty' : 'text-muted'
                      }`}
                    >
                      {entry.time}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full transition-transform ${
                        isScanning ? 'scale-125' : ''
                      }`}
                      style={{
                        backgroundColor: isScanning
                          ? '#FF5F1F'
                          : isScannedOk
                            ? '#3DDC97'
                            : stripeColor,
                      }}
                    />
                  </div>

                  <div
                    className={`rounded-recorder border p-3.5 transition-colors ${
                      isBroken
                        ? 'border-event-penalty bg-event-penalty/10'
                        : isScanning
                          ? 'border-brand bg-surface'
                          : 'border-border bg-surface'
                    }`}
                    style={{ borderLeftWidth: '4px', borderLeftColor: stripeColor }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="font-mono text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: stripeColor }}
                        >
                          {isBroken
                            ? `TAMPERED · CHAIN BROKEN AT ${formatTime12h(entry.time).toUpperCase()}`
                            : isUnclear
                              ? 'UNCLEAR · END-OF-SHIFT REVIEW'
                              : `${language === 'deva' ? meta.hiDeva : meta.hi} · ${meta.en}`}
                        </span>
                        <h2 className="mt-0.5 text-base font-semibold leading-snug text-text">
                          {entry.place || 'GPS stop recorded'}
                        </h2>
                      </div>
                      <span className="shrink-0 rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-xs font-semibold text-text">
                        {getSealCode(entry.hash)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
                      <span>#{orderLabel}</span>
                      <span>{mins}m</span>
                      {amt > 0 ? <span className="text-brand">₹{amt}</span> : null}
                      <span
                        className={`ml-auto text-[10px] uppercase ${
                          isPendingStamp ? 'text-event-waiting' : 'text-event-payment'
                        }`}
                      >
                        {isPendingStamp ? 'STAMP PENDING' : 'STAMPED'}
                      </span>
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
        )}
      </div>
    </div>
  );
}
