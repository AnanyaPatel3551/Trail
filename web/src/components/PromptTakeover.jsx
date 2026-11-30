import { useEffect, useState } from 'react';
import {
  X,
  Clock,
  ShieldAlert,
  UserX,
  TriangleAlert,
  IndianRupee,
  Send,
  Mic,
  MicOff,
  Volume2,
  SkipForward,
  Lock,
} from 'lucide-react';
import { EVENT_TYPES, formatTime12h } from '../data/sample';
import { CONVERSATION_STATES } from '../voice/conversation';

const FALLBACK_BUTTONS = [
  { id: 'waiting', Icon: Clock },
  { id: 'penalty', Icon: ShieldAlert },
  { id: 'customer', Icon: UserX },
  { id: 'accident', Icon: TriangleAlert },
  { id: 'payment', Icon: IndianRupee },
];

const BAR_COUNT = 24;

function computeIdleBars(tick) {
  return Array.from({ length: BAR_COUNT }, (_, idx) => {
    const wave = Math.abs(Math.sin(tick * 0.25 + idx * 0.45));
    return Math.round(14 + wave * 18);
  });
}

export default function PromptTakeover({
  conversation,
  recallItem,
  recallProgress,
  demoMode,
  language = 'hinglish',
  onClose,
  onSkipForLater,
  onSkipRecallItem,
  onFallbackSelect,
  onSubmitText,
  onFinishListeningEarly,
  onSimulateUnclear,
}) {
  const {
    phase,
    promptText,
    promptTextDeva,
    interimTranscript,
    unsupportedSpeech,
    micDenied,
    correctionMode,
  } = conversation;

  const isVisible =
    phase === CONVERSATION_STATES.ASKING ||
    phase === CONVERSATION_STATES.LISTENING ||
    phase === CONVERSATION_STATES.RETRY ||
    phase === CONVERSATION_STATES.UNDERSTANDING;

  const [bars, setBars] = useState(() => computeIdleBars(0));
  const [micActive, setMicActive] = useState(false);
  const [localMicDenied, setLocalMicDenied] = useState(false);
  const [typedText, setTypedText] = useState('');

  useEffect(() => {
    if (!isVisible) {
      setTypedText('');
      setMicActive(false);
      setLocalMicDenied(false);
      return undefined;
    }

    let audioCtx;
    let analyser;
    let stream;
    let rafId;
    let idleInterval;
    let cancelled = false;

    const startIdleWave = () => {
      let tick = 0;
      idleInterval = setInterval(() => {
        tick += 1;
        setBars(computeIdleBars(tick));
      }, 140);
    };

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((mediaStream) => {
          if (cancelled) {
            mediaStream.getTracks().forEach((t) => t.stop());
            return;
          }
          setLocalMicDenied(false);
          stream = mediaStream;
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AudioContextClass();
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          analyser.smoothingTimeConstant = 0.72;
          const source = audioCtx.createMediaStreamSource(mediaStream);
          source.connect(analyser);

          const freqData = new Uint8Array(analyser.frequencyBinCount);
          const timeData = new Uint8Array(analyser.fftSize);
          setMicActive(true);

          const renderMicFrame = () => {
            if (cancelled) return;
            analyser.getByteFrequencyData(freqData);
            analyser.getByteTimeDomainData(timeData);

            let sumSq = 0;
            for (let i = 0; i < timeData.length; i += 1) {
              const norm = (timeData[i] - 128) / 128;
              sumSq += norm * norm;
            }
            const rms = Math.sqrt(sumSq / timeData.length);
            const volumeBoost = Math.min(1, rms * 3.8);

            setBars(
              Array.from({ length: BAR_COUNT }, (_, idx) => {
                const bin = freqData[idx % freqData.length] || 0;
                const combined = (bin / 255) * 0.55 + volumeBoost * 0.75;
                return Math.max(12, Math.min(98, Math.round(12 + combined * 86)));
              })
            );
            rafId = requestAnimationFrame(renderMicFrame);
          };
          renderMicFrame();
        })
        .catch((err) => {
          if (
            !cancelled &&
            (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError')
          ) {
            setLocalMicDenied(true);
          }
          if (!cancelled) startIdleWave();
        });
    } else {
      startIdleWave();
    }

    return () => {
      cancelled = true;
      setMicActive(false);
      if (idleInterval) clearInterval(idleInterval);
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
    };
  }, [isVisible]);

  if (!isVisible) return null;

  const isPermissionBlocked = micDenied || localMicDenied;

  const statusLabel = isPermissionBlocked
    ? 'MIC PERMISSION DENIED'
    : recallItem
      ? `END-OF-SHIFT RECALL · ${recallProgress.index + 1}/${recallProgress.total}`
      : {
          [CONVERSATION_STATES.ASKING]: 'ASKING · SPEAKING PROMPT',
          [CONVERSATION_STATES.LISTENING]: correctionMode
            ? 'LISTENING · CORRECTION'
            : 'LISTENING · HI-IN (8S)',
          [CONVERSATION_STATES.RETRY]: 'RETRY 1/1 · SPEAKING',
          [CONVERSATION_STATES.UNDERSTANDING]: 'UNDERSTANDING · PARSING',
        }[phase];

  const headline = isPermissionBlocked
    ? language === 'deva'
      ? 'माइक की अनुमति बंद है'
      : 'Mic ki anumati band hai'
    : recallItem
      ? language === 'deva'
        ? `${formatTime12h(recallItem.time)} पर ${recallItem.place} पर क्या हुआ था?`
        : `${formatTime12h(recallItem.time)} pe ${recallItem.place} par kya hua tha?`
      : language === 'deva'
        ? promptTextDeva
        : promptText;

  const subline = isPermissionBlocked
    ? 'Microphone permission is blocked — allow it or tap an event button below'
    : recallItem
      ? recallItem.transcript
        ? `Heard earlier: "${recallItem.transcript}"`
        : 'Skipped stop — clarify before closing shift'
      : phase === CONVERSATION_STATES.RETRY
        ? "Didn't catch that clearly, please speak once more"
        : correctionMode
          ? 'Tell me the right details'
          : "You've been stopped for 22 mins, what happened?";

  const handleTextSubmit = (e) => {
    e.preventDefault();
    const cleaned = typedText.trim();
    if (!cleaned) return;
    setTypedText('');
    onSubmitText(cleaned);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice prompt takeover"
      className="no-print absolute inset-0 z-40 flex flex-col justify-between bg-brand px-5 pb-5 pt-4 text-bg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-bg" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-bg">
            {statusLabel}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {recallItem ? (
            <button
              type="button"
              onClick={onSkipRecallItem}
              className="flex min-h-tap items-center gap-1 rounded-recorder border border-bg/30 bg-bg/10 px-3 font-mono text-xs font-bold text-bg hover:bg-bg/20"
            >
              <span>Skip</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSkipForLater}
              className="flex min-h-tap items-center gap-1 rounded-recorder border border-bg/30 bg-bg/10 px-3 font-mono text-[11px] font-bold text-bg hover:bg-bg/20"
            >
              <span>Later</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice prompt"
            className="flex min-h-tap min-w-tap items-center justify-center rounded-recorder border border-bg/30 bg-bg/10 text-bg hover:bg-bg/20"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="my-auto py-2">
        <h2 className="text-[26px] font-bold leading-tight text-bg">{headline}</h2>
        <p className="mt-1 text-xs font-semibold text-bg/85">{subline}</p>

        {isPermissionBlocked ? (
          <div className="mt-4 rounded-recorder border border-border bg-bg p-4 text-text">
            <div className="flex items-center gap-2 text-brand">
              <MicOff className="h-4 w-4 shrink-0" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                HOW TO ALLOW MICROPHONE
              </span>
            </div>

            <ol className="mt-2.5 space-y-2 text-xs leading-snug text-text">
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-event-waiting" />
                <span>
                  {language === 'deva'
                    ? 'ब्राउज़र एड्रेस बार में Lock / Site settings आइकन दबाएँ।'
                    : 'Address bar mein Lock / Site settings icon par tap karein.'}{' '}
                  <span className="text-muted">
                    (Tap the lock/site icon next to the URL)
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Mic className="mt-0.5 h-3.5 w-3.5 shrink-0 text-event-payment" />
                <span>
                  {language === 'deva'
                    ? 'Microphone को Allow करें और पेज रीलोड करें।'
                    : "Microphone ko 'Allow' karein aur reload karein."}{' '}
                  <span className="text-muted">(Set Microphone → Allow)</span>
                </span>
              </li>
            </ol>

            <form onSubmit={handleTextSubmit} className="mt-3 flex gap-2">
              <input
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Type what happened instead..."
                className="min-h-tap flex-1 rounded-recorder border border-border bg-surface px-3 text-sm text-text placeholder:text-muted"
              />
              <button
                type="submit"
                aria-label="Submit typed explanation"
                className="flex min-h-tap min-w-tap items-center justify-center rounded-recorder bg-brand px-3.5 text-bg"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-4 rounded-recorder border border-bg/25 bg-bg/10 p-3.5">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-bg/80">
              <span className="flex items-center gap-1.5">
                {phase === CONVERSATION_STATES.ASKING || phase === CONVERSATION_STATES.RETRY ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                {micActive ? 'MIC LIVE · ANALYSER' : 'WAVEFORM STANDBY'}
              </span>
              <span className="uppercase">{phase}</span>
            </div>

            <div
              aria-label="Live voice waveform"
              className="flex h-16 items-center justify-between gap-1"
            >
              {bars.map((height, idx) => (
                <span
                  key={idx}
                  className="w-1.5 rounded-full bg-bg transition-[height] duration-75"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>

            <div className="mt-3 min-h-[44px] rounded-lg bg-bg px-3 py-2 text-sm text-text">
              {interimTranscript ? (
                <p className="leading-snug">“{interimTranscript}”</p>
              ) : (
                <p className="font-mono text-xs text-muted">
                  {phase === CONVERSATION_STATES.UNDERSTANDING
                    ? 'Extracting place, order & wait time...'
                    : unsupportedSpeech
                      ? 'SpeechRecognition unavailable — type below'
                      : phase === CONVERSATION_STATES.LISTENING
                        ? 'Listening in hi-IN... speak now'
                        : 'Preparing microphone...'}
                </p>
              )}
            </div>

            {unsupportedSpeech ? (
              <form onSubmit={handleTextSubmit} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={typedText}
                  onChange={(e) => setTypedText(e.target.value)}
                  placeholder="Type what happened or 'aaj ka hisaab'..."
                  className="min-h-tap flex-1 rounded-recorder border border-bg/30 bg-bg px-3 text-sm text-text placeholder:text-muted"
                />
                <button
                  type="submit"
                  aria-label="Submit typed explanation"
                  className="flex min-h-tap min-w-tap items-center justify-center rounded-recorder bg-bg px-3.5 text-brand"
                >
                  <Send className="h-5 w-5" />
                </button>
              </form>
            ) : phase === CONVERSATION_STATES.LISTENING ? (
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={onFinishListeningEarly}
                  className="min-h-tap flex-1 rounded-recorder bg-bg px-3 py-2 text-sm font-bold text-text"
                >
                  {interimTranscript ? 'Bolna ho gaya · Done' : 'Stop listening'}
                </button>
                {demoMode ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSubmitText(
                        'Meghana Foods Koramangala mein order 4417 ke liye 22 minute se khada hoon.'
                      )
                    }
                    className="min-h-tap rounded-recorder border border-bg/40 bg-bg/15 px-3 py-2 font-mono text-xs font-bold text-bg"
                  >
                    Demo voice
                  </button>
                ) : null}
              </div>
            ) : null}

            {demoMode && phase === CONVERSATION_STATES.LISTENING ? (
              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onSimulateUnclear}
                  className="font-mono text-[11px] font-semibold text-bg/85 underline"
                >
                  Simulate unclear
                </button>
                {!recallItem ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSubmitText('aaj ka hisaab')}
                      className="font-mono text-[11px] font-semibold text-bg/85 underline"
                    >
                      Cmd: Hisaab
                    </button>
                    <button
                      type="button"
                      onClick={() => onSubmitText('complaint banao')}
                      className="font-mono text-[11px] font-semibold text-bg/85 underline"
                    >
                      Cmd: Complaint
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div>
        <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-bg/80">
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
                onClick={() => onFallbackSelect(id)}
                className={`flex min-h-tap items-center gap-2.5 rounded-recorder bg-bg px-3 py-2 text-left text-text transition-colors hover:bg-surface ${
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
