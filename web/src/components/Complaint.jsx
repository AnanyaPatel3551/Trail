import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Copy, Share2, Download, Check } from 'lucide-react';
import { EVENT_TYPES, RIDER_PROFILE, buildComplaintText } from '../data/sample';
import { getSealCode } from '../store/chain';
import BiText from './BiText';

export default function Complaint({ entries, stats, chainVerified, language }) {
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');

  const letterText = buildComplaintText(entries, stats, chainVerified);

  const showTempFeedback = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2200);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letterText);
      showTempFeedback('Copied to clipboard');
    } catch {
      showTempFeedback('Copy unavailable in this browser');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Trail Shift Evidence — ${RIDER_PROFILE.riderId}`,
          text: letterText,
        });
        showTempFeedback('Shared');
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopy();
  };

  const handlePdf = () => {
    window.print();
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <header className="no-print flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
        <button
          type="button"
          onClick={() => navigate('/hisaab')}
          className="flex min-h-tap items-center gap-2 pr-3 text-sm font-medium text-text hover:text-brand"
        >
          <ArrowLeft className="h-5 w-5" />
          <BiText
            hi="Wapas"
            hiDeva="वापस"
            en="Back to Hisaab"
            language={language}
            hiClassName="text-sm font-semibold text-text leading-tight"
            enClassName="text-[11px] text-muted leading-tight"
          />
        </button>

        {feedback ? (
          <span className="inline-flex items-center gap-1 font-mono text-xs text-event-payment">
            <Check className="h-3.5 w-3.5" />
            {feedback}
          </span>
        ) : (
          <span className="font-mono text-xs text-muted">DISPUTE LETTER</span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <article className="print-paper rounded-recorder border border-[#D4CFC4] bg-[#F4F1EA] p-4 text-[#121417]">
          <div className="flex items-start justify-between border-b border-[#D4CFC4] pb-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52565E]">
                TRAIL BLACK BOX · OFFICIAL RECORD
              </p>
              <h1 className="mt-1 text-lg font-bold leading-tight text-[#121417]">
                Rider Wait-Time & Penalty Dispute
              </h1>
            </div>
            <span className="font-mono text-xs font-semibold text-[#121417]">
              {RIDER_PROFILE.shiftDate}
            </span>
          </div>

          <div className="mt-3 space-y-1 text-xs text-[#343840]">
            <p>
              <span className="font-semibold">To:</span> Partner Grievance Cell (Bengaluru South)
            </p>
            <p>
              <span className="font-semibold">From:</span> {RIDER_PROFILE.name} (
              <span className="font-mono">{RIDER_PROFILE.riderId}</span>)
            </p>
            <p>
              <span className="font-semibold">Zone:</span>{' '}
              <span className="font-mono">{RIDER_PROFILE.zone}</span>
            </p>
          </div>

          <p className="mt-3 text-sm leading-snug text-[#121417]">
            During my active delivery shift on {RIDER_PROFILE.shiftDate}, Trail recorded{' '}
            <span className="font-mono font-bold">{stats.totalEntries}</span> verified events
            totalling <span className="font-mono font-bold">{stats.totalWaitMin} mins</span> of
            road/restaurant delays and{' '}
            <span className="font-mono font-bold">₹{stats.totalLostInr}</span> in disputed
            penalties or shortfalls. Please review and reimburse per partner payout policy.
          </p>

          <div className="mt-4 overflow-x-auto border-t border-b border-[#D4CFC4] py-2">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4CFC4] font-mono text-[10px] uppercase text-[#52565E]">
                  <th className="py-1.5 pr-2">Time</th>
                  <th className="py-1.5 pr-2">Event / Place</th>
                  <th className="py-1.5 pr-2 text-right">Loss</th>
                  <th className="py-1.5 text-right">Seal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DFD6]">
                {entries.map((entry) => {
                  const order = entry.orderId || entry.order || '----';
                  const mins = Number(entry.stopMinutes ?? entry.durationMin) || 0;
                  const amt = Number(entry.amount ?? entry.amountInr) || 0;
                  return (
                    <tr key={entry.id}>
                      <td className="py-1.5 pr-2 align-top font-mono text-[11px] text-[#343840]">
                        {entry.time}
                      </td>
                      <td className="py-1.5 pr-2 align-top">
                        <span className="font-semibold text-[#121417]">
                          {EVENT_TYPES[entry.type]?.en || 'Other'}
                        </span>{' '}
                        <span className="font-mono text-[11px] text-[#52565E]">
                          #{order}
                        </span>
                        <div className="text-[11px] text-[#343840]">{entry.place}</div>
                      </td>
                      <td className="py-1.5 pr-2 align-top text-right font-mono text-[11px] text-[#121417]">
                        {mins}m
                        {amt > 0 ? <div>₹{amt}</div> : null}
                      </td>
                      <td className="py-1.5 align-top text-right font-mono text-[11px] font-bold text-[#121417]">
                        {getSealCode(entry.hash)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="inline-block rounded border-2 border-[#FF5F1F] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#121417]">
              SEALED · {stats.totalEntries} entries ·{' '}
              {chainVerified ? 'chain verified' : 'chain pending'}
            </div>
          </div>
        </article>
      </div>

      <div className="no-print grid shrink-0 grid-cols-3 gap-2 border-t border-border bg-bg px-4 py-3">
        <button
          type="button"
          onClick={handleCopy}
          className="flex min-h-tap flex-col items-center justify-center gap-1 rounded-recorder border border-border bg-surface px-2 py-2 text-text hover:border-text/40"
        >
          <Copy className="h-4 w-4" />
          <span className="text-xs font-semibold">Copy</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex min-h-tap flex-col items-center justify-center gap-1 rounded-recorder border border-border bg-surface px-2 py-2 text-text hover:border-text/40"
        >
          <Share2 className="h-4 w-4" />
          <span className="text-xs font-semibold">Share</span>
        </button>

        <button
          type="button"
          onClick={handlePdf}
          className="flex min-h-tap flex-col items-center justify-center gap-1 rounded-recorder bg-brand px-2 py-2 text-bg"
        >
          <Download className="h-4 w-4" />
          <span className="text-xs font-bold">Download PDF</span>
        </button>
      </div>
    </div>
  );
}
