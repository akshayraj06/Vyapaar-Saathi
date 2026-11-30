<div align="center">

# 🛒 Vyapaar Saathi
### Voice-First Business OS for Indian Kirana Shopkeepers

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css" />
  <img src="https://img.shields.io/badge/esbuild-Bundler-FFCF00?style=for-the-badge&logo=esbuild" />
  <img src="https://img.shields.io/badge/PWA-Offline_First-0f3d2e?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Languages-EN%20|%20HI%20|%20TE-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Deployed-Vercel-000000?style=for-the-badge&logo=vercel" />
</p>

### 🎙️ Speak Your Khata in English, Hindi, Telugu, Hinglish & Tenglish

**Live Website:** https://vyapaar-saathi-six.vercel.app/

</div>

---

# 📖 About Vyapaar Saathi

**Vyapaar Saathi** (Scaler X Wispr Flow, Round 2 prototype) is a mobile-first, voice-first Progressive Web App (max-width `448px`, centred on larger screens) built for Indian *kirana* shopkeepers.

Instead of navigating complex forms during busy counter hours, shopkeepers can press-to-talk (or tap demo commands) in natural **English, Hindi, Telugu, Hinglish, or Tenglish** to record multi-part cash/UPI payments, *udhaar* (credit) entries, and stock updates — complete with safety checks, 5-second undo, offline queueing, and approval-gated WhatsApp payment reminders.

---

# ✨ Key Features

## 🎙️ Voice & Multilingual NLU Engine

- 🎤 **Push-to-Talk & Tap-to-Toggle Mic** — Listens only while recording (`en-IN`, `hi-IN`, `te-IN`) via Web Speech API
- 🌐 **5 Language Styles** — Understands English, Hindi (Devanagari & Hinglish), and Telugu (Telugu script & Tenglish)
- ⚡ **Multi-Intent Parsing** — Handles compound sentences like *"Ramesh ne 200 cash diye, 300 UPI kiya, aur 2 kilo cheeni udhaar likh lo"* in a single command
- 🗣️ **Spoken Replies** — Confirms totals and prompts in the selected language via `speechSynthesis`
- 🤖 **Optional AI Parser Fallback** — Supports an external LLM proxy (`ai-proxy-example.js`) with zero API keys in the frontend; seamlessly falls back to the deterministic rules engine
- 👆 **11 One-Tap Demo Chips** — Test every flow instantly even without a microphone

---

## 🛡️ Ledger Safety & Disambiguation

- 👥 **Duplicate Name Resolution** — Automatically asks *"Which Ramesh? Ramesh (Dairy) or Ramesh (Electrician)?"* or resolves via context words (`dairy`, `electrician`)
- 🚫 **Never Silently Saves Low Confidence** — Unclear items, missing customers, low speech confidence, unit mismatches, and low stock all pause and ask
- 🎯 **Partial Clarification** — Re-asks only the unclear part and merges it with what was already understood
- ↩️ **5-Second Undo & Voice Cancel** — Confirmation card with net balance & stock delta, plus voice `"Cancel"` / `"Galti"` reversal

---

## 📦 Inventory, Queries & Recovery

- ⚖️ **Local Indian Units** — `bori`, `peti`, `paav`, `aadha kilo`, `kilo`, `packet`, and `litre` (configurable per product in Inventory)
- 🔍 **Voice Queries** — Ask *"Who owes me more than 1,000 rupees?"*, *"How much sugar is left?"*, *"Show today's sales"*, customer balances, or low stock
- 💬 **WhatsApp Reminders + UPI Link/QR** — Multilingual (EN/HI/TE) reminder sheet with simulated UPI QR and strict shopkeeper approval before opening WhatsApp
- 🔇 **Discreet Counter Mode** — Visual confirmation card + soft Web Audio chime with no spoken amounts
- 📡 **Offline-First Sync Queue** — Persists in `localStorage`, tracks `Pending Sync (X)`, and blocks duplicate cloud records using idempotent entry IDs

---

# 🖥 Technology Stack

| Frontend | Engine & NLU | Build & Styling | Deployment |
|----------|--------------|-----------------|------------|
| React 18 | Pure JS Deterministic Rules Engine (`src/engine.js`) | Tailwind CSS 3.4 | Vercel (`vercel.json`) |
| Web Speech API (`SpeechRecognition` / `speechSynthesis`) | Optional LLM JSON Adapter (`fromAI`) | esbuild | GitHub |
| PWA (`sw.js` + `manifest.webmanifest`) | `localStorage` Persistence | Node.js | Cloudflare Worker (Optional AI Proxy) |

---

# 📂 Project Structure

```
vyapaar-saathi/
│
├── public/
│   ├── icon.svg
│   ├── manifest.webmanifest
│   └── sw.js
│
├── src/
│   ├── app.jsx                 # React UI, voice dock, tabs, reminder sheet
│   ├── engine.js               # Multilingual parser, ledger logic & replies
│   └── styles.css              # Tailwind CSS entry
│
├── test/
│   ├── engine.test.js          # 98 unit & integration checks
│   └── nlu_benchmark.js        # 104 NLU benchmark cases (16 categories)
│
├── dist/                       # Built PWA & single-file output
├── ai-proxy-example.js         # Optional Cloudflare Worker AI proxy
├── build.js                    # Tailwind + esbuild build script
├── tailwind.config.js
├── vercel.json
└── package.json
```

---

# 🚀 Installation & Running Locally

## Clone Repository

```bash
git clone https://github.com/akshayraj06/Vyapaar-Saathi.git
cd Vyapaar-Saathi
```

## Install & Build

```bash
npm install
npm run build
```

## Run Local Server (Recommended for Mic & PWA)

```bash
npm start
```

Open **http://localhost:3000** in Chrome or Edge. *(You can also double-click `dist/index.html` for quick offline preview without mic/PWA.)*

---

# 🧪 Testing & Benchmarks

Run the unit tests and NLU benchmark suite:

```bash
npm test
node test/nlu_benchmark.js
```

- **`test/engine.test.js`**: 98/98 parser, unit conversion, disambiguation, undo, and ledger checks passing
- **`test/nlu_benchmark.js`**: 104/104 (100.00%) accuracy across 16 NLU categories

---

# 🌍 Deployment

### Frontend (Vercel)

Configured out of the box via `vercel.json`:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Live URL:** https://vyapaar-saathi-six.vercel.app/

### Optional AI Proxy (Cloudflare Worker)

Deploy `ai-proxy-example.js` with `ANTHROPIC_API_KEY` stored as a Worker secret and set `AI_ENDPOINT` in `src/app.jsx`.

---

# 📊 System Architecture

```
Shopkeeper (Voice / Tap / Text)
   │
   ▼
React PWA Frontend (Vercel / localhost)
   │
   ├──► Optional AI Proxy (Cloudflare Worker) ──┐
   │                                            ▼
   └──► Deterministic Rules Engine (src/engine.js)
           │
           ├──► Safety & Confidence Gate (Clarify / Disambiguate)
           ├──► Ledger & Stock State (localStorage)
           └──► Offline Queue ──► Idempotent Sync (Simulated Cloud)
```

---

# ⚠️ Honest Prototype Limits

- **Speech Recognition:** Relies on the browser's built-in `SpeechRecognition` (Chrome/Edge/Safari); noise handling is push-to-talk plus browser suppression (no custom noise filter).
- **Simulated Integrations:** Cloud sync, UPI QR rendering, and WhatsApp sending (opens a `wa.me` share link after manual approval) are simulated client-side.
- **Parser Coverage:** The rules engine handles common phrasing across all 5 language styles; the optional AI proxy covers edge-case phrasing it misses.

---

# 🤝 Contributing

Contributions are welcome!

```bash
Fork the Repository
Create a New Branch
Commit Changes
Push Changes
Create Pull Request
```

---

# 👨‍💻 Developers

## Akshay Raj
Computer Science (AI & ML) · Full Stack Web Developer · Machine Learning Enthusiast

GitHub: https://github.com/akshayraj06  
LinkedIn: https://www.linkedin.com/in/akshayraj30/

## Amogh
Co-Author & Collaborator

## Ajay
Co-Author & Collaborator

---

<div align="center">

### ⭐ If you like this project, don't forget to Star the Repository ⭐

Made with ❤️ by Akshay, Amogh & Ajay using React, Tailwind CSS & Voice AI

</div>
