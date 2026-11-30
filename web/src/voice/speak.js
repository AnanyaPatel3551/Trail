function pickVoice(voices, preferredLang = 'hi-IN') {
  if (!voices || voices.length === 0) return null;
  const target = preferredLang.toLowerCase();
  const base = target.split('-')[0];

  return (
    voices.find((v) => v.lang?.toLowerCase() === target) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(base)) ||
    voices[0]
  );
}

function getVoicesWithWait(synth) {
  const immediate = synth.getVoices();
  if (immediate.length > 0) {
    return Promise.resolve(immediate);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.('voiceschanged', finish);
      resolve(synth.getVoices());
    };

    synth.addEventListener?.('voiceschanged', finish);
    setTimeout(finish, 250);
  });
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Call synchronously inside a user click/tap (e.g. Start shift)
 * so browsers allow subsequent speechSynthesis calls.
 */
export function unlockSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(' ');
    utterance.lang = 'hi-IN';
    utterance.volume = 0;
    utterance.rate = 2;
    synth.speak(utterance);
  } catch {
    // Ignore unlock failures on restricted browsers
  }
}

export async function speak(
  text,
  { lang = 'hi-IN', vibrate = false, rate = 0.96, pitch = 1 } = {}
) {
  if (vibrate && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([140, 60, 140]);
    } catch {
      // Ignore vibration errors
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const voices = await getVoicesWithWait(synth);
  const voice = pickVoice(voices, lang);

  await new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(safetyTimer);
      resolve();
    };

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice?.lang || lang;
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.onend = finish;
    utterance.onerror = finish;

    // Fallback guard in case a browser never fires onend
    const estimatedMs = Math.min(10000, Math.max(2000, text.length * 120));
    const safetyTimer = setTimeout(finish, estimatedMs);

    try {
      synth.speak(utterance);
    } catch {
      finish();
    }
  });
}
