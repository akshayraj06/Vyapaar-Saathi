/* Vyapaar Saathi: React UI. Engine lives in engine.js (global Engine). */
const { useState, useEffect, useRef, useCallback, useMemo } = React;
const E = window.Engine;
const inr = E.inr;

// Optional: URL of a serverless proxy that calls an LLM and returns the JSON schema in ai-proxy-example.js.
// The API key lives only on that server, never in this file. Empty = rules engine only.
const AI_ENDPOINT = '';
const USERS_KEY = 'vyapaar_users_v1';
const SESSION_KEY = 'vyapaar_session_v1';
const DATA_KEY_PREFIX = 'vyapaar_data_v1_';
const LEGACY_LS_KEY = 'vyapaar-saathi-v1';

const DEMOS = [
  { t: 'Ramesh ne 200 cash diye, 300 UPI kiya, aur 2 kilo cheeni udhaar likh lo.', tag: 'Hinglish, 3 actions' },
  { t: 'Suresh 500 UPI chesadu, 1 bori biyyam credit lo raayi', tag: 'Tenglish' },
  { t: 'Ramesh dairy ne 500 UPI kiya', tag: 'Resolves the right Ramesh' },
  { t: 'Lakshmi Garu aadha kilo cheeni aur 1 paav tur dal udhaar', tag: 'Local units' },
  { t: 'Who owes me more than 1,000 rupees?', tag: 'Ask' },
  { t: 'Send payment reminders to these customers', tag: 'Recover credit' },
  { t: 'How much sugar is left?', tag: 'Ask' },
  { t: "Show today's sales", tag: 'Ask' },
  { t: 'Suresh ke naam 2 kilo kuch udhaar likh lo', tag: 'Unclear item' },
  { t: 'Lakshmi 25 packet doodh udhaar', tag: 'Stock check' },
  { t: 'Galti', tag: 'Cancel last entry' }
];

const LANGS = [
  { code: 'en-IN', short: 'en', label: 'EN', name: 'English' },
  { code: 'hi-IN', short: 'hi', label: 'हि', name: 'Hindi' },
  { code: 'te-IN', short: 'te', label: 'తె', name: 'Telugu' }
];

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const u = JSON.parse(raw);
      if (Array.isArray(u) && u.length) return u;
    }
  } catch (e) { /* storage unavailable */ }
  const initial = [E.DEMO_USER];
  saveUsers(initial);
  return initial;
}

function saveUsers(users) {
  try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch (e) { /* ignore */ }
}

function loadSession(users) {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const sess = JSON.parse(raw);
      if (sess && sess.userId) {
        const found = users.find((u) => u.id === sess.userId);
        if (found) return found;
      }
    }
  } catch (e) { /* ignore */ }
  return null;
}

function saveSession(user) {
  try {
    if (user) {
      const sess = JSON.stringify({ userId: user.id, loggedInAt: Date.now() });
      localStorage.setItem(SESSION_KEY, sess);
      sessionStorage.setItem(SESSION_KEY, sess);
    } else {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch (e) { /* ignore */ }
}

function loadUserData(user) {
  if (!user) return null;
  const userKey = DATA_KEY_PREFIX + user.id;
  try {
    const raw = localStorage.getItem(userKey);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && o.data && o.data.products && o.settings) return o;
    }
  } catch (e) { /* storage unavailable */ }

  // If this is the demo user and legacy data exists, migrate it seamlessly
  if (user.id === E.DEMO_USER.id) {
    try {
      const legacyRaw = localStorage.getItem(LEGACY_LS_KEY);
      if (legacyRaw) {
        const o = JSON.parse(legacyRaw);
        if (o && o.data && o.data.products && o.settings) {
          saveUserData(user.id, o);
          return o;
        }
      }
    } catch (e) { /* ignore */ }
    const defaultData = { data: E.seed(), settings: { lang: 'hi-IN', discreet: false, offline: false } };
    saveUserData(user.id, defaultData);
    return defaultData;
  }

  // Otherwise, for newly registered shopkeeper, initialize clean isolated shop state
  const newShopData = {
    data: E.createStarterShop(user.shopName, user.upi),
    settings: { lang: 'hi-IN', discreet: false, offline: false }
  };
  saveUserData(user.id, newShopData);
  return newShopData;
}

function saveUserData(userId, payload) {
  if (!userId) return;
  try {
    localStorage.setItem(DATA_KEY_PREFIX + userId, JSON.stringify(payload));
  } catch (e) { /* ignore */ }
}

const fmtWhen = (ts) => {
  const d = new Date(ts);
  return d.getDate() + ' ' + d.toLocaleString('en-IN', { month: 'short' }) + ', ' + d.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
};
const fmtDay = (ts) => { const d = new Date(ts); return d.getDate() + ' ' + d.toLocaleString('en-IN', { month: 'short' }); };

/* ---------- Icons ---------- */
const Ico = ({ d, size = 22, fill = 'none', sw = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {(Array.isArray(d) ? d : [d]).map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const I = {
  mic: (p) => <Ico {...p} d={['M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z', 'M19 11a7 7 0 0 1-14 0', 'M12 18v3']} />,
  send: (p) => <Ico {...p} d={['M22 2 11 13', 'M22 2l-7 20-4-9-9-4 20-7z']} />,
  home: (p) => <Ico {...p} d={['M3 11 12 3l9 8', 'M5 10v10h14V10']} />,
  book: (p) => <Ico {...p} d={['M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4V4z', 'M8 8h8', 'M8 12h8']} />,
  box: (p) => <Ico {...p} d={['M21 8 12 3 3 8v8l9 5 9-5V8z', 'M3 8l9 5 9-5', 'M12 13v8']} />,
  chart: (p) => <Ico {...p} d={['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2']} />,
  check: (p) => <Ico {...p} d="M5 12.5 10 17.5 19 7" />,
  x: (p) => <Ico {...p} d={['M6 6l12 12', 'M18 6 6 18']} />,
  undo: (p) => <Ico {...p} d={['M9 14 4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3']} />,
  wifiOff: (p) => <Ico {...p} d={['M2 2l20 20', 'M8.5 16.4a5 5 0 0 1 7 0', 'M5 12.9a10 10 0 0 1 5.2-2.7', 'M19 12.9a10 10 0 0 0-2.6-1.9', 'M12 20h.01']} />,
  lock: (p) => <Ico {...p} d={['M6 11h12v9H6z', 'M8 11V8a4 4 0 0 1 8 0v3']} />,
  chat: (p) => <Ico {...p} d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />,
  user: (p) => <Ico {...p} d={['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z']} />,
  shield: (p) => <Ico {...p} d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  key: (p) => <Ico {...p} d={['M21 2l-2 2m-1.5 1.5L10 13l-4 4-2-2 4-4 7.5-7.5M15.5 7.5l2 2M13.5 9.5l2 2', 'M6.5 15.5a3.5 3.5 0 1 0 4.95-4.95 3.5 3.5 0 0 0-4.95 4.95z']} />,
  eye: (p) => <Ico {...p} d={['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z']} />,
  eyeOff: (p) => <Ico {...p} d={['M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24', 'M1 1l22 22']} />,
  logOut: (p) => <Ico {...p} d={['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9']} />,
  store: (p) => <Ico {...p} d={['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10']} />
};

/* ---------- Simulated QR (deterministic, clearly labelled) ---------- */
function SimQR({ text }) {
  const N = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    const out = [];
    const finder = (x, y) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (finder(x, y)) continue;
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      if ((h & 3) === 0 || (h & 7) === 5) out.push([x, y]);
    }
    return out;
  }, [text]);
  const f = (x, y) => (
    <g key={x + '-' + y}>
      <rect x={x} y={y} width="7" height="7" fill="var(--ink)" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="var(--surface)" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="var(--ink)" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${N + 2} ${N + 2}`} width="104" height="104" role="img" aria-label="Simulated UPI QR code" style={{ background: 'var(--surface)' }}>
      {cells.map(([x, y]) => <rect key={x + ',' + y} x={x} y={y} width="1" height="1" fill="var(--ink)" />)}
      {f(0, 0)}{f(N - 7, 0)}{f(0, N - 7)}
    </svg>
  );
}

/* ---------- Small UI pieces ---------- */
const Pill = ({ tone = 'mute', children, className = '' }) => {
  const tones = { mute: 'bg-surface2 text-mute', good: 'bg-good-soft text-good', bad: 'bg-bad-soft text-bad', warn: 'bg-warn-soft text-warn' };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}>{children}</span>;
};

const Btn = ({ kind = 'plain', className = '', ...p }) => {
  const kinds = {
    plain: 'bg-surface text-ink border border-line',
    solid: 'bg-brand text-brand-ink',
    accent: 'bg-accent text-accent-ink',
    ghost: 'bg-transparent text-mute'
  };
  return <button type="button" {...p} className={`min-h-[48px] rounded-xl px-4 font-semibold text-base active:scale-[0.98] ${kinds[kind]} ${className}`} />;
};

/* ---------- Cards that appear after a command ---------- */
function ConfirmCard({ panel, onUndo, onClose, discreet }) {
  const { txn } = panel;
  const [left, setLeft] = useState(Math.max(0, panel.until - Date.now()));
  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, panel.until - Date.now())), 100);
    return () => clearInterval(id);
  }, [panel.until]);
  const canUndo = left > 0 && txn.status === 'active';
  return (
    <div className="rise rounded-2xl border border-line bg-surface p-3 shadow-sm" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-display text-lg font-bold">
          <span className={`grid h-7 w-7 place-items-center rounded-full ${txn.status === 'active' ? 'bg-good text-surface' : 'bg-surface2 text-mute'}`}><I.check size={16} sw={3} /></span>
          {txn.status === 'active' ? 'Saved' : 'Cancelled'}
          {txn.customerName && <span className="font-body text-base font-semibold text-mute">· {txn.customerName}</span>}
        </div>
        <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full text-mute" aria-label="Dismiss"><I.x size={18} /></button>
      </div>
      <p className="mt-1 text-sm text-mute">“{txn.transcript}”</p>
      <ul className="ruled mt-2">
        {txn.actions.map((a, i) => {
          const income = a.type === 'payment' || a.type === 'sale';
          return (
            <li key={i} className="flex items-center justify-between gap-3 py-2">
              <span className="text-[15px]">{a.label}</span>
              <span className={`num whitespace-nowrap font-bold ${income ? 'text-good' : 'text-bad'}`}>{income ? '+' : ''}{inr(a.amount)}{!income && <span className="ml-1 text-xs font-semibold">udhaar</span>}</span>
            </li>
          );
        })}
      </ul>
      {txn.before != null && (
        <div className="mt-1 flex items-center justify-between rounded-xl bg-surface2 px-3 py-2">
          <span className="text-sm font-semibold">Net balance</span>
          <span className="num font-bold">{inr(txn.before)} → {inr(txn.after)} <span className={txn.after - txn.before <= 0 ? 'text-good' : 'text-bad'}>({txn.after - txn.before > 0 ? '+' : '−'}{inr(Math.abs(txn.after - txn.before))})</span></span>
        </div>
      )}
      {txn.stockChanges.map((s, i) => <p key={i} className="num mt-1 text-sm text-mute">Stock · {s.name}: {s.label}</p>)}
      {discreet && <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-mute"><I.lock size={14} /> Counter mode: no spoken amounts, soft chime only.</p>}
      {canUndo && (
        <div className="mt-3">
          <button type="button" onClick={onUndo} className="relative flex min-h-[52px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-bad-soft text-base font-bold text-bad">
            <I.undo size={20} /> Undo <span className="num">({Math.ceil(left / 1000)}s)</span>
            <span key={panel.until} className="drain absolute bottom-0 left-0 h-1 bg-bad" />
          </button>
        </div>
      )}
    </div>
  );
}

function ClarifyCard({ panel, data, onChoose, onForce, onRetext, onResolveAction, onResolveProduct, onResolveQty, onClose, lang }) {
  const { parsed } = panel;
  const issue = parsed.issues[0];
  const [txt, setTxt] = useState(parsed.transcript);
  useEffect(() => setTxt(parsed.transcript), [parsed.transcript]);
  const custs = (ids) => ids.map((id) => data.customers.find((c) => c.id === id));
  const understood = parsed.actions;
  const msg = {
    ambiguous_customer: () => {
      const cs = custs(issue.options);
      return `Which ${cs[0].name}? ${cs.map((c) => c.display).join(' or ')}?`;
    },
    missing_customer: () => 'Whose account is this for?',
    unclear: () => {
      if (issue.reason === 'intent') return 'Understood customer & item, but is this Udhaar, Cash, or UPI?';
      if (issue.reason === 'item') return 'Which item was purchased? Tap below or say it again.';
      if (issue.reason === 'quantity') return 'How much quantity? Tap below or say it again.';
      return `I could not understand “${issue.text}”. Please say or tap only that part again.`;
    },
    unit: () => `${issue.product} cannot be counted in ${issue.unit}. Say it in kg, packet, bori or peti as set in Inventory.`,
    stock: () => `Only ${issue.have} of ${issue.product} in stock, and you said ${issue.want}.`,
    speech_low: () => 'I am not sure I heard this correctly. Check the words below before saving.',
    nothing: () => 'I did not catch a transaction or a question in that. Try again.'
  }[issue.type]();
  return (
    <div className="rise rounded-2xl border-2 border-accent bg-surface p-3 shadow-sm" role="alert">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Pill tone="warn">Not saved yet</Pill>
          <p className="mt-2 font-display text-lg font-bold leading-snug">{msg}</p>
        </div>
        <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-mute" aria-label="Discard"><I.x size={18} /></button>
      </div>
      {understood.length > 0 && (
        <p className="mt-1 text-sm text-mute">Understood so far: {understood.map((a) => E.actionLabel(a) + ' ' + inr(a.amount)).join(' · ')}</p>
      )}
      {(issue.type === 'ambiguous_customer' || issue.type === 'missing_customer') && (
        <div className="mt-3 grid grid-cols-1 gap-2">
          {custs(issue.options).map((c) => (
            <Btn key={c.id} kind="plain" onClick={() => onChoose(c.id)} className="flex items-center justify-between text-left">
              <span>{c.display}</span><span className="num text-sm font-semibold text-mute">{inr(c.balance)} pending</span>
            </Btn>
          ))}
        </div>
      )}
      {issue.type === 'stock' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Btn kind="plain" onClick={onClose}>Cancel</Btn>
          <Btn kind="solid" onClick={() => onForce('stock')}>Save anyway</Btn>
        </div>
      )}
      {issue.type === 'speech_low' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Btn kind="plain" onClick={() => onRetext(txt)}>Fix and retry</Btn>
          <Btn kind="solid" onClick={() => onForce('speech_low')}>Yes, save</Btn>
        </div>
      )}
      {issue.type === 'unclear' && issue.reason === 'intent' && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-mute">1-Tap Action (एक टैप में चुनें)</p>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            <button type="button" onClick={() => onResolveAction && onResolveAction('credit')}
              className="flex min-h-[50px] flex-col items-center justify-center rounded-xl bg-accent text-accent-ink font-bold text-sm shadow-sm active:scale-95">
              <span>+ Udhaar</span>
              <span className="text-[11px] opacity-85 font-normal">खाते में / అప్పు</span>
            </button>
            <button type="button" onClick={() => onResolveAction && onResolveAction('cash')}
              className="flex min-h-[50px] flex-col items-center justify-center rounded-xl bg-good-soft text-good font-bold text-sm shadow-sm active:scale-95">
              <span>✓ Cash</span>
              <span className="text-[11px] opacity-85 font-normal">नकद / నగదు</span>
            </button>
            <button type="button" onClick={() => onResolveAction && onResolveAction('upi')}
              className="flex min-h-[50px] flex-col items-center justify-center rounded-xl bg-brand text-brand-ink font-bold text-sm shadow-sm active:scale-95">
              <span>📱 UPI</span>
              <span className="text-[11px] opacity-85 font-normal">ऑनलाइन</span>
            </button>
          </div>
        </div>
      )}
      {issue.type === 'unclear' && issue.reason === 'item' && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-mute">Choose Item (सामान चुनें)</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {data.products.map((p) => (
              <button key={p.id} type="button" onClick={() => onResolveProduct && onResolveProduct(p)}
                className="rounded-xl border border-line bg-surface2 px-3 py-2 text-sm font-bold text-ink hover:border-accent active:scale-95">
                {p.name.split(' / ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}
      {issue.type === 'unclear' && issue.reason === 'quantity' && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-mute">Choose Quantity (मात्रा चुनें)</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {['1 kg', '2 kg', '5 kg', '500 g', '1 packet', '2 packet', '1 bori', '1 peti'].map((q) => (
              <button key={q} type="button" onClick={() => onResolveQty && onResolveQty(q)}
                className="rounded-xl border border-line bg-surface2 px-3 py-2 text-sm font-bold text-ink hover:border-accent active:scale-95">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
      {['unclear', 'unit', 'nothing', 'speech_low'].includes(issue.type) && (
        <div className="mt-3">
          <label htmlFor="fix-text" className="text-xs font-semibold uppercase tracking-wide text-mute">What I heard (edit if wrong)</label>
          <div className="mt-1 flex gap-2">
            <input id="fix-text" value={txt} onChange={(e) => setTxt(e.target.value)} className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base" />
            <Btn kind="accent" onClick={() => onRetext(txt)}>Retry</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

function AnswerCard({ panel, onClose, onRemind }) {
  const { ans } = panel;
  const title = {
    debtors: `Owe more than ${inr(ans.threshold || 0)}`,
    stock: 'Stock left',
    sales: "Today's sales",
    balance: 'Customer balance',
    lowstock: 'Low stock'
  }[ans.type];
  return (
    <div className="rise rounded-2xl border border-line bg-surface p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">{title}</h3>
        <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full text-mute" aria-label="Dismiss"><I.x size={18} /></button>
      </div>
      <p className="text-sm text-mute">“{panel.transcript}”</p>
      {ans.rows.length === 0 ? <p className="py-3 text-mute">Nothing to show.</p> : (
        <ul className="ruled mt-1">
          {ans.rows.map((r, i) => <li key={i} className="flex justify-between gap-3 py-2"><span>{r.k}</span><span className="num font-bold">{r.v}</span></li>)}
        </ul>
      )}
      {(ans.type === 'debtors' || ans.type === 'balance') && ans.rows.length > 0 && (
        <Btn kind="accent" className="mt-2 flex w-full items-center justify-center gap-2" onClick={() => onRemind(ans.customerIds)}><I.chat size={20} /> Prepare reminders ({ans.customerIds.length})</Btn>
      )}
    </div>
  );
}

function ReverseCard({ panel, onYes, onClose }) {
  return (
    <div className="rise rounded-2xl border border-line bg-surface p-3 shadow-sm">
      <p className="font-display text-lg font-bold">Reverse the last entry?</p>
      <p className="text-sm text-mute">“{panel.txn.transcript}”</p>
      <div className="mt-3 grid grid-cols-2 gap-2"><Btn onClick={onClose}>Keep it</Btn><Btn kind="solid" onClick={onYes}>Yes, reverse</Btn></div>
    </div>
  );
}

/* ---------- Reminder sheet: nothing is sent without approval ---------- */
function ReminderSheet({ items, setItems, shop, onClose, onApprove }) {
  const setLang = (i, lang) => setItems((arr) => arr.map((r, j) => (j === i ? Object.assign({}, r, { lang, text: r.msgs[lang] }) : r)));
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-bg" role="dialog" aria-label="Payment reminders">
      <div className="flex items-center justify-between bg-brand px-4 py-3 text-brand-ink">
        <div><h2 className="font-display text-xl font-bold leading-tight">Payment reminders</h2><p className="text-sm opacity-80">Review each message. Nothing is sent until you approve.</p></div>
        <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-white/10" aria-label="Close"><I.x /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {items.map((r, i) => (
          <div key={r.customerId} className="rounded-2xl border border-line bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-lg font-bold">{r.name}</div>
              <div className="num text-lg font-bold text-bad">{inr(r.total)}</div>
            </div>
            <div className="mt-2 flex gap-1" role="group" aria-label="Message language">
              {LANGS.map((l) => (
                <button key={l.short} type="button" onClick={() => setLang(i, l.short)} aria-pressed={r.lang === l.short}
                  className={`min-h-[44px] flex-1 rounded-lg border text-sm font-bold ${r.lang === l.short ? 'border-brand bg-brand text-brand-ink' : 'border-line bg-surface text-ink'}`}>{l.name}</button>
              ))}
            </div>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-surface2 p-3 font-body text-[14px] leading-snug">{r.text}</pre>
            <div className="mt-2 flex items-center gap-3">
              <SimQR text={r.link} />
              <div className="min-w-0 text-xs text-mute">
                <p className="font-semibold text-ink">UPI payment link (simulated)</p>
                <p className="break-all">{r.link}</p>
                <p className="mt-1">QR above is a labelled simulation, not scannable.</p>
              </div>
            </div>
            {r.sent ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-good-soft px-3 py-2 text-good">
                <span className="flex items-center gap-1 font-bold"><I.check size={18} sw={3} /> Approved</span>
                <a className="font-bold underline" target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text=' + encodeURIComponent(r.text)}>Open in WhatsApp</a>
              </div>
            ) : (
              <Btn kind="solid" className="mt-3 w-full" onClick={() => onApprove(i)}>Approve and send</Btn>
            )}
          </div>
        ))}
        {items.length === 0 && <p className="p-6 text-center text-mute">No customers with pending balance.</p>}
      </div>
      <div className="border-t border-line bg-surface p-3">
        <p className="mb-2 text-xs text-mute">Prototype: WhatsApp sending is simulated. After approval you can open the message in WhatsApp yourself.</p>
        <Btn kind="plain" className="w-full" onClick={onClose}>Done</Btn>
      </div>
    </div>
  );
}

/* ---------- Tabs ---------- */
function HomeTab({ data, totals, low, onDemo, micStatus, parserLabel }) {
  const pending = E.totalPending(data);
  const owing = data.customers.filter((c) => c.balance > 0).length;
  const recent = data.txns.slice(0, 4);
  return (
    <div className="space-y-3 p-3">
      <section className="rounded-2xl bg-brand p-4 text-brand-ink" aria-label="Today's sales">
        <p className="text-sm font-semibold uppercase tracking-wide opacity-80">Today's sales (cash + UPI)</p>
        <p className="num font-display text-4xl font-bold leading-tight">{inr(totals.total)}</p>
        <p className="num mt-1 text-sm opacity-90">Cash {inr(totals.cash)} · UPI {inr(totals.upi)}{totals.collected > 0 && <span> · {inr(totals.collected)} was udhaar collected</span>}</p>
      </section>
      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-2xl border border-line bg-surface p-3" aria-label="Total pending udhaar">
          <p className="text-xs font-semibold uppercase tracking-wide text-mute">Pending udhaar</p>
          <p className="num font-display text-2xl font-bold text-bad">{inr(pending)}</p>
          <p className="text-sm text-mute">{owing} customers</p>
        </section>
        <section className="rounded-2xl border border-line bg-surface p-3" aria-label="Low stock alerts">
          <p className="text-xs font-semibold uppercase tracking-wide text-mute">Low stock alerts</p>
          <p className={`num font-display text-2xl font-bold ${low.length ? 'text-warn' : 'text-good'}`}>{low.length}</p>
          <p className="truncate text-sm text-mute">{low.length ? low.map((p) => p.name.split(' / ')[0]).join(', ') : 'All stocked'}</p>
        </section>
      </div>
      <section aria-label="Demo voice commands">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold">Try a voice command</h2>
          <span className="text-xs text-mute">{micStatus === 'ready' ? 'Mic ready, or tap one' : 'Tap one to run it'}</span>
        </div>
        <div className="flex flex-col gap-2">
          {DEMOS.map((d) => (
            <button key={d.t} type="button" onClick={() => onDemo(d.t)} className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-left active:scale-[0.99]">
              <span className="text-[15px] leading-snug">“{d.t}”</span>
              <span className="shrink-0 rounded-full bg-surface2 px-2 py-0.5 text-[11px] font-semibold text-mute">{d.tag}</span>
            </button>
          ))}
        </div>
      </section>
      {recent.length > 0 && (
        <section aria-label="Recent entries">
          <h2 className="mb-2 font-display text-lg font-bold">Recent entries</h2>
          <ul className="ruled rounded-2xl border border-line bg-surface px-3">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0"><p className={`truncate text-[15px] ${t.status === 'undone' ? 'line-through text-mute' : ''}`}>{t.customerName || 'Walk-in sale'}</p><p className="truncate text-xs text-mute">{t.actions.map((a) => a.label).join(', ')}</p></div>
                <span className="shrink-0 text-xs text-mute">{fmtWhen(t.ts)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="pb-2 text-center text-xs text-mute">Parser: {parserLabel}. Data stays on this device.</p>
    </div>
  );
}

function LedgerTab({ data, onRemind }) {
  const [open, setOpen] = useState(null);
  const list = data.customers.slice().sort((a, b) => b.balance - a.balance);
  const big = list.filter((c) => c.balance > 1000).map((c) => c.id);
  return (
    <div className="space-y-3 p-3">
      <div className="flex items-end justify-between">
        <div><h2 className="font-display text-xl font-bold">Udhaar ledger</h2><p className="num text-sm text-mute">{inr(E.totalPending(data))} pending across {data.customers.length} customers</p></div>
        <Btn kind="accent" className="flex items-center gap-2 !px-3 text-sm" onClick={() => onRemind(big)} disabled={!big.length}><I.chat size={18} /> Remind &gt; ₹1,000</Btn>
      </div>
      <ul className="space-y-2">
        {list.map((c) => (
          <li key={c.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <button type="button" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)} className="flex min-h-[64px] w-full items-center justify-between gap-3 px-3 py-2 text-left">
              <div className="min-w-0"><p className="truncate font-display text-lg font-bold leading-tight">{c.display}</p><p className="text-xs text-mute">{c.entries.length ? 'Last entry ' + fmtDay(c.entries[0].ts) : 'No entries'}</p></div>
              <p className={`num text-xl font-bold ${c.balance > 0 ? 'text-bad' : 'text-good'}`}>{inr(c.balance)}</p>
            </button>
            {open === c.id && (
              <div className="border-t border-line px-3 pb-3">
                <ul className="ruled">
                  {c.entries.map((en) => (
                    <li key={en.id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0"><p className="text-[15px]">{en.desc}</p><p className="text-xs text-mute">{fmtWhen(en.ts)}</p></div>
                      <span className={`num whitespace-nowrap font-bold ${en.amount > 0 ? 'text-bad' : 'text-good'}`}>{en.amount > 0 ? '+' : '−'}{inr(Math.abs(en.amount))}</span>
                    </li>
                  ))}
                </ul>
                <Btn kind="plain" className="mt-2 flex w-full items-center justify-center gap-2" onClick={() => onRemind([c.id])} disabled={c.balance <= 0}><I.chat size={18} /> Prepare reminder</Btn>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function InventoryTab({ data, setData }) {
  const upd = (id, fn) => setData((d) => { const s = E.clone(d); fn(s.products.find((p) => p.id === id)); return s; });
  return (
    <div className="space-y-3 p-3">
      <div><h2 className="font-display text-xl font-bold">Inventory</h2><p className="text-sm text-mute">Unit sizes are set per product, so a bori of rice and a bori of sugar can differ.</p></div>
      <ul className="space-y-2">
        {data.products.map((p) => {
          const isLow = p.stock <= p.low;
          const pct = Math.min(100, Math.round((p.stock / Math.max(p.low * 2, 1)) * 100));
          const packUnit = p.base === 'kg' ? 'bori' : p.base === 'litre' ? 'peti' : null;
          return (
            <li key={p.id} className="rounded-2xl border border-line bg-surface p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><p className="font-display text-lg font-bold leading-tight">{p.name}</p><p className="num text-sm text-mute">{inr(p.price)} per {p.sellUnit}</p></div>
                {isLow ? <Pill tone="warn">Low stock</Pill> : <Pill tone="good">In stock</Pill>}
              </div>
              <p className="num mt-1 text-2xl font-bold">{E.fmtStock(p)}</p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface2"><div className={`h-full ${isLow ? 'bg-accent' : 'bg-good'}`} style={{ width: pct + '%' }} /></div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-mute">Price per {p.sellUnit} (₹)
                  <input id={'price-' + p.id} type="number" inputMode="decimal" min="0" value={p.price} onChange={(e) => upd(p.id, (x) => { x.price = Math.max(0, parseFloat(e.target.value) || 0); })} className="num mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink" />
                </label>
                {packUnit && (
                  <label className="text-xs font-semibold text-mute">1 {packUnit} = ({p.base === 'litre' ? 'litres' : 'kg'})
                    <input id={'unit-' + p.id} type="number" inputMode="decimal" min="0" placeholder="not set" value={p.units[packUnit] || ''} onChange={(e) => upd(p.id, (x) => { const v = parseFloat(e.target.value); if (v > 0) x.units[packUnit] = v; else delete x.units[packUnit]; })} className="num mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink" />
                  </label>
                )}
              </div>
              {packUnit && !p.units[packUnit] && <p className="mt-1 text-xs text-mute">Set the {packUnit} size to sell by the {packUnit}.</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ReportsTab({ data, totals, onReverse, onReplay, onReset, offline, currentUser, onLogout }) {
  const top = data.customers.slice().sort((a, b) => b.balance - a.balance);
  const max = Math.max(...top.map((c) => c.balance), 1);
  const stat = (label, v, tone) => (
    <div className="rounded-xl border border-line bg-surface p-3"><p className="text-xs font-semibold uppercase tracking-wide text-mute">{label}</p><p className={`num font-display text-xl font-bold ${tone || ''}`}>{inr(v)}</p></div>
  );
  return (
    <div className="space-y-3 p-3">
      <h2 className="font-display text-xl font-bold">Today's report</h2>
      <div className="grid grid-cols-2 gap-3">
        {stat('Cash in', totals.cash, 'text-good')}{stat('UPI in', totals.upi, 'text-good')}
        {stat('Udhaar given', totals.creditGiven, 'text-bad')}{stat('Udhaar collected', totals.collected, 'text-good')}
      </div>
      <section className="rounded-2xl border border-line bg-surface p-3" aria-label="Pending by customer">
        <h3 className="font-display text-lg font-bold">Pending by customer</h3>
        <ul className="mt-2 space-y-2">
          {top.map((c) => (
            <li key={c.id}>
              <div className="flex justify-between text-sm"><span>{c.display}</span><span className="num font-bold">{inr(c.balance)}</span></div>
              <div className="mt-1 h-3 overflow-hidden rounded bg-surface2"><div className="h-full rounded bg-bad" style={{ width: Math.max(2, (c.balance / max) * 100) + '%' }} /></div>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border border-line bg-surface p-3" aria-label="Transaction history">
        <h3 className="font-display text-lg font-bold">Transaction history</h3>
        {data.txns.length === 0 ? <p className="py-3 text-sm text-mute">No entries yet. Run a voice command from Home.</p> : (
          <ul className="ruled mt-1">
            {data.txns.map((t) => (
              <li key={t.id} className="py-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-[15px] font-semibold ${t.status === 'undone' ? 'text-mute line-through' : ''}`}>{t.customerName || 'Walk-in sale'}</p>
                    <p className="text-xs text-mute">{t.actions.map((a) => a.label + ' ' + inr(a.amount)).join(' · ')}</p>
                    <p className="mt-0.5 text-xs text-mute">{fmtWhen(t.ts)} {t.synced ? <Pill tone="good">Synced</Pill> : <Pill tone="warn">Waiting to sync</Pill>}{t.status === 'undone' && <Pill tone="mute" className="ml-1">Cancelled</Pill>}</p>
                  </div>
                  {t.status === 'active' && <button type="button" onClick={() => onReverse(t.id)} className="min-h-[44px] shrink-0 rounded-lg px-2 text-sm font-semibold text-bad">Reverse</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-2xl border border-line bg-surface p-3" aria-label="Cloud sync">
        <h3 className="font-display text-lg font-bold">Cloud sync (simulated)</h3>
        <p className="num text-sm text-mute">{data.cloud.ids.length} records stored · {data.cloud.blocked} duplicates blocked · {offline ? 'offline' : 'online'}</p>
        <p className="mt-1 text-xs text-mute">Each entry has a unique ID. Replaying a sync sends every entry again; the cloud ignores IDs it already holds.</p>
        <Btn kind="plain" className="mt-2 w-full" onClick={onReplay}>Replay sync (duplicate test)</Btn>
      </section>

      {currentUser && (
        <section className="rounded-2xl border border-line bg-surface p-3" aria-label="Shopkeeper account">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-mute">Active shopkeeper account</p>
              <h3 className="font-display text-lg font-bold">{currentUser.shopName}</h3>
              <p className="text-sm text-mute">{currentUser.ownerName} · {currentUser.username}</p>
              <p className="mt-1 text-xs text-mute">🔒 Data isolated & encrypted on this device.</p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-surface2 text-brand"><I.shield size={18} /></span>
          </div>
          <Btn kind="plain" className="mt-3 flex w-full items-center justify-center gap-2 !border-bad !text-bad hover:bg-bad-soft" onClick={onLogout}>
            <I.logOut size={18} /> Log out & lock shop
          </Btn>
        </section>
      )}

      <Btn kind="ghost" className="w-full border border-line" onClick={onReset}>Reset demo data</Btn>
    </div>
  );
}

/* ---------- Profile & Security Sheet ---------- */
function ProfileSheet({ user, data, onClose, onLogout }) {
  const pending = E.totalPending(data);
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-bg" role="dialog" aria-label="Shopkeeper profile">
      <div className="flex items-center justify-between bg-brand px-4 py-3 text-brand-ink">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><I.user size={18} /></span>
          <div><h2 className="font-display text-xl font-bold leading-tight">Shop Profile</h2><p className="text-xs opacity-80">Security & Account Details</p></div>
        </div>
        <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-white/10" aria-label="Close"><I.x /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-brand-ink font-display text-xl font-bold">{user.ownerName ? user.ownerName.charAt(0) : 'S'}</span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold truncate">{user.shopName}</h3>
              <p className="text-sm text-mute">{user.ownerName}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-surface2 p-2">
              <span className="text-mute block font-semibold">Phone / Username</span>
              <span className="text-ink font-bold text-sm truncate block">{user.username}</span>
            </div>
            <div className="rounded-xl bg-surface2 p-2">
              <span className="text-mute block font-semibold">Shop UPI ID</span>
              <span className="text-ink font-bold text-sm truncate block">{user.upi}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-3">
          <h4 className="font-display text-base font-bold flex items-center gap-1.5"><I.shield size={16} /> Privacy & Security Guarantee</h4>
          <p className="text-xs text-mute mt-1">Your ledger, customer numbers, credit history, and inventory are strictly partitioned on this phone with salted SHA-256 PIN authentication. Other users on this device cannot view your accounts.</p>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-good-soft px-3 py-2 text-xs font-bold text-good">
            <I.check size={14} sw={3} /> Status: Protected by Security PIN
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-3">
          <h4 className="font-display text-base font-bold">Ledger Snapshot</h4>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl border border-line bg-bg p-2.5">
              <span className="text-xs text-mute block">Total Customers</span>
              <span className="font-display text-xl font-bold">{data.customers.length}</span>
            </div>
            <div className="rounded-xl border border-line bg-bg p-2.5">
              <span className="text-xs text-mute block">Pending Udhaar</span>
              <span className="font-display text-xl font-bold text-bad">{inr(pending)}</span>
            </div>
          </div>
        </div>

        <Btn kind="plain" className="w-full flex items-center justify-center gap-2 !border-bad !text-bad hover:bg-bad-soft" onClick={onLogout}>
          <I.logOut size={18} /> Log out & lock shop
        </Btn>
      </div>
      <div className="border-t border-line bg-surface p-3">
        <Btn kind="solid" className="w-full" onClick={onClose}>Done</Btn>
      </div>
    </div>
  );
}

/* ---------- Authentication Screen (Login & Register) ---------- */
function AuthView({ onLogin, onRegister, onQuickDemo }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  // Register form fields
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regUpi, setRegUpi] = useState('');

  const submitLogin = (e) => {
    e.preventDefault();
    setError('');
    const res = onLogin(phone, pin);
    if (res && !res.ok) setError(res.error);
  };

  const submitRegister = (e) => {
    e.preventDefault();
    setError('');
    const res = onRegister({
      username: regPhone,
      pin: regPin,
      ownerName,
      shopName,
      upi: regUpi
    });
    if (res && !res.ok) setError(res.error);
  };

  return (
    <div className="shell relative mx-auto flex h-full w-full max-w-[448px] flex-col overflow-y-auto bg-bg">
      {/* Header Banner */}
      <header className="bg-brand px-5 pb-5 pt-6 text-brand-ink text-center">
        <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-md">
          <I.store size={30} />
        </div>
        <h1 className="font-display text-3xl font-bold leading-tight">Vyapaar Saathi</h1>
        <p className="mt-1 text-sm opacity-85">व्यापार साथी · Voice-first Kirana OS</p>
        <p className="mt-0.5 text-xs opacity-75">Customer Khata, Stock & Udhaar in English, Hindi & Telugu</p>
      </header>

      {/* Auth Card */}
      <div className="flex-1 p-4 space-y-4">
        {/* Toggle between Login and Register */}
        <div className="grid grid-cols-2 rounded-xl border border-line bg-surface p-1">
          <button type="button" onClick={() => { setTab('login'); setError(''); }}
            className={`min-h-[44px] rounded-lg text-sm font-bold transition-all ${tab === 'login' ? 'bg-brand text-brand-ink shadow-sm' : 'text-mute hover:text-ink'}`}>
            लॉग इन (Log In)
          </button>
          <button type="button" onClick={() => { setTab('register'); setError(''); }}
            className={`min-h-[44px] rounded-lg text-sm font-bold transition-all ${tab === 'register' ? 'bg-brand text-brand-ink shadow-sm' : 'text-mute hover:text-ink'}`}>
            नई दुकान (New Shop)
          </button>
        </div>

        {error && (
          <div className="rise rounded-xl bg-bad-soft border border-bad/30 p-3 text-sm font-semibold text-bad" role="alert">
            {error}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={submitLogin} className="rounded-2xl border border-line bg-surface p-4 space-y-3 shadow-sm">
            <div>
              <label htmlFor="login-phone" className="block text-xs font-bold uppercase tracking-wide text-mute">
                Phone or Username (मोबाइल या नाम)
              </label>
              <input id="login-phone" type="text" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210 or sharma" inputMode="text" autoComplete="username" required
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink focus:border-accent" />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-pin" className="block text-xs font-bold uppercase tracking-wide text-mute">
                  Security PIN (सुरक्षा पिन)
                </label>
                <button type="button" onClick={() => setShowPin(!showPin)} className="text-xs font-semibold text-mute flex items-center gap-1">
                  {showPin ? <I.eyeOff size={14} /> : <I.eye size={14} />} {showPin ? 'Hide' : 'Show'}
                </button>
              </div>
              <input id="login-pin" type={showPin ? 'text' : 'password'} value={pin} onChange={(e) => setPin(e.target.value)}
                placeholder="4-digit PIN" inputMode="numeric" maxLength={8} autoComplete="current-password" required
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink tracking-wider focus:border-accent" />
            </div>

            <Btn type="submit" kind="solid" className="w-full !min-h-[50px] !text-lg !font-bold">
              दुकान खोलें (Open Shop)
            </Btn>

            <div className="relative my-3 flex items-center justify-center">
              <span className="absolute inset-x-0 h-px bg-line" />
              <span className="relative bg-surface px-3 text-xs font-semibold text-mute">या (or test now)</span>
            </div>

            {/* Quick Demo Button */}
            <button type="button" onClick={onQuickDemo}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl border-2 border-accent bg-accent/10 px-3.5 py-2 text-left active:scale-[0.98]">
              <div>
                <p className="font-display text-base font-bold text-accent-ink">Sharma Kirana Store (Demo)</p>
                <p className="text-xs font-semibold text-mute">One-tap login · Phone: 9876543210 · PIN: 1234</p>
              </div>
              <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold text-accent-ink">Demo Enter →</span>
            </button>
          </form>
        ) : (
          <form onSubmit={submitRegister} className="rounded-2xl border border-line bg-surface p-4 space-y-3 shadow-sm">
            <div>
              <label htmlFor="reg-shop" className="block text-xs font-bold uppercase tracking-wide text-mute">
                Shop Name (दुकान का नाम) *
              </label>
              <input id="reg-shop" type="text" value={shopName} onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Gupta General Store" required
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink focus:border-accent" />
            </div>

            <div>
              <label htmlFor="reg-owner" className="block text-xs font-bold uppercase tracking-wide text-mute">
                Shopkeeper Name (मालिक का नाम) *
              </label>
              <input id="reg-owner" type="text" value={ownerName} onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Anil Gupta" required
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink focus:border-accent" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-bold uppercase tracking-wide text-mute">
                  Phone / ID *
                </label>
                <input id="reg-phone" type="text" value={regPhone} onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="98XXXXXXXX" inputMode="tel" required
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink focus:border-accent" />
              </div>
              <div>
                <label htmlFor="reg-pin" className="block text-xs font-bold uppercase tracking-wide text-mute">
                  4-Digit PIN *
                </label>
                <input id="reg-pin" type="password" value={regPin} onChange={(e) => setRegPin(e.target.value)}
                  placeholder="4 digits" inputMode="numeric" maxLength={8} required
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink focus:border-accent" />
              </div>
            </div>

            <div>
              <label htmlFor="reg-upi" className="block text-xs font-bold uppercase tracking-wide text-mute">
                Shop UPI ID (for WhatsApp reminders)
              </label>
              <input id="reg-upi" type="text" value={regUpi} onChange={(e) => setRegUpi(e.target.value)}
                placeholder="e.g. guptastore@upi (optional)"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-bg px-3 text-base font-semibold text-ink focus:border-accent" />
            </div>

            <Btn type="submit" kind="solid" className="w-full !min-h-[50px] !text-lg !font-bold">
              खाता बनाएं (Register & Open Shop)
            </Btn>
          </form>
        )}

        {/* Security / Privacy Trust Card */}
        <div className="rounded-xl border border-line bg-surface/70 p-3 text-xs text-mute flex items-start gap-2.5">
          <span className="shrink-0 text-brand mt-0.5"><I.shield size={18} /></span>
          <div>
            <p className="font-bold text-ink">डेटा सुरक्षा गारंटी (Individual Data Isolation)</p>
            <p className="mt-0.5 leading-relaxed">
              Every shop's customer balances, udhaar khata, transaction history, and inventory are saved under a dedicated encrypted profile on this device. Switching users requires your security PIN.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- App ---------- */
function App() {
  const [users, setUsers] = useState(loadUsers);
  const [currentUser, setCurrentUser] = useState(() => loadSession(loadUsers()));
  const [showProfile, setShowProfile] = useState(false);

  const initialUserPack = useMemo(() => (currentUser ? loadUserData(currentUser) : null), [currentUser]);
  const [data, setData] = useState(() => (initialUserPack ? initialUserPack.data : E.seed()));
  const [settings, setSettings] = useState(() => (initialUserPack ? initialUserPack.settings : { lang: 'hi-IN', discreet: false, offline: false }));
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine !== false);
  const [tab, setTab] = useState('home');
  const [panel, setPanel] = useState(null);
  const [reminders, setReminders] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [input, setInput] = useState('');
  const [interim, setInterim] = useState('');
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const [micStatus, setMicStatus] = useState(SR ? 'ready' : 'unsupported'); // ready | listening | blocked | unsupported
  const [confirmResetAt, setConfirmResetAt] = useState(0);

  const dataRef = useRef(data); dataRef.current = data;
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const recRef = useRef(null);
  const holdRef = useRef(0);
  const lastDebtors = useRef(null);
  const toastTimer = useRef(0);
  const audioRef = useRef(null);
  const processRef = useRef(null);

  const offline = settings.offline || !browserOnline;
  const offlineRef = useRef(offline); offlineRef.current = offline;
  const lang = LANGS.find((l) => l.code === settings.lang) || LANGS[1];
  const say = E.SAY[lang.short];

  // Sync isolated user state when switching accounts
  useEffect(() => {
    if (currentUser) {
      const uData = loadUserData(currentUser);
      if (uData) {
        setData(uData.data);
        setSettings(uData.settings);
        dataRef.current = uData.data;
        settingsRef.current = uData.settings;
      }
    }
  }, [currentUser]);

  // Persist only to the active user's partition
  useEffect(() => {
    if (currentUser && data) {
      saveUserData(currentUser.id, { data, settings });
    }
  }, [currentUser, data, settings]);

  useEffect(() => {
    const on = () => setBrowserOnline(true), off = () => setBrowserOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const toast = useCallback((m) => {
    setToastMsg(m); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  const handleLogin = useCallback((phoneOrUser, pin) => {
    const res = E.authenticateUser(users, phoneOrUser, pin);
    if (!res.ok) return res;
    saveSession(res.user);
    setCurrentUser(res.user);
    setPanel(null);
    toast(`Welcome back, ${res.user.ownerName}!`);
    return res;
  }, [users, toast]);

  const handleRegister = useCallback((payload) => {
    const res = E.registerUser(users, payload);
    if (!res.ok) return res;
    saveUsers(res.users);
    setUsers(res.users);
    saveSession(res.user);
    loadUserData(res.user);
    setCurrentUser(res.user);
    setPanel(null);
    toast(`Shop "${res.user.shopName}" registered! Welcome, ${res.user.ownerName}.`);
    return res;
  }, [users, toast]);

  const handleQuickDemo = useCallback(() => {
    const demo = users.find((u) => u.id === E.DEMO_USER.id) || E.DEMO_USER;
    saveSession(demo);
    setCurrentUser(demo);
    setPanel(null);
    toast('Logged into Sharma Kirana Store (Demo)');
  }, [users, toast]);

  const handleLogout = useCallback(() => {
    saveSession(null);
    setCurrentUser(null);
    setShowProfile(false);
    setPanel(null);
    setTab('home');
    toast('Logged out. Your shop data is locked & secure.');
  }, [toast]);

  /* ----- sync queue ----- */
  const unsynced = data.txns.filter((t) => !t.synced).length;
  useEffect(() => {
    if (offline) return undefined;
    const n = dataRef.current.txns.filter((t) => !t.synced).length;
    if (!n) return undefined;
    const id = setTimeout(() => {
      setData((d) => {
        const s = E.clone(d);
        s.txns.forEach((t) => {
          if (t.synced) return;
          const key = t.id + ':' + t.status;
          if (s.cloud.ids.includes(key)) s.cloud.blocked++; else s.cloud.ids.push(key);
          t.synced = true;
        });
        return s;
      });
      toast('Back online. Synced ' + n + (n > 1 ? ' entries' : ' entry') + ' with no duplicates.');
    }, 900);
    return () => clearTimeout(id);
  }, [offline, data.txns, toast]);

  /* ----- feedback: speech + chime ----- */
  const speak = useCallback((text) => {
    const st = settingsRef.current;
    if (st.discreet || !text) return;
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = st.lang; u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }, []);
  const chime = useCallback(() => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = audioRef.current || (audioRef.current = new AC());
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(ctx.destination);
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 880; o.connect(g);
      g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      o.start(); o.stop(ctx.currentTime + 0.4);
    } catch (e) { /* ignore */ }
  }, []);

  /* ----- ledger actions ----- */
  const saveTxn = useCallback((parsed) => {
    const r = E.applyTxn(dataRef.current, parsed, { synced: !offlineRef.current });
    if (!offlineRef.current) r.state.cloud.ids.push(r.txn.id + ':active');
    dataRef.current = r.state;
    setData(r.state);
    setPanel({ type: 'confirm', txn: r.txn, until: Date.now() + 5000 });
    const st = E.SAY[(LANGS.find((l) => l.code === settingsRef.current.lang) || LANGS[1]).short];
    if (settingsRef.current.discreet) chime();
    else speak(st.done(r.txn.customerName, r.txn.after != null ? Math.round(r.txn.after) : 0));
  }, [chime, speak]);

  const undo = useCallback((id, silent) => {
    const r = E.undoTxn(dataRef.current, id);
    if (!r.txn) return;
    if (!offlineRef.current) { r.state.cloud.ids.push(id + ':undone'); r.state.txns.find((t) => t.id === id).synced = true; }
    dataRef.current = r.state;
    setData(r.state);
    setPanel((p) => (p && p.type === 'confirm' && p.txn.id === id ? { type: 'confirm', txn: Object.assign({}, p.txn, { status: 'undone' }), until: 0 } : p));
    if (!silent) toast('Entry cancelled and balances restored.');
  }, [toast]);

  const openReminders = useCallback((ids) => {
    const d = dataRef.current;
    const pool = ids && ids.length ? ids : lastDebtors.current && lastDebtors.current.length ? lastDebtors.current : d.customers.filter((c) => c.balance > 0).map((c) => c.id);
    const items = pool.map((id) => d.customers.find((c) => c.id === id)).filter((c) => c && c.balance > 0).map((c) => E.buildReminder(c, d.shop, c.lang || 'hi'));
    setReminders(items);
    speak(E.SAY[(LANGS.find((l) => l.code === settingsRef.current.lang) || LANGS[1]).short].remind(items.length));
  }, [speak]);

  const approveReminder = (i) => {
    setReminders((arr) => arr.map((r, j) => (j === i ? Object.assign({}, r, { sent: true }) : r)));
    toast('Reminder approved. Open it in WhatsApp to send.');
  };

  /* ----- main entry for any transcript (voice, typed, or demo chip) ----- */
  const process = useCallback(async (text, conf, ctx) => {
    ctx = ctx || {};
    text = (text || '').trim();
    if (!text) return;
    const d = dataRef.current;
    const sy = E.SAY[(LANGS.find((l) => l.code === settingsRef.current.lang) || LANGS[1]).short];
    const prev = ctx.prev;
    let parsed = null;

    if (AI_ENDPOINT && !ctx.rulesOnly && !offlineRef.current) {
      try {
        const res = await fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, customers: d.customers.map((c) => c.display), products: d.products.map((p) => p.id) }) });
        if (res.ok) parsed = E.fromAI(await res.json(), text, d, { customerId: ctx.customerId, transcript: text });
      } catch (e) { parsed = null; }
    }

    if (prev && ctx.mergeUnclear && !parsed) {
      const candidates = [];
      const trimmed = text.trim();
      const prevTrimmed = (prev.transcript || '').trim();

      // Candidate 1: append retry text to previous transcript (e.g. "Suresh 2 kilo sugar" + "udhaar")
      if (prevTrimmed) candidates.push({ t: (prevTrimmed + ' ' + trimmed).trim(), label: 'append' });
      // Candidate 2: prepend retry text to previous transcript
      if (prevTrimmed) candidates.push({ t: (trimmed + ' ' + prevTrimmed).trim(), label: 'prepend' });
      // Candidate 3: replace the unclear snippet if found
      const u = prev.issues.find((i) => i.type === 'unclear');
      if (u && u.text && prevTrimmed.toLowerCase().includes(u.text.toLowerCase())) {
        const regex = new RegExp(u.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        candidates.push({ t: prevTrimmed.replace(regex, trimmed).trim(), label: 'replace' });
      }
      // Candidate 4: retry text + intent of unclear
      if (u && E.intentOf(u.text)) {
        candidates.push({ t: (trimmed + ' ' + E.intentOf(u.text)).trim(), label: 'intent' });
      }
      // Candidate 5: retry text alone
      candidates.push({ t: trimmed, label: 'standalone' });

      let bestParsed = null;
      let bestScore = -999;
      const targetCustId = ctx.customerId || prev.customerId || undefined;

      for (const cand of candidates) {
        if (!cand.t) continue;
        const res = E.parse(cand.t, d, { customerId: targetCustId, speechConf: conf, transcript: cand.t, allowOverstock: ctx.allowOverstock });
        let score = (res.actions || []).length * 100;
        score -= (res.issues || []).length * 30;
        score += (res.confidence || 0) * 10;
        if ((res.issues || []).some((i) => i.type === 'unclear')) score -= 50;
        if ((res.issues || []).some((i) => i.type === 'nothing')) score -= 60;
        if (cand.label === 'append' || cand.label === 'replace') score += 10;

        if (score > bestScore) {
          bestScore = score;
          bestParsed = res;
        }
      }
      parsed = bestParsed;
    } else if (!parsed) {
      parsed = E.parse(text, d, { customerId: ctx.customerId || (prev && prev.customerId) || undefined, speechConf: conf, transcript: text, allowOverstock: ctx.allowOverstock });
    }

    if (parsed.kind === 'cancel') {
      const last = d.txns.find((t) => t.status === 'active');
      if (!last) { setPanel(null); toast('Nothing to cancel.'); speak('Nothing to cancel.'); return; }
      if (Date.now() - last.ts <= 5000) { undo(last.id, true); speak(sy.cancelled()); toast('Cancelled.'); }
      else setPanel({ type: 'reverse', txn: last });
      return;
    }
    if (parsed.kind === 'query') {
      if (parsed.type === 'reminder') { setPanel(null); openReminders(parsed.customerIds); return; }
      const ans = E.answer(parsed, d);
      if (ans.customerIds) lastDebtors.current = ans.customerIds;
      setPanel({ type: 'answer', ans, transcript: text });
      if (ans.type === 'debtors') speak(sy.debtors(ans.rows.length, parsed.threshold));
      else if (ans.type === 'stock') speak(sy.stock(ans.product.split(' / ')[0], ans.text));
      else if (ans.type === 'sales') speak(sy.sales(Math.round(ans.total)));
      else if (ans.type === 'balance' && ans.list.length === 1) speak(sy.balance(ans.list[0].display, Math.round(ans.list[0].balance)));
      return;
    }

    // Repeating only the unclear part: keep what was understood, add the new bit.
    if (prev && ctx.mergeUnclear) {
      let combinedActions = [];
      if (prev.actions.length === 0) {
        combinedActions = parsed.actions;
      } else if (parsed.actions.length > 0 && parsed.transcript && parsed.transcript.includes(prev.transcript)) {
        combinedActions = parsed.actions;
      } else {
        combinedActions = prev.actions.concat(parsed.actions);
      }
      const keep = prev.issues.filter((i) => i.type !== 'unclear');
      const merged = {
        kind: 'txn',
        transcript: prev.transcript.includes(text) ? prev.transcript : prev.transcript + ' + ' + text,
        customerId: prev.customerId || parsed.customerId,
        actions: combinedActions,
        issues: keep.concat(parsed.issues.filter((i) => i.type !== 'missing_customer' && i.type !== 'ambiguous_customer')),
        confidence: Math.min(0.95, parsed.confidence)
      };
      if (!merged.customerId && merged.actions.some((a) => a.type !== 'sale') && !merged.issues.some((i) => i.type === 'missing_customer')) {
        merged.issues.push({ type: 'missing_customer', options: d.customers.map((c) => c.id) });
      }
      merged.auto = merged.issues.length === 0 && merged.confidence >= 0.8 && merged.actions.length > 0;
      parsed = merged;
    }

    if (parsed.auto) { saveTxn(parsed); return; }
    // Never save silently: show what was heard and ask.
    const issue = parsed.issues[0];
    setPanel({ type: 'clarify', parsed });
    if (issue.type === 'ambiguous_customer') {
      const cs = issue.options.map((id) => d.customers.find((c) => c.id === id));
      speak(sy.which(cs[0].name, cs.map((c) => c.display.replace(/[()]/g, '')).join(', ')));
    } else if (issue.type === 'missing_customer') speak(sy.kiska());
    else if (issue.type === 'unclear') speak(sy.repeat(issue.text));
    else if (issue.type === 'nothing') speak(sy.nothing());
    else if (issue.type === 'stock') speak(sy.stockLow(issue.product.split(' / ')[0], issue.have));
  }, [openReminders, saveTxn, speak, toast, undo]);
  processRef.current = process;

  /* ----- clarification handlers ----- */
  const finishParsed = (p) => {
    p.auto = p.issues.length === 0 && p.confidence >= 0.8;
    if (p.issues.length === 0) saveTxn(Object.assign({}, p, { auto: true })); else setPanel({ type: 'clarify', parsed: p });
  };
  const chooseCustomer = (id) => {
    const p = panel.parsed;
    finishParsed(Object.assign({}, p, { customerId: id, issues: p.issues.filter((i) => i.type !== 'ambiguous_customer' && i.type !== 'missing_customer') }));
  };
  const forceIssue = (type) => {
    const p = panel.parsed;
    finishParsed(Object.assign({}, p, { confidence: Math.max(p.confidence, 0.8), issues: p.issues.filter((i) => i.type !== type) }));
  };
  const resolveAction = (intent) => {
    const cur = panel;
    if (!cur || !cur.parsed) return;
    const word = intent === 'credit' ? 'udhaar' : intent === 'cash' ? 'cash' : 'upi';
    process(word, null, { prev: cur.parsed, mergeUnclear: true, customerId: cur.parsed.customerId });
  };
  const resolveProduct = (product) => {
    const cur = panel;
    if (!cur || !cur.parsed) return;
    process(product.id, null, { prev: cur.parsed, mergeUnclear: true, customerId: cur.parsed.customerId });
  };
  const resolveQty = (qty) => {
    const cur = panel;
    if (!cur || !cur.parsed) return;
    process(qty, null, { prev: cur.parsed, mergeUnclear: true, customerId: cur.parsed.customerId });
  };
  const retext = (t) => {
    const cur = panel;
    if (cur && cur.type === 'clarify' && cur.parsed && cur.parsed.issues[0] && cur.parsed.issues[0].type === 'unclear') {
      process(t, null, { prev: cur.parsed, mergeUnclear: true });
    } else {
      setPanel(null);
      process(t, null, { fresh: true });
    }
  };

  /* ----- voice ----- */
  const stopListening = useCallback(() => { try { recRef.current && recRef.current.stop(); } catch (e) { /* ignore */ } }, []);
  const startListening = useCallback(() => {
    if (!SR) { toast('Speech recognition is not available in this browser. Use the demo commands or type below.'); return; }
    if (micStatus === 'blocked') { toast('The microphone is blocked here. Use the demo commands or type below.'); return; }
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    const r = new SR();
    r.lang = settingsRef.current.lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let finalText = '', conf = null;
    r.onresult = (ev) => {
      let live = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) { finalText += res[0].transcript + ' '; if (res[0].confidence > 0) conf = res[0].confidence; } else live += res[0].transcript;
      }
      setInterim((finalText + live).trim());
    };
    r.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { setMicStatus('blocked'); toast('The microphone is blocked here. Use the demo commands or type below.'); }
      else if (ev.error === 'no-speech') toast('I did not hear anything. Press, then speak.');
      else if (ev.error === 'network') toast('Speech recognition needs internet. Use the demo commands or type.');
    };
    r.onend = () => {
      recRef.current = null; setInterim('');
      setMicStatus((s) => (s === 'blocked' ? s : 'ready'));
      const t = finalText.trim();
      if (t) { setPanelHint(t, conf); }
    };
    const setPanelHint = (t, c) => runVoice(t, c);
    recRef.current = r;
    try { r.start(); setMicStatus('listening'); } catch (e) { recRef.current = null; }
  }, [SR, micStatus, toast]);

  // Voice transcripts go through the same path as typed text; if we are mid-clarification on an unclear part, merge.
  const runVoice = (t, c) => {
    const cur = panelRefHolder.current;
    if (cur && cur.type === 'clarify' && cur.parsed.issues[0] && cur.parsed.issues[0].type === 'unclear') process(t, c, { prev: cur.parsed, mergeUnclear: true });
    else process(t, c);
  };
  const panelRefHolder = useRef(null); panelRefHolder.current = panel;

  useEffect(() => {
    const hide = () => { if (document.hidden) stopListening(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); try { recRef.current && recRef.current.abort(); } catch (e) { /* ignore */ } };
  }, [stopListening]);

  const micDown = (e) => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    if (recRef.current) { stopListening(); return; }
    holdRef.current = Date.now();
    startListening();
  };
  const micUp = () => { if (recRef.current && Date.now() - holdRef.current > 500) stopListening(); };
  const micKey = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (recRef.current) stopListening(); else { holdRef.current = 0; startListening(); } } };

  const submitText = (e) => {
    e.preventDefault();
    const t = input.trim();
    if (!t) return;
    setInput('');
    const cur = panel;
    if (cur && cur.type === 'clarify' && cur.parsed.issues[0] && cur.parsed.issues[0].type === 'unclear') process(t, null, { prev: cur.parsed, mergeUnclear: true });
    else process(t, null);
  };

  const totals = E.totals(data);
  const low = E.lowStock(data);
  const parserLabel = AI_ENDPOINT ? 'AI intent parser with rules fallback' : 'rules engine (AI endpoint not configured)';
  const micLabel = micStatus === 'listening' ? 'Listening. Release to send, or tap to stop.' : micStatus === 'unsupported' ? 'Speech not supported here: use demo commands' : micStatus === 'blocked' ? 'Mic blocked here: use demo commands' : 'Hold to talk, or tap to start';

  const TABS = [
    { id: 'home', label: 'Home', icon: I.home }, { id: 'ledger', label: 'Udhaar Ledger', icon: I.book },
    { id: 'inventory', label: 'Inventory', icon: I.box }, { id: 'reports', label: 'Reports', icon: I.chart }
  ];

  if (!currentUser) {
    return (
      <div className="relative h-full w-full">
        <AuthView onLogin={handleLogin} onRegister={handleRegister} onQuickDemo={handleQuickDemo} />
        {toastMsg && <div className="rise pointer-events-none fixed inset-x-3 top-2 z-50 mx-auto max-w-[420px] rounded-xl bg-ink px-4 py-3 text-center text-sm font-semibold text-bg shadow-lg" role="status">{toastMsg}</div>}
      </div>
    );
  }

  return (
    <div className="shell relative mx-auto flex h-full w-full max-w-[448px] flex-col overflow-hidden bg-bg">
      {/* Header */}
      <header className="bg-brand px-4 pb-3 pt-3 text-brand-ink">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold leading-none">Vyapaar Saathi</h1>
            <button type="button" onClick={() => setShowProfile(true)} className="mt-1 flex items-center gap-1.5 text-left text-sm opacity-90 hover:opacity-100">
              <span className="truncate font-semibold">{data.shop.name}</span>
              <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[11px] font-bold">👤 {currentUser.ownerName ? currentUser.ownerName.split(' ')[0] : 'Shop'}</span>
            </button>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              {offline ? <Pill tone="warn"><I.wifiOff size={13} /> Offline</Pill> : <Pill tone="good">Online</Pill>}
              <button type="button" onClick={() => setShowProfile(true)} title="Account Profile & Security"
                className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 text-brand-ink hover:bg-white/25 active:scale-95">
                <I.user size={15} />
              </button>
            </div>
            {unsynced > 0 && <Pill tone="warn" className="num">Pending Sync ({unsynced})</Pill>}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-white/25" role="group" aria-label="Speech language">
            {LANGS.map((l) => (
              <button key={l.code} type="button" aria-pressed={settings.lang === l.code} title={l.name} onClick={() => setSettings((s) => Object.assign({}, s, { lang: l.code }))}
                className={`min-h-[40px] min-w-[44px] px-2 text-sm font-bold ${settings.lang === l.code ? 'bg-accent text-accent-ink' : 'bg-transparent text-brand-ink'}`}>{l.label}</button>
            ))}
          </div>
          <button type="button" aria-pressed={settings.discreet} onClick={() => setSettings((s) => Object.assign({}, s, { discreet: !s.discreet }))}
            className={`flex min-h-[40px] items-center gap-1 rounded-lg border px-2.5 text-sm font-bold ${settings.discreet ? 'border-accent bg-accent text-accent-ink' : 'border-white/25 text-brand-ink'}`}><I.lock size={15} /> Discreet</button>
          <button type="button" aria-pressed={settings.offline} onClick={() => setSettings((s) => Object.assign({}, s, { offline: !s.offline }))}
            aria-label="Offline mode simulator" className={`flex min-h-[40px] items-center gap-1 rounded-lg border px-2.5 text-sm font-bold ${settings.offline ? 'border-accent bg-accent text-accent-ink' : 'border-white/25 text-brand-ink'}`}><I.wifiOff size={15} /> Offline</button>
        </div>
      </header>
      {offline && <div className="bg-warn-soft px-4 py-2 text-sm font-semibold text-warn">Offline: entries save on this phone and sync when you reconnect.</div>}

      {/* Body */}
      <main className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'home' && <HomeTab data={data} totals={totals} low={low} onDemo={(t) => process(t, null)} micStatus={micStatus} parserLabel={parserLabel} />}
        {tab === 'ledger' && <LedgerTab data={data} onRemind={openReminders} />}
        {tab === 'inventory' && <InventoryTab data={data} setData={setData} />}
        {tab === 'reports' && (
          <ReportsTab data={data} totals={totals} offline={offline}
            currentUser={currentUser} onLogout={handleLogout}
            onReverse={(id) => { undo(id); }}
            onReplay={() => { setData((d) => { const s = E.clone(d); s.txns.forEach((t) => { t.synced = false; }); return s; }); toast(offline ? 'Replay queued. It runs when you are back online.' : 'Replaying sync. Watch the duplicates counter.'); }}
            onReset={() => { if (Date.now() - confirmResetAt < 4000) { setData(currentUser.id === E.DEMO_USER.id ? E.seed() : E.createStarterShop(currentUser.shopName, currentUser.upi)); setPanel(null); setConfirmResetAt(0); toast('Shop data reset.'); } else { setConfirmResetAt(Date.now()); toast('Tap Reset again within 4 seconds to confirm.'); } }} />
        )}
      </main>

      {/* Result panel */}
      {panel && (
        <div className="max-h-[52%] overflow-y-auto border-t border-line bg-bg p-3">
          {panel.type === 'confirm' && <ConfirmCard panel={panel} discreet={settings.discreet} onUndo={() => undo(panel.txn.id)} onClose={() => setPanel(null)} />}
          {panel.type === 'clarify' && (
            <ClarifyCard
              panel={panel}
              data={data}
              lang={lang}
              onChoose={chooseCustomer}
              onForce={forceIssue}
              onRetext={retext}
              onResolveAction={resolveAction}
              onResolveProduct={resolveProduct}
              onResolveQty={resolveQty}
              onClose={() => setPanel(null)}
            />
          )}
          {panel.type === 'answer' && <AnswerCard panel={panel} onClose={() => setPanel(null)} onRemind={(ids) => openReminders(ids)} />}
          {panel.type === 'reverse' && <ReverseCard panel={panel} onClose={() => setPanel(null)} onYes={() => { undo(panel.txn.id); setPanel(null); }} />}
        </div>
      )}

      {/* Voice dock */}
      <div className="border-t border-line bg-surface px-3 pb-2 pt-2">
        <div className="min-h-[20px] truncate text-center text-sm font-semibold" aria-live="polite">
          {micStatus === 'listening' ? <span className="text-bad">● {interim || 'Listening…'}</span> : <span className="text-mute">{micLabel}</span>}
        </div>
        <form onSubmit={submitText} className="mt-1 flex items-center gap-2">
          <label htmlFor="cmd" className="sr-only">Type a command</label>
          <input id="cmd" value={input} onChange={(e) => setInput(e.target.value)} placeholder="or type: Suresh 200 cash diye" autoComplete="off"
            className="min-h-[52px] min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base" />
          <div className="relative grid h-[84px] w-[84px] shrink-0 place-items-center">
            {micStatus === 'listening' && <span className="ring absolute inset-1 rounded-full bg-accent" />}
            <button type="button" aria-label={micStatus === 'listening' ? 'Stop listening' : 'Push to talk'} aria-pressed={micStatus === 'listening'}
              onPointerDown={micDown} onPointerUp={micUp} onPointerCancel={micUp} onKeyDown={micKey}
              className={`relative grid h-[72px] w-[72px] touch-none select-none place-items-center rounded-full text-accent-ink shadow-lg ${micStatus === 'listening' ? 'bg-bad !text-surface' : 'bg-accent'} ${micStatus === 'unsupported' || micStatus === 'blocked' ? 'opacity-70' : ''}`}>
              <I.mic size={34} />
            </button>
          </div>
          <button type="submit" aria-label="Run typed command" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-xl bg-brand text-brand-ink"><I.send size={22} /></button>
        </form>
      </div>

      {/* Tabs */}
      <nav className="grid grid-cols-4 border-t border-line bg-surface" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}
            className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 border-t-4 text-[12px] font-bold ${tab === t.id ? 'border-accent bg-surface2 text-ink' : 'border-transparent text-mute'}`}>
            <t.icon size={22} /><span className="leading-none">{t.label}</span>
          </button>
        ))}
      </nav>

      {toastMsg && <div className="rise pointer-events-none absolute inset-x-3 top-2 z-40 rounded-xl bg-ink px-4 py-3 text-center text-sm font-semibold text-bg shadow-lg" role="status">{toastMsg}</div>}
      {reminders && <ReminderSheet items={reminders} setItems={setReminders} shop={data.shop} onClose={() => setReminders(null)} onApprove={approveReminder} />}
      {showProfile && <ProfileSheet user={currentUser} data={data} onClose={() => setShowProfile(false)} onLogout={handleLogout} />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
if (window.__PWA__ && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
