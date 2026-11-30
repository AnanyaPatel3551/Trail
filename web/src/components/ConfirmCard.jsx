import { useEffect, useState } from 'react';
import { Check, Pencil, MapPin, Hash, Clock, Tag } from 'lucide-react';
import { EVENT_TYPES } from '../data/sample';
import BiText from './BiText';

export default function ConfirmCard({
  draft,
  onConfirm,
  onCancel,
  language = 'hinglish',
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(draft);

  useEffect(() => {
    setForm(draft);
    setEditing(false);
  }, [draft]);

  if (!draft || !form) return null;

  const meta = EVENT_TYPES[form.type] || EVENT_TYPES.waiting;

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
      value: form.place,
      Icon: MapPin,
      accent: '#F2EFE9',
      delay: '180ms',
    },
    {
      key: 'order',
      label: 'ORDER',
      value: `#${form.order}`,
      Icon: Hash,
      accent: '#F2EFE9',
      delay: '300ms',
    },
    {
      key: 'duration',
      label: 'DURATION',
      value: `${form.durationMin}m`,
      Icon: Clock,
      accent: '#F5B700',
      delay: '420ms',
    },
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
            en="Confirm extracted proof"
            language={language}
            hiClassName="text-lg font-bold text-text leading-tight"
            enClassName="text-xs text-muted"
          />
          <button
            type="button"
            onClick={onCancel}
            className="min-h-tap px-2 font-mono text-xs text-muted hover:text-text"
          >
            CANCEL
          </button>
        </div>

        <p className="mt-3 rounded-recorder border border-border bg-bg p-3 text-sm leading-snug text-text/90">
          “{form.transcript}”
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
                value={form.place}
                onChange={(e) => setForm({ ...form, place: e.target.value })}
                className="mt-1 min-h-tap w-full rounded-recorder border border-border bg-bg px-3 text-sm text-text"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[10px] text-muted">ORDER #</label>
                <input
                  type="text"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: e.target.value })}
                  className="mt-1 min-h-tap w-full rounded-recorder border border-border bg-bg px-3 font-mono text-sm text-text"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted">MINUTES</label>
                <input
                  type="number"
                  min="0"
                  value={form.durationMin}
                  onChange={(e) =>
                    setForm({ ...form, durationMin: Number(e.target.value) || 0 })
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
            onClick={() => setEditing((v) => !v)}
            className="flex min-h-tap w-full items-center justify-center gap-2 rounded-recorder border border-border bg-bg px-4 py-3 text-text hover:border-text/40"
          >
            <Pencil className="h-4 w-4 text-muted" />
            <BiText
              hi={editing ? 'Preview dekhein' : 'Nahi, badlo'}
              hiDeva={editing ? 'प्रीव्यू देखें' : 'नहीं, बदलो'}
              en={editing ? 'Back to chips' : 'No, edit details'}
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
