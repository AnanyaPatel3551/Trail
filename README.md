# Trail

A voice-first "black box" flight recorder for food delivery riders in India — speak once when you stop, keep tamper-evident proof.

![Trail app screenshot](docs/screenshot.png)

## Run It

```bash
docker compose up --build
```

Then open **http://localhost:8080** in Chrome (zero environment variables required).

For local development with hot reload (`vite` on `5173` proxying `/api` to Express on `8080`):

```bash
npm install
npm --prefix web install
npm --prefix server install
npm run dev
```

## 6-Step Demo Walkthrough

1. **Start shift (`Onboarding`)**: Step through the 3 intro slides and tap **Shift shuru karein / Start shift** (unlocks browser speech synthesis).
2. **Trigger voice capture (`Shift`)**: Tap the orange `96px` mic button (or **22m alert** in Demo Mode). Trail speaks *"Aap 22 minute se ruke ho, kya hua?"* and listens in `hi-IN` with a live mic waveform (or use the 5 fallback icon buttons / text input).
3. **Confirm extracted proof (`ConfirmCard`)**: Review the animated chips (`type`, `place`, `order`, `amount`) and say **"Haan"** (or tap **Haan, sahi hai**) to seal the entry, or **"Nahi"** to re-speak.
4. **Inspect & verify the chain (`Tape`)**: View the chronological strip with `#XXXX` SHA-256 seal codes and server stamp status (`STAMPED` / `STAMP PENDING`). Tap **Verify** to scan the chain end to end.
5. **Run the tamper test (`Settings` → `Tape`)**: In **Settings**, ensure **Demo Mode** is on, tap **Tamper test** to silently alter an older entry's duration in IndexedDB, then return to **Tape** and tap **Verify** to see **`Chain broken at 2:15 PM`** highlighted in red.
6. **Generate complaint & PDF (`Hisaab` → `Complaint`)**: Say **"Aaj ka hisaab"** (or open **Hisaab**) to hear the `₹102/hr` wait-loss summary, then tap **Complaint banao**, pick a platform (**Swiggy**, **Zomato**, **Zepto**, **Blinkit**, **Karnataka gig worker portal**, **Union**), and click **Download PDF**.

## Architecture

```text
Trail_Wispr_Hackathon/
├── web/                        # React 18 + Vite + Tailwind CSS 3 PWA
│   ├── src/
│   │   ├── voice/
│   │   │   ├── speak.js        # window.speechSynthesis (hi-IN preferred) + vibrate
│   │   │   ├── listen.js       # SpeechRecognition (hi-IN, 8s timeout) + Web Audio beep
│   │   │   ├── conversation.js # Reducer state machine + voice commands + extract()
│   │   │   └── rules.js        # Offline rule-based Hindi/Hinglish/English parser
│   │   ├── store/
│   │   │   ├── chain.js        # Web Crypto SHA-256 canonical chaining & verifyChain()
│   │   │   ├── db.js           # Append-only IndexedDB store via idb
│   │   │   └── stamp.js        # /api/stamp client with offline "pending" sync
│   │   ├── components/         # One component per file (390x844 phone frame)
│   │   └── data/sample.js      # Bengaluru rider sample shift & stats formulas
│   └── vite.config.js          # vite-plugin-pwa (manifest.json + Workbox app shell)
├── server/                     # Node 20 + Express API & static web/dist host
│   ├── index.js                # /api/health, /api/extract, /api/stamp, /api/complaint
│   └── brain/
│       ├── rules.js            # Rule-based extractor (shared logic with web offline copy)
│       ├── llm.js              # Claude Haiku extractor (6s timeout, rules fallback)
│       └── complaint.js        # Grievance letter generator (Claude + fixed template)
├── Dockerfile                  # Multi-stage build (web/dist + node:20-alpine server)
└── docker-compose.yml          # Single "app" service on port 8080
```

## Optional Keys

Trail runs completely offline and without any API keys. Copy `.env.example` to `.env` only if you want optional cloud enhancements (status shown in **Settings**):

| Variable | Effect when set | Fallback when unset |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Uses `claude-haiku-5-5` for `/api/extract` and tailored English complaint letters in `/api/complaint` | Uses rule-based Hindi/Hinglish/English parser and fixed complaint template |
| `SARVAM_API_KEY` | Reported in `/api/health` for Sarvam Indian-language speech support | Uses browser `hi-IN` Web Speech API (`SpeechRecognition` / `speechSynthesis`) |

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS 3, React Router 6, `lucide-react`, `vite-plugin-pwa`, `idb`, `jspdf`
- **Voice & Crypto**: Browser Web Speech API (`SpeechRecognition`, `speechSynthesis`), Web Audio API (`AnalyserNode` + oscillator beep), Web Crypto API (`crypto.subtle` SHA-256)
- **Backend**: Node 20, Express 4, Node `crypto` (`HMAC-SHA256` server stamping), Anthropic Messages API (`claude-haiku-5-5`, optional)
- **Testing & Packaging**: Vitest, multi-stage Docker (`node:20-alpine`), Docker Compose
