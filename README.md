# Vyapaar Saathi: voice-first business OS for kirana shopkeepers /-  (by Akshay & Amogh & Ajay)
Scaler X Wispr Flow, Round 2 prototype. React + Tailwind CSS, mobile-first PWA (max-width 448px, centred on larger screens).

> **Live Demo:** [https://vyapaar-saathi-six.vercel.app/](https://vyapaar-saathi-six.vercel.app/) (works on mobile & desktop Chrome/Edge with microphone and PWA install)

## Run it
- **Live on Vercel:** Open [https://vyapaar-saathi-six.vercel.app/](https://vyapaar-saathi-six.vercel.app/).
- **Local server (HTTPS/localhost for mic & PWA):** `npm start` (or `npx serve dist -l 3000`), then open `http://localhost:3000`. You can also double-click `dist/index.html` in Chrome.
- **Rebuild from source:** `npm install && npm run build`.
- **Tests:** `npm test` (98 parser and ledger checks) and `node test/nlu_benchmark.js` (104 NLU benchmark cases).
- **Deploy:** Configured for Vercel via `vercel.json` (`buildCommand: "npm run build"`, `outputDirectory: "dist"`).

## What maps to the brief
| Brief | Where |
|---|---|
| Push-to-talk, listening only while recording, en-IN / hi-IN / te-IN | Mic button (hold, or tap to start/stop); language chips in header |
| Spoken replies | `speechSynthesis`, off in Discreet mode |
| Mic and browser support detection, demo chips without a mic | Mic status line under the button; 11 one-tap demo commands on Home |
| Multi-intent parse (cash, UPI, credit, customer, product, qty) | `src/engine.js` `parse()`; deterministic rules, Hindi/Telugu script mapped to Latin tokens |
| Optional AI JSON parser, no keys in frontend | `AI_ENDPOINT` in `src/app.jsx` + `ai-proxy-example.js` (key lives on the server). Falls back to rules |
| Units: bori, peti, paav, aadha kilo, kilo, packet, litre | Per-product, editable in Inventory (1 bori = 25 kg for rice, can differ per shop) |
| Duplicate names | "Which Ramesh? Ramesh (Dairy) or Ramesh (Electrician)?" with tap choices; context words (dairy, electrician) resolve automatically |
| Optimistic save + 5 s undo, voice "Cancel" / "Galti" | Confirmation card with net balance change and stock change |
| Never silently save low confidence | Unclear item, missing customer, low speech confidence, unit mismatch and low stock all stop and ask; only the unclear part is re-asked |
| Voice queries | Who owes more than X, how much sugar is left, show today's sales, balances, low stock |
| WhatsApp reminders + UPI link/QR, approval required | Reminder sheet; English / Hindi / Telugu text; QR is a labelled simulation |
| Discreet Counter Mode | Visual card plus soft chime, no spoken amounts |
| Offline-first queue, Pending Sync (X), no duplicates | Offline toggle; idempotent entry IDs; "Replay sync" button proves duplicates are blocked |
| Persistence | localStorage |

## Honest limits
- Speech recognition is the browser's (Chrome/Edge/Safari). Noise handling is push-to-talk plus the browser's own suppression; there is no custom noise filter.
- WhatsApp sending and the cloud are simulated. After approval the app opens a WhatsApp share link; the shopkeeper sends it.
- The rules parser covers common phrasing in all five language styles. The optional AI parser is there for phrasing it misses.
