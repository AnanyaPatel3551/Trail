import { useEffect, useState } from 'react';
import {
  Check,
  Pencil,
  Mic,
  MapPin,
  Hash,
  IndianRupee,
  Tag,
} from 'lucide-react';
import { EVENT_TYPES } from '../data/sample';
import BiText from './BiText';

export default function ConfirmCard({
  isOpen,
  draft,
  voiceHint,
  onConfirm,
  onRejectForCorrection,
  onCancel,
  language = 'hinglish',
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(draft);

  useEffect(() => {
    setForm(draft);
    setEditing(false);
  }, [draft]);

  if (!isOpen || !draft || !form) return null;

  const meta = EVENT_TYPES[form.type] || EVENT_TYPES.other;
  const displayOrder = form.orderId || form.order || null;
  const displayAmount =
    form.amount !== null && form.amount !== undefined
      ? form.amount
      : form.amountInr || null;
  const displayPlace = form.place || 'GPS stop pending';
  const displayNote = form.note || form.transcript || '';

  const chips = [
    {
      key: 'type',
      label: 'TYPE',
      value: `${language === 'deva' ? meta.hiDeva : meta.hi} (${meta.en})`,
      Icon: Tag,
      accent: meta.color,
      delay: '60ms',
    },
    {
      key: 'place',
      label: 'PLACE',
      value: displayPlace,
      Icon: MapPin,
      accent: '#F2EFE9',
      delay: '180ms',
    },
    {
      key: 'order',
      label: 'ORDER',
      value: displayOrder ? `#${displayOrder}` : 'Not stated',
      Icon: Hash,
      accent: '#F2EFE9',
      delay: '300ms',
    },
    ...(displayAmount !== null && displayAmount > 0
      ? [
          {
            key: 'amount',
            label: 'AMOUNT',
            value: `₹${displayAmount}`,
            Icon: IndianRupee,
            accent: '#FF5F1F',
            delay: '420ms',
          },
        ]
      : []),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm captured event"
      className="no-print absolute inset-0 z-50 flex flex-col justify-end bg-bg/95 p-4"
    >
      <div className="rounded-recorder border border-border bg-surface p-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <BiText
            hi="Kya yeh sahi hai?"
            hiDeva="क्या यह सही है?"
            en="Say 'Haan' to seal or 'Nahi' to re-speak"
            language={language}
            hiClassName="text-lg font-bold text-text leading-tight"
            enClassName="text-xs text-muted"
          />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label="Edit fields manually"
              className="flex min-h-tap min-w-tap items-center justify-center rounded-recorder text-muted hover:text-text"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-tap px-2 font-mono text-xs text-muted hover:text-text"
            >
              CANCEL
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          {voiceHint ? (
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-brand/40 bg-bg px-3 py-1.5 font-mono text-xs text-brand">
              <Mic className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{voiceHint}</span>
            </div>
          ) : (
            <span />
          )}
          <span className="shrink-0 rounded border border-border bg-bg px-2 py-1 font-mono text-[10px] uppercase text-muted">
            {(form.source || 'rules').toUpperCase()}
            {typeof form.confidence === 'number'
              ? ` · ${Math.round(form.confidence * 100)}%`
              : ''}
          </span>
        </div>

        <p className="mt-3 rounded-recorder border border-border bg-bg p-3 text-sm leading-snug text-text/90">
          “{displayNote}”
        </p>

        {!editing ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.map(({ key, label, value, Icon, accent, delay }) => (
              <div
                key={key}
                style={{ animationDelay: delay }}
                className="animate-chip-in flex items-center gap-2 rounded-recorder border border-border bg-bg px-3 py-2"
              >
                <Icon className="h-4 w-4 shrink-0" style={{ color: accent }} />
                <div className="leading-tight">
                  <span className="block font-mono text-[10px] text-muted">{label}</span>
                  <span className="font-mono text-xs font-semibold text-text">
                    {value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            <div>
              <label className="block font-mono text-[10px] text-muted">TYPE</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 min-h-tap w-full rounded-recorder border border-border bg-bg px-3 text-sm text-text"
              >
                {Object.values(EVENT_TYPES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.hi} / {t.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] text-muted">PLACE</label>
              <input
                type="text"
                value={form.place || ''}
                onChange={(e) => setForm({ ...form, place: e.target.value || null })}
                className="mt-1 min-h-tap w-full rounded-recorder border border-border bg-bg px-3 text-sm text-text"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[10px] text-muted">ORDER #</label>
                <input
                  type="text"
                  value={displayOrder || ''}
                  onChange={(e) =>
                    setForm({ ...form, orderId: e.target.value.trim() || null })
                  }
                  className="mt-1 min-h-tap w-full rounded-recorder border border-border bg-bg px-3 font-mono text-sm text-text"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted">AMOUNT (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={displayAmount ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      amount: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-1 min-h-tap w-full rounded-recorder border border-border bg-bg px-3 font-mono text-sm text-text"
                />
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => onConfirm(form)}
            className="flex min-h-tap w-full items-center justify-center gap-2 rounded-recorder bg-brand px-4 py-3 text-bg transition-opacity active:opacity-90"
          >
            <Check className="h-5 w-5" strokeWidth={2.5} />
            <BiText
              hi="Haan, sahi hai"
              hiDeva="हाँ, सही है"
              en="Yes, seal this proof"
              language={language}
              hiClassName="text-base font-bold text-bg leading-tight"
              enClassName="text-[11px] font-medium text-bg/80 leading-tight"
            />
          </button>

          <button
            type="button"
            onClick={onRejectForCorrection}
            className="flex min-h-tap w-full items-center justify-center gap-2 rounded-recorder border border-border bg-bg px-4 py-3 text-text hover:border-text/40"
          >
            <Mic className="h-4 w-4 text-brand" />
            <BiText
              hi="Nahi, badlo"
              hiDeva="नहीं, बदलो"
              en="No, speak correction"
              language={language}
              hiClassName="text-base font-semibold text-text leading-tight"
              enClassName="text-[11px] text-muted leading-tight"
            />
          </button>
        </div>
      </div>
    </div>
  );
}
