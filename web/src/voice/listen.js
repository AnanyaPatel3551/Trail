export function playBeep({ frequency = 880, durationMs = 120, volume = 0.14 } = {}) {
  if (typeof window === 'undefined') return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const durationSec = durationMs / 1000;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);

    setTimeout(() => {
      if (ctx.state !== 'closed') {
        ctx.close().catch(() => {});
      }
    }, durationMs + 120);
  } catch {
    // Ignore audio context errors when blocked
  }
}

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function listen({
  lang = 'hi-IN',
  timeoutMs = 8000,
  onInterim,
  signal,
  beep = true,
} = {}) {
  if (typeof window === 'undefined') {
    return Promise.resolve({ unsupported: true });
  }

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    return Promise.resolve({ unsupported: true });
  }

  if (beep) {
    playBeep();
  }

  return new Promise((resolve) => {
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let settled = false;
    let finalTranscript = '';
    let latestInterim = '';
    let confidence = 0;
    let timedOut = false;
    let aborted = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (signal && abortHandler) {
        signal.removeEventListener('abort', abortHandler);
      }
      resolve(result);
    };

    const stopSafely = () => {
      try {
        recognition.stop();
      } catch {
        const text = (finalTranscript || latestInterim).trim();
        finish({ transcript: text, confidence, timedOut });
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      stopSafely();
    }, timeoutMs);

    const abortHandler = () => {
      aborted = true;
      try {
        recognition.abort();
      } catch {
        finish({ cancelled: true, transcript: '', confidence: 0 });
      }
    };

    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        resolve({ cancelled: true, transcript: '', confidence: 0 });
        return;
      }
      signal.addEventListener('abort', abortHandler, { once: true });
    }

    recognition.onresult = (event) => {
      let interim = '';
      let finals = '';

      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        const text = res[0]?.transcript || '';
        if (res.isFinal) {
          finals += `${text} `;
          if (typeof res[0]?.confidence === 'number') {
            confidence = res[0].confidence;
          }
        } else {
          interim += `${text} `;
        }
      }

      if (finals.trim()) {
        finalTranscript = finals.trim();
      }
      latestInterim = interim.trim();

      const combined = [finalTranscript, latestInterim].filter(Boolean).join(' ').trim();
      if (onInterim && combined) {
        onInterim(combined);
      }
    };

    recognition.onerror = (event) => {
      if (aborted) {
        finish({ cancelled: true, transcript: '', confidence: 0 });
        return;
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        finish({ unsupported: true, permissionDenied: true, reason: event.error });
        return;
      }
      const text = (finalTranscript || latestInterim).trim();
      finish({
        transcript: text,
        confidence,
        error: event.error,
        timedOut,
      });
    };

    recognition.onend = () => {
      if (aborted) {
        finish({ cancelled: true, transcript: '', confidence: 0 });
        return;
      }
      const text = (finalTranscript || latestInterim).trim();
      finish({
        transcript: text,
        confidence,
        timedOut,
      });
    };

    try {
      recognition.start();
    } catch {
      finish({ unsupported: true });
    }
  });
}
