import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { ArrowLeft, Copy, Share2, Download, Check } from 'lucide-react';
import {
  COMPLAINT_PLATFORMS,
  EVENT_TYPES,
  RIDER_PROFILE,
  buildComplaintText,
} from '../data/sample';
import { getSealCode } from '../store/chain';
import BiText from './BiText';

export default function Complaint({
  entries,
  entriesLoaded = true,
  stats,
  chainVerified,
  language,
}) {
  const navigate = useNavigate();
  const [platform, setPlatform] = useState(COMPLAINT_PLATFORMS[0]);
  const [letterText, setLetterText] = useState(() =>
    buildComplaintText(entries, stats, chainVerified, COMPLAINT_PLATFORMS[0])
  );
  const [loadingLetter, setLoadingLetter] = useState(false);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let active = true;
    const fallbackText = buildComplaintText(entries, stats, chainVerified, platform);
    setLetterText(fallbackText);

    if (entries.length === 0) {
      setOfflineFallback(false);
      return undefined;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOfflineFallback(true);
      return undefined;
    }

    setLoadingLetter(true);
    setOfflineFallback(false);
    fetch('/api/complaint', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ entries, platform }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Complaint endpoint error');
        return res.json();
      })
      .then((data) => {
        if (active && typeof data?.text === 'string' && data.text.trim()) {
          setLetterText(data.text);
          setOfflineFallback(false);
        }
      })
      .catch(() => {
        if (active) {
          setLetterText(fallbackText);
          setOfflineFallback(true);
        }
      })
      .finally(() => {
        if (active) setLoadingLetter(false);
      });

    return () => {
      active = false;
    };
  }, [entries, stats, chainVerified, platform]);

  const showTempFeedback = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2200);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letterText);
      showTempFeedback('Copied');
    } catch {
      showTempFeedback('Copy unavailable');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Trail Dispute Letter — ${platform}`,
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

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 44;
    const maxWidth = pageWidth - margin * 2;
    let y = 52;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('TRAIL BLACK BOX · OFFICIAL DISPUTE RECORD', margin, y);
    y += 18;

    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.text(
      `Platform: ${platform} | Rider: ${RIDER_PROFILE.name} (${RIDER_PROFILE.riderId})`,
      margin,
      y
    );
    y += 16;

    doc.setDrawColor(180);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    doc.setFont('courier', 'normal');
    doc.setFontSize(9.5);
    const wrapped = doc.splitTextToSize(letterText, maxWidth);
    for (const line of wrapped) {
      if (y > pageHeight - 56) {
        doc.addPage();
        y = 52;
      }
      doc.text(line, margin, y);
      y += 13;
    }

    const slug = platform.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    doc.save(`trail-complaint-${slug}.pdf`);
    showTempFeedback('PDF saved');
  };

  const narrativePart = letterText.split('\n\nEVIDENCE TABLE')[0] || letterText;
  const verifiedLine =
    letterText
      .split('\n')
      .find((line) => line.startsWith('Chain verified at') || line.startsWith('Chain check')) ||
    `Chain verified at ${new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })}`;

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
          <span className="font-mono text-xs text-muted">
            {loadingLetter ? 'DRAFTING...' : 'DISPUTE LETTER'}
          </span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        <div className="no-print mb-3">
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted">
            SELECT PLATFORM / PORTAL
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COMPLAINT_PLATFORMS.map((p) => {
              const active = platform === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`min-h-[44px] rounded-recorder border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-brand bg-brand text-bg'
                      : 'border-border bg-surface text-text hover:border-text/40'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        {offlineFallback ? (
          <div className="no-print mb-3 rounded-recorder border border-event-waiting/40 bg-surface px-3 py-2 text-xs text-event-waiting">
            <span className="font-semibold">
              {language === 'deva'
                ? 'ऑफ़लाइन मोड: लोकल टेम्पलेट तैयार है'
                : 'Offline mode: local template tayyar hai'}
            </span>
            <span className="block text-[11px] text-muted">
              Server unreachable — using offline template letter
            </span>
          </div>
        ) : null}

        {entriesLoaded && entries.length === 0 ? (
          <div className="rounded-recorder border border-border bg-surface p-5 text-center">
            <BiText
              hi="Complaint ke liye koi clip nahi hai"
              hiDeva="शिकायत के लिए कोई क्लिप नहीं है"
              en="Record at least one shift stop before generating a complaint letter"
              language={language}
              hiClassName="text-base font-semibold text-text"
              enClassName="text-xs text-muted mt-1"
            />
          </div>
        ) : (
        <article className="print-paper rounded-recorder border border-[#D4CFC4] bg-[#F4F1EA] p-4 text-[#121417]">
          <div className="flex items-start justify-between border-b border-[#D4CFC4] pb-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52565E]">
                TRAIL BLACK BOX · {platform.toUpperCase()}
              </p>
              <h1 className="mt-1 text-lg font-bold leading-tight text-[#121417]">
                Rider Wait-Time & Penalty Dispute
              </h1>
            </div>
            <span className="font-mono text-xs font-semibold text-[#121417]">
              {RIDER_PROFILE.shiftDate}
            </span>
          </div>

          <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#121417]">
            {narrativePart}
          </pre>

          <div className="mt-4 overflow-x-auto border-t border-b border-[#D4CFC4] py-2">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4CFC4] font-mono text-[10px] uppercase text-[#52565E]">
                  <th className="py-1.5 pr-2">Time</th>
                  <th className="py-1.5 pr-2">Place / Order</th>
                  <th className="py-1.5 pr-2">Type</th>
                  <th className="py-1.5 pr-2 text-right">Dur</th>
                  <th className="py-1.5 text-right">Seal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DFD6]">
                {entries.map((entry) => {
                  const order = entry.orderId || entry.order || '----';
                  const mins = Number(entry.stopMinutes ?? entry.durationMin) || 0;
                  return (
                    <tr key={entry.id}>
                      <td className="py-1.5 pr-2 align-top font-mono text-[11px] text-[#343840]">
                        {entry.time}
                      </td>
                      <td className="py-1.5 pr-2 align-top">
                        <div className="text-[11px] font-semibold text-[#121417]">
                          {entry.place || 'GPS stop'}
                        </div>
                        <span className="font-mono text-[10px] text-[#52565E]">
                          #{order}
                        </span>
                      </td>
                      <td className="py-1.5 pr-2 align-top text-[11px] text-[#343840]">
                        {EVENT_TYPES[entry.type]?.en || 'Other'}
                      </td>
                      <td className="py-1.5 pr-2 align-top text-right font-mono text-[11px] text-[#121417]">
                        {mins}m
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

          <p className="mt-3 font-mono text-[11px] text-[#343840]">{verifiedLine}</p>

          <div className="mt-3 flex items-center justify-between">
            <div className="inline-block rounded border-2 border-[#FF5F1F] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#121417]">
              SEALED · {stats.totalEntries} entries ·{' '}
              {chainVerified ? 'chain verified' : 'chain broken'}
            </div>
          </div>
        </article>
        )}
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
          onClick={handleDownloadPdf}
          className="flex min-h-tap flex-col items-center justify-center gap-1 rounded-recorder bg-brand px-2 py-2 text-bg"
        >
          <Download className="h-4 w-4" />
          <span className="text-xs font-bold">Download PDF</span>
        </button>
      </div>
    </div>
  );
}
