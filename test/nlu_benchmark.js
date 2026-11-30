const E = require('../src/engine.js');
const S = () => E.seed();

const benchmarkBattery = [
  // ==========================================
  // CATEGORY 1: English Payments & Transactions
  // ==========================================
  { id: 'EN-01', input: 'Suresh gave 500 cash', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'EN-02', input: 'Suresh paid 1000 UPI', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 1000, auto: true },
  { id: 'EN-03', input: 'Ramesh dairy 500 cash', expectKind: 'txn', cust: 'c1', method: 'cash', amount: 500, auto: true },
  { id: 'EN-04', input: 'Ramesh electrician 300 upi', expectKind: 'txn', cust: 'c2', method: 'upi', amount: 300, auto: true },
  { id: 'EN-05', input: 'Suresh 1200 rupees cash', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 1200, auto: true },
  { id: 'EN-06', input: 'Ramesh 200 cash', expectKind: 'txn', issue: 'ambiguous_customer', auto: false },

  // ==========================================
  // CATEGORY 2: Hinglish & Hindi Phrasing
  // ==========================================
  { id: 'HI-01', input: 'Suresh ne 500 cash diye', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'HI-02', input: 'Ramesh dairy ne 1000 rupaye UPI kiya', expectKind: 'txn', cust: 'c1', method: 'upi', amount: 1000, auto: true },
  { id: 'HI-03', input: 'Lakshmi aadha kilo cheeni udhaar likh lo', expectKind: 'txn', cust: 'c4', prod: 'sugar', qty: 0.5, amount: 22.5, auto: true },
  { id: 'HI-04', input: 'Suresh 2 kilo sugar udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, amount: 90, auto: true },
  { id: 'HI-05', input: 'Lakshmi 1 paav tur dal udhaar likh lo', expectKind: 'txn', cust: 'c4', prod: 'dal', qty: 0.25, amount: 40, auto: true },
  { id: 'HI-06', input: 'Suresh 2 peti tel udhaar', expectKind: 'txn', cust: 'c3', prod: 'oil', qty: 20, amount: 2800, auto: true },
  { id: 'HI-07', input: 'Lakshmi ne paanch sau cash diye', expectKind: 'txn', cust: 'c4', method: 'cash', amount: 500, auto: true },
  { id: 'HI-08', input: 'Suresh ne ek hazaar UPI kiya', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 1000, auto: true },
  { id: 'HI-09', input: 'Suresh do kilo cheeni udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, amount: 90, auto: true },
  { id: 'HI-10', input: 'Lakshmi 3 packet doodh udhaar', expectKind: 'txn', cust: 'c4', prod: 'milk', qty: 3, amount: 90, auto: true },

  // ==========================================
  // CATEGORY 3: Tenglish & Telugu Phrasing
  // ==========================================
  { id: 'TE-01', input: 'Suresh 500 UPI chesadu', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 500, auto: true },
  { id: 'TE-02', input: 'Suresh 500 cash ichadu', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'TE-03', input: 'Suresh 1 bori biyyam credit lo raayi', expectKind: 'txn', cust: 'c3', prod: 'rice', qty: 25, amount: 1250, auto: true },
  { id: 'TE-04', input: 'Lakshmi Garu 2 packet paalu appu', expectKind: 'txn', cust: 'c4', prod: 'milk', qty: 2, amount: 60, auto: true },
  { id: 'TE-05', input: 'Suresh rendu kilo cheeni udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, amount: 90, auto: true },

  // ==========================================
  // CATEGORY 4: Native Scripts (Devanagari & Telugu)
  // ==========================================
  { id: 'SC-01', input: 'सुरेश ने 500 कैश दिए', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'SC-02', input: 'रमेश डेयरी ने 500 यूपीआई किया', expectKind: 'txn', cust: 'c1', method: 'upi', amount: 500, auto: true },
  { id: 'SC-03', input: 'లక్ష్మి 2 కిలో చక్కెర అప్పు', expectKind: 'txn', cust: 'c4', prod: 'sugar', qty: 2, amount: 90, auto: true },
  { id: 'SC-04', input: 'రమేష్ డైరీ 500 నగదు', expectKind: 'txn', cust: 'c1', method: 'cash', amount: 500, auto: true },

  // ==========================================
  // CATEGORY 5: Multi-intent Compound Sentences
  // ==========================================
  { id: 'CP-01', input: 'Ramesh dairy ne 200 cash diye, 300 UPI kiya, aur 2 kilo cheeni udhaar likh lo.', expectKind: 'txn', cust: 'c1', actionCount: 3, auto: true },
  { id: 'CP-02', input: 'Suresh 500 UPI chesadu, 1 bori biyyam credit lo raayi', expectKind: 'txn', cust: 'c3', actionCount: 2, auto: true },
  { id: 'CP-03', input: 'Lakshmi Garu aadha kilo cheeni aur 1 paav tur dal udhaar', expectKind: 'txn', cust: 'c4', actionCount: 2, auto: true },
  { id: 'CP-04', input: 'Ramesh ne 200 cash diye, 300 UPI kiya, aur 2 kilo cheeni udhaar likh lo.', expectKind: 'txn', issue: 'ambiguous_customer', auto: false },

  // ==========================================
  // CATEGORY 6: Queries (Voice Search & BI)
  // ==========================================
  { id: 'QR-01', input: 'Who owes me more than 1,000 rupees?', expectKind: 'query', qType: 'debtors', threshold: 1000 },
  { id: 'QR-02', input: 'How much sugar is left?', expectKind: 'query', qType: 'stock', prod: 'sugar' },
  { id: 'QR-03', input: "Show today's sales", expectKind: 'query', qType: 'sales' },
  { id: 'QR-04', input: 'Send payment reminders to these customers', expectKind: 'query', qType: 'reminder' },
  { id: 'QR-05', input: 'kaun kaun ka udhaar baaki hai', expectKind: 'query', qType: 'debtors' },
  { id: 'QR-06', input: 'sugar kitna bacha hai', expectKind: 'query', qType: 'stock', prod: 'sugar' },
  { id: 'QR-07', input: 'Suresh ka kitna baaki hai', expectKind: 'query', qType: 'balance' },
  { id: 'QR-08', input: 'aaj ki bikri dikhao', expectKind: 'query', qType: 'sales' },
  { id: 'QR-09', input: 'show low stock', expectKind: 'query', qType: 'lowstock' },

  // ==========================================
  // CATEGORY 7: Cancel & Reversal Commands
  // ==========================================
  { id: 'CN-01', input: 'Cancel', expectKind: 'cancel' },
  { id: 'CN-02', input: 'Galti', expectKind: 'cancel' },
  { id: 'CN-03', input: 'galti ho gayi', expectKind: 'cancel' },
  { id: 'CN-04', input: 'undo', expectKind: 'cancel' },
  { id: 'CN-05', input: 'ruko', expectKind: 'cancel' },
  { id: 'CN-06', input: 'thappu', expectKind: 'cancel' },

  // ==========================================
  // CATEGORY 8: Walk-in Sale Without Customer
  // ==========================================
  { id: 'SL-01', input: '3 packet doodh cash becha', expectKind: 'txn', actionTypes: ['sale'], method: 'cash', prod: 'milk', qty: 3, auto: true },
  { id: 'SL-02', input: '1 kilo sugar cash becha', expectKind: 'txn', actionTypes: ['sale'], method: 'cash', prod: 'sugar', qty: 1, auto: true },

  // ==========================================
  // CATEGORY 9: Safety, Guardrails & Unclear Input
  // ==========================================
  { id: 'SF-01', input: '500 cash diye', expectKind: 'txn', issue: 'missing_customer', auto: false },
  { id: 'SF-02', input: 'Suresh ke naam 2 kilo kuch udhaar likh lo', expectKind: 'txn', issue: 'unclear', auto: false },
  { id: 'SF-03', input: 'Suresh 2 sugar', expectKind: 'txn', issue: 'unclear', auto: false },
  { id: 'SF-04', input: 'Suresh 3 kilo doodh udhaar', expectKind: 'txn', issue: 'unit', auto: false },
  { id: 'SF-05', input: 'Lakshmi 25 packet doodh udhaar', expectKind: 'txn', issue: 'stock', auto: false },
  { id: 'SF-06', input: 'blah blah something', expectKind: 'txn', issue: 'nothing', auto: false },
  { id: 'SF-07', input: 'namaste bhaiya good morning', expectKind: 'txn', issue: 'nothing', auto: false },

  // ==========================================
  // CATEGORY 10: Word Order Inversions
  // ==========================================
  { id: 'WO-01', input: '2 kilo cheeni Suresh udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'WO-02', input: 'udhaar likh do Suresh 2 kilo cheeni', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'WO-03', input: 'cash 500 Suresh diye', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },

  // ==========================================
  // CATEGORY 11: Complex Colloquial & App Aliases
  // ==========================================
  { id: 'CL-01', input: 'Suresh ne Google Pay se 500 bheje', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 500, auto: true },
  { id: 'CL-02', input: 'Suresh ne PhonePe kiya 300 rupaye', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 300, auto: true },
  { id: 'CL-03', input: 'Suresh ne Paytm se 400 online transfer kiya', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 400, auto: true },
  { id: 'CL-04', input: 'Lakshmi Garu 500 nakad diye', expectKind: 'txn', cust: 'c4', method: 'cash', amount: 500, auto: true },
  { id: 'CL-05', input: 'Suresh do sau cash diye', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 200, auto: true },
  { id: 'CL-06', input: 'Suresh teen sau UPI kiya', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 300, auto: true },
  { id: 'CL-07', input: 'Suresh two hundred cash', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 200, auto: true },
  { id: 'CL-08', input: 'Suresh five hundred upi', expectKind: 'txn', cust: 'c3', method: 'upi', amount: 500, auto: true },
  { id: 'CL-09', input: 'Suresh ke khata me 200 udhaar likho', expectKind: 'txn', cust: 'c3', actionTypes: ['credit_amount'], amount: 200, auto: true },
  { id: 'CL-10', input: 'Suresh ke account me 500 credit add kar do', expectKind: 'txn', cust: 'c3', actionTypes: ['credit_amount'], amount: 500, auto: true },

  // ==========================================
  // CATEGORY 12: Product & Unit Variants
  // ==========================================
  { id: 'PV-01', input: 'Suresh 5 kg sugar udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 5, amount: 225, auto: true },
  { id: 'PV-02', input: 'Suresh sugar 5 kg udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 5, amount: 225, auto: true },
  { id: 'PV-03', input: 'Suresh 500 gram sugar udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 0.5, amount: 22.5, auto: true },
  { id: 'PV-04', input: 'Suresh 1000 gm rice udhaar', expectKind: 'txn', cust: 'c3', prod: 'rice', qty: 1, auto: true },
  { id: 'PV-05', input: 'Suresh 2 litre cooking oil cash becha', expectKind: 'txn', cust: 'c3', prod: 'oil', qty: 2, auto: true },
  { id: 'PV-06', input: 'Suresh 1 packet milk udhaar', expectKind: 'txn', cust: 'c3', prod: 'milk', qty: 1, amount: 30, auto: true },

  // ==========================================
  // CATEGORY 13: Query Variations
  // ==========================================
  { id: 'QV-01', input: 'Who owes money?', expectKind: 'query', qType: 'debtors' },
  { id: 'QV-02', input: 'kiska baaki baaki hai', expectKind: 'query', qType: 'debtors' },
  { id: 'QV-03', input: 'rice kitna bacha hai', expectKind: 'query', qType: 'stock', prod: 'rice' },
  { id: 'QV-04', input: 'oil kitna bacha hai', expectKind: 'query', qType: 'stock', prod: 'oil' },
  { id: 'QV-05', input: 'today collection kitna hai', expectKind: 'query', qType: 'sales' },
  { id: 'QV-06', input: 'kam stock dikhao', expectKind: 'query', qType: 'lowstock' },
  { id: 'QV-07', input: 'send whatsapp reminder to Suresh', expectKind: 'query', qType: 'reminder' },

  // ==========================================
  // CATEGORY 14: Colloquial Kirana Phrasing & Common Verbs
  // ==========================================
  { id: 'GM-01', input: 'Suresh ko 2 kilo cheeni de diya', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'GM-02', input: 'Suresh ne 500 diya', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'GM-03', input: 'Suresh se 500 mila', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'GM-04', input: 'Suresh 2 kilo sugar le gaya', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'GM-05', input: 'Suresh 500 payment', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'GM-06', input: 'Suresh 500 cash bheja', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'GM-07', input: 'Ramesh dairy 1 peti oil udhaar', expectKind: 'txn', cust: 'c1', prod: 'oil', qty: 10, auto: true },
  { id: 'GM-08', input: 'Lakshmi garu 2 kg tur dal le gaye', expectKind: 'txn', cust: 'c4', prod: 'dal', qty: 2, auto: true },
  { id: 'GM-09', input: 'Suresh 2 packet dudhh cash', expectKind: 'txn', cust: 'c3', prod: 'milk', qty: 2, auto: true },
  { id: 'GM-10', input: 'Ramesh electrician ko 300 udhaar me', expectKind: 'txn', cust: 'c2', amount: 300, auto: true },
  { id: 'GM-11', input: 'సురేష్ కి 2 కిలో చక్కెర ఇచ్చాను', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'GM-12', input: 'సురేష్ నుండి 500 వచ్చింది', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'GM-13', input: 'सुरेश को २ किलो चीनी दे दिया', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'GM-14', input: 'सुरेश ने 500 रुपये दिए', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'GM-15', input: 'सुरेश से 500 मिले', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },

  // ==========================================
  // CATEGORY 15: Typo Tolerance & Fuzzy Matches
  // ==========================================
  { id: 'TP-01', input: 'Suresh 2 kilo suagr udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'TP-02', input: 'Suresh 1 kilo cheni udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 1, auto: true },
  { id: 'TP-03', input: 'Suresh 2 packet dhoodh cash', expectKind: 'txn', cust: 'c3', prod: 'milk', qty: 2, auto: true },
  { id: 'TP-04', input: 'Suresh 1 peti tail cash', expectKind: 'txn', cust: 'c3', prod: 'oil', qty: 10, auto: true },
  { id: 'TP-05', input: 'Suresh 2 kg tuvar udhaar', expectKind: 'txn', cust: 'c3', prod: 'dal', qty: 2, auto: true },

  // ==========================================
  // CATEGORY 16: Multi-turn Retry Flows
  // ==========================================
  { id: 'RT-01', initial: 'Suresh 2 kilo sugar', retry: 'udhaar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'RT-02', initial: 'Suresh 500', retry: 'diya', expectKind: 'txn', cust: 'c3', method: 'cash', amount: 500, auto: true },
  { id: 'RT-03', initial: 'Suresh 2 kilo udhaar', retry: 'sugar', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'RT-04', initial: 'Suresh sugar udhaar', retry: '2 kilo', expectKind: 'txn', cust: 'c3', prod: 'sugar', qty: 2, auto: true },
  { id: 'RT-05', initial: 'Suresh 500', retry: 'udhaar', expectKind: 'txn', cust: 'c3', amount: 500, auto: true }
];

function simulateRetryFlow(initialText, retryText, s) {
  const prev = E.parse(initialText, s);
  const candidates = [];
  const trimmed = retryText.trim();
  const prevTrimmed = (prev.transcript || '').trim();

  if (prevTrimmed) candidates.push({ t: (prevTrimmed + ' ' + trimmed).trim(), label: 'append' });
  if (prevTrimmed) candidates.push({ t: (trimmed + ' ' + prevTrimmed).trim(), label: 'prepend' });
  const u = prev.issues && prev.issues.find((i) => i.type === 'unclear');
  if (u && u.text && prevTrimmed.toLowerCase().includes(u.text.toLowerCase())) {
    const regex = new RegExp(u.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    candidates.push({ t: prevTrimmed.replace(regex, trimmed).trim(), label: 'replace' });
  }
  if (u && E.intentOf(u.text)) {
    candidates.push({ t: (trimmed + ' ' + E.intentOf(u.text)).trim(), label: 'intent' });
  }
  candidates.push({ t: trimmed, label: 'standalone' });

  let bestParsed = null;
  let bestScore = -999;
  for (const cand of candidates) {
    if (!cand.t) continue;
    const res = E.parse(cand.t, s, { customerId: prev.customerId, transcript: cand.t });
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

  let combinedActions = [];
  if (prev.actions.length === 0) combinedActions = bestParsed.actions;
  else if (bestParsed.actions.length > 0 && bestParsed.transcript && bestParsed.transcript.includes(prev.transcript)) combinedActions = bestParsed.actions;
  else combinedActions = prev.actions.concat(bestParsed.actions);

  const keep = (prev.issues || []).filter((i) => i.type !== 'unclear');
  const merged = {
    kind: 'txn',
    transcript: prev.transcript + ' + ' + retryText,
    customerId: prev.customerId || bestParsed.customerId,
    actions: combinedActions,
    issues: keep.concat((bestParsed.issues || []).filter((i) => i.type !== 'missing_customer' && i.type !== 'ambiguous_customer')),
    confidence: Math.min(0.95, bestParsed.confidence)
  };
  merged.auto = merged.issues.length === 0 && merged.confidence >= 0.8 && merged.actions.length > 0;
  return merged;
}

let total = benchmarkBattery.length;
let passed = 0;
let failed = 0;
const categoryStats = {};
const failureDetails = [];

benchmarkBattery.forEach((tc) => {
  const cat = tc.id.split('-')[0];
  if (!categoryStats[cat]) categoryStats[cat] = { total: 0, passed: 0, failed: 0 };
  categoryStats[cat].total++;

  const s = S();
  const res = tc.retry ? simulateRetryFlow(tc.initial, tc.retry, s) : E.parse(tc.input, s);

  let ok = true;
  const reasons = [];

  if (tc.expectKind && res.kind !== tc.expectKind) {
    ok = false;
    reasons.push(`kind: expected '${tc.expectKind}' but got '${res.kind}'`);
  }
  if (tc.cust && res.customerId !== tc.cust) {
    ok = false;
    reasons.push(`customerId: expected '${tc.cust}' but got '${res.customerId}'`);
  }
  if (tc.issue) {
    const hasIssue = res.issues && res.issues.some((i) => i.type === tc.issue);
    if (!hasIssue) {
      ok = false;
      reasons.push(`issue: expected '${tc.issue}' in ${JSON.stringify(res.issues ? res.issues.map((i) => i.type) : [])}`);
    }
  }
  if (tc.auto !== undefined && res.auto !== tc.auto) {
    ok = false;
    reasons.push(`auto: expected ${tc.auto} but got ${res.auto}`);
  }
  if (tc.amount) {
    const hasAmount = res.actions && res.actions.some((a) => a.amount === tc.amount);
    if (!hasAmount) {
      ok = false;
      reasons.push(`amount: expected ${tc.amount} in ${JSON.stringify(res.actions ? res.actions.map((a) => a.amount) : [])}`);
    }
  }
  if (tc.qty) {
    const hasQty = res.actions && res.actions.some((a) => a.qtyBase === tc.qty);
    if (!hasQty) {
      ok = false;
      reasons.push(`qtyBase: expected ${tc.qty} in ${JSON.stringify(res.actions ? res.actions.map((a) => a.qtyBase) : [])}`);
    }
  }
  if (tc.prod) {
    const hasProd = res.actions && res.actions.some((a) => a.productId === tc.prod);
    if (!hasProd && res.productId !== tc.prod) {
      ok = false;
      reasons.push(`productId: expected '${tc.prod}'`);
    }
  }
  if (tc.method) {
    const hasMethod = res.actions && res.actions.some((a) => a.method === tc.method);
    if (!hasMethod) {
      ok = false;
      reasons.push(`method: expected '${tc.method}' in ${JSON.stringify(res.actions ? res.actions.map((a) => a.method) : [])}`);
    }
  }
  if (tc.actionCount) {
    if (!res.actions || res.actions.length !== tc.actionCount) {
      ok = false;
      reasons.push(`actionCount: expected ${tc.actionCount} but got ${res.actions ? res.actions.length : 0}`);
    }
  }
  if (tc.actionTypes) {
    const types = res.actions ? res.actions.map((a) => a.type) : [];
    const match = JSON.stringify(types) === JSON.stringify(tc.actionTypes);
    if (!match) {
      ok = false;
      reasons.push(`actionTypes: expected ${JSON.stringify(tc.actionTypes)} but got ${JSON.stringify(types)}`);
    }
  }
  if (tc.qType && res.type !== tc.qType) {
    ok = false;
    reasons.push(`qType: expected '${tc.qType}' but got '${res.type}'`);
  }
  if (tc.threshold && res.threshold !== tc.threshold) {
    ok = false;
    reasons.push(`threshold: expected ${tc.threshold} but got ${res.threshold}`);
  }

  if (ok) {
    passed++;
    categoryStats[cat].passed++;
  } else {
    failed++;
    categoryStats[cat].failed++;
    failureDetails.push({ id: tc.id, input: tc.input || (tc.initial + ' -> ' + tc.retry), reasons });
  }
});

const accuracyRate = ((passed / total) * 100).toFixed(2);
console.log('====================================================');
console.log(`NLU ACCURACY BENCHMARK RESULTS: ${passed}/${total} (${accuracyRate}%)`);
console.log('====================================================');

console.log('\n--- Category Breakdown ---');
for (const [cat, stat] of Object.entries(categoryStats)) {
  const pct = ((stat.passed / stat.total) * 100).toFixed(1);
  console.log(`  [${cat}] ${stat.passed}/${stat.total} (${pct}%)`);
}

if (failureDetails.length) {
  console.log('\n--- Failure Analysis & Edge Cases ---');
  failureDetails.forEach((f) => {
    console.log(`  ❌ ${f.id}: "${f.input}"`);
    f.reasons.forEach((r) => console.log(`      -> ${r}`));
  });
} else {
  console.log('\nAll benchmark cases passed cleanly!');
}
