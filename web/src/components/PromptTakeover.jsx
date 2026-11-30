import { useEffect, useState } from 'react';
import {
  X,
  Clock,
  ShieldAlert,
  UserX,
  TriangleAlert,
  IndianRupee,
  Check,
} from 'lucide-react';
import { DEMO_CAPTURE_BY_TYPE, EVENT_TYPES } from '../data/sample';

const FALLBACK_BUTTONS = [
  { id: 'waiting', Icon: Clock },
  { id: 'penalty', Icon: ShieldAlert },
  { id: 'customer', Icon: UserX },
  { id: 'accident', Icon: TriangleAlert },
  { id: 'payment', Icon: IndianRupee },
];

const BAR_COUNT = 24;

export default function PromptTakeover({
  isOpen,
  onClose,
  onCapture,
  language = 'hinglish',
}) {
  const [bars, setBars] = useState(() =>
    Array.from({ length: BAR_COUNT }, (_, i) => 20 + ((i * 17) % 55))
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    let audioCtx;
    let analyser;
    let stream;
    let rafId;
    let fallbackInterval;
    let cancelled = false;

    const startSimulatedWave = () => {
      let tick = 0;
      fallbackInterval = setInterval(() => {
        tick += 1;
        setBars(
          Array.from({ length: BAR_COUNT }, (_, idx) => {
            const wave = Math.abs(Math.sin(tick * 0.35 + idx * 0.45));
            const pulse = ((tick + idx * 3) % 7) * 5;
            return Math.min(96, Math.max(14, Math.round(18 + wave * 58 + pulse)));
          })
        );
      }, 110);
    };

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((mediaStream) => {
          if (cancelled) {
            mediaStream.getTracks().forEach((t) => t.stop());
            return;
          }
          stream = mediaStream;
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AudioContextClass();
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          const source = audioCtx.createMediaStreamSource(mediaStream);
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const renderMicFrame = () => {
            if (cancelled) return;
            analyser.getByteFrequencyData(data);
            setBars(
              Array.from({ length: BAR_COUNT }, (_, idx) => {
                const value = data[idx % data.length] || 0;
                return Math.max(14, Math.min(96, Math.round((value / 255) * 90 + 14)));
              })
            );
            rafId = requestAnimationFrame(renderMicFrame);
          };
          renderMicFrame();
        })
        .catch(() => {
          if (!cancelled) startSimulatedWave();
        });
    } else {
      startSimulatedWave();
    }

    return () => {
      cancelled = true;
      if (fallbackInterval) clearInterval(fallbackInterval);
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVoiceDone = () => {
    onCapture(DEMO_CAPTURE_BY_TYPE.waiting);
  };

  const handleFallbackTap = (typeId) => {
    onCapture(DEMO_CAPTURE_BY_TYPE[typeId] || DEMO_CAPTURE_BY_TYPE.waiting);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice prompt takeover"
      className="no-print absolute inset-0 z-40 flex flex-col justify-between bg-brand px-5 pb-6 pt-5 text-bg"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-bg" />
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-bg">
            LISTENING · BLACK BOX
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice prompt"
          className="flex min-h-tap min-w-tap items-center justify-center rounded-recorder border border-bg/30 bg-bg/10 text-bg hover:bg-bg/20"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <div className="my-auto py-3">
        <h2 className="text-3xl font-bold leading-tight text-bg">
          {language === 'deva'
            ? 'आप 22 मिनट से रुके हो, क्या हुआ?'
            : 'Aap 22 minute se ruke ho, kya hua?'}
        </h2>
        <p className="mt-1.5 text-sm font-semibold text-bg/80">
          You&apos;ve been stopped for 22 mins, what happened?
        </p>

        <div className="mt-6 rounded-recorder border border-bg/25 bg-bg/10 p-4">
          <div
            aria-label="Live voice waveform"
            className="flex h-20 items-center justify-between gap-1"
          >
            {bars.map((height, idx) => (
              <span
                key={idx}
                className="w-1.5 rounded-full bg-bg transition-[height] duration-100"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleVoiceDone}
            className="mt-4 flex min-h-tap w-full items-center justify-center gap-2 rounded-recorder bg-bg px-4 py-3 text-base font-bold text-text transition-opacity active:opacity-90"
          >
            <Check className="h-5 w-5 text-brand" />
            <span>
              {language === 'deva' ? 'बोलना हो गया · Confirm' : 'Bolna ho gaya · Confirm'}
            </span>
          </button>
        </div>
      </div>

      <div>
        <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-bg/80">
          OR TAP EVENT DIRECTLY
        </p>
        <div className="grid grid-cols-2 gap-2">
          {FALLBACK_BUTTONS.map(({ id, Icon }, idx) => {
            const meta = EVENT_TYPES[id];
            const isFullWidth = idx === FALLBACK_BUTTONS.length - 1;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleFallbackTap(id)}
                className={`flex min-h-tap items-center gap-2.5 rounded-recorder bg-bg px-3.5 py-2.5 text-left text-text transition-colors hover:bg-surface ${
                  isFullWidth ? 'col-span-2' : ''
                }`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface"
                  style={{ borderLeft: `3px solid ${meta.color}` }}
                >
                  <Icon className="h-4 w-4" style={{ color: meta.color }} />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold text-text">
                    {language === 'deva' ? meta.hiDeva : meta.hi}
                  </span>
                  <span className="text-[11px] text-muted">{meta.en}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
