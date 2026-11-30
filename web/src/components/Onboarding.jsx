import { useState } from 'react';
import { Radio, Mic, ShieldCheck, ChevronRight } from 'lucide-react';
import BiText from './BiText';

const SLIDES = [
  {
    code: '01 / DETECT',
    Icon: Radio,
    accent: '#FF5F1F',
    hi: 'Jab aap rukte ho, Trail sunta hai',
    hiDeva: 'जब आप रुकते हैं, Trail सुनता है',
    en: 'Trail listens when you stop on the road',
    bodyHi: 'Restaurant gate ya signal pe lamba wait hote hi black box alert karta hai.',
    bodyDeva: 'रेस्टोरेंट या सिग्नल पर रुकते ही ब्लैक बॉक्स रिकॉर्ड के लिए तैयार रहता है।',
    bodyEn: 'Detects stationary waits at restaurants, gates, or traffic stops.',
  },
  {
    code: '02 / SPEAK',
    Icon: Mic,
    accent: '#F5B700',
    hi: 'Bas bol do, typing ki zaroorat nahi',
    hiDeva: 'बस बोल दो, टाइप करने की ज़रूरत नहीं',
    en: 'You speak once — no forms while riding',
    bodyHi: 'Apni bhasha mein batao kya hua — order number, jagah aur time khud save hoga.',
    bodyDeva: 'अपनी भाषा में बोलें — ऑर्डर नंबर, जगह और समय अपने आप दर्ज हो जाएगा।',
    bodyEn: 'Speak naturally in Hindi; place, order ID, and duration are captured.',
  },
  {
    code: '03 / PROOF',
    Icon: ShieldCheck,
    accent: '#3DDC97',
    hi: 'Har ghatna ka pakka saboot',
    hiDeva: 'हर घटना का पक्का सबूत',
    en: 'It keeps sealed, tamper-evident proof',
    bodyHi: 'Har clip pe timestamp aur seal code lagta hai — complaint letter ek tap mein tayyar.',
    bodyDeva: 'हर क्लिप पर टाइमस्टैम्प और सील कोड लगता है — शिकायत पत्र एक टैप में तैयार।',
    bodyEn: 'Every clip is timestamped with a seal code for dispute letters.',
  },
];

export default function Onboarding({ onComplete, language = 'hinglish' }) {
  const [step, setStep] = useState(0);
  const current = SLIDES[step];
  const Icon = current.Icon;
  const isLast = step === SLIDES.length - 1;

  return (
    <div className="flex flex-1 flex-col justify-between px-5 pb-7 pt-8">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-brand" />
            <span className="font-mono text-xs font-semibold tracking-widest text-muted">
              TRAIL · BLACK BOX
            </span>
          </div>
          {!isLast ? (
            <button
              type="button"
              onClick={onComplete}
              className="min-h-tap px-2 font-mono text-xs uppercase tracking-wider text-muted hover:text-text"
            >
              Skip
            </button>
          ) : (
            <span className="font-mono text-xs text-brand">READY</span>
          )}
        </div>

        <div className="mt-6 flex gap-2">
          {SLIDES.map((s, idx) => (
            <button
              key={s.code}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setStep(idx)}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx === step ? 'bg-brand' : idx < step ? 'bg-text/50' : 'bg-border'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="my-auto py-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-recorder border border-border bg-surface">
          <Icon className="h-8 w-8" style={{ color: current.accent }} strokeWidth={2} />
        </div>

        <p className="mt-6 font-mono text-xs tracking-widest text-muted">{current.code}</p>

        <h1 className="mt-2 text-3xl font-bold leading-tight text-text">
          {language === 'deva' ? current.hiDeva : current.hi}
        </h1>
        <p className="mt-1.5 text-sm font-medium text-muted">{current.en}</p>

        <div className="mt-6 rounded-recorder border border-border bg-surface p-4">
          <p className="text-[17px] leading-snug text-text">
            {language === 'deva' ? current.bodyDeva : current.bodyHi}
          </p>
          <p className="mt-1.5 text-xs leading-snug text-muted">{current.bodyEn}</p>
        </div>
      </div>

      <div className="space-y-3">
        {!isLast ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="flex min-h-tap w-full items-center justify-between rounded-recorder border border-border bg-surface px-5 py-3 text-left transition-colors hover:border-text/40"
          >
            <BiText
              hi="Aage badhein"
              hiDeva="आगे बढ़ें"
              en="Next"
              language={language}
              hiClassName="text-base font-semibold text-text"
            />
            <ChevronRight className="h-5 w-5 text-brand" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={onComplete}
          className="flex min-h-tap w-full items-center justify-between rounded-recorder bg-brand px-5 py-3.5 text-left text-bg transition-opacity active:opacity-90"
        >
          <BiText
            hi="Shift shuru karein"
            hiDeva="शिफ़्ट शुरू करें"
            en="Start shift"
            language={language}
            hiClassName="text-lg font-bold text-bg"
            enClassName="text-xs font-medium text-bg/80 leading-tight"
          />
          <ChevronRight className="h-6 w-6 text-bg" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
