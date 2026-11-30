/* Vyapaar Saathi engine: deterministic multilingual intent parser + ledger logic.
   Pure functions, no DOM. Works in browser (global `Engine`) and Node (module.exports). */
(function (root) {
  'use strict';

  /* ---------- Lexicon ---------- */
  const DEV_DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
  const TEL_DIGITS = { '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4', '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9' };

  // Devanagari / Telugu script words that browsers return from hi-IN / te-IN recognition, mapped to Latin tokens.
  const SCRIPT_MAP = [
    ['आधा किलो', ' aadha kilo '], ['आधा', ' aadha '],
    ['रमेश', ' ramesh '], ['सुरेश', ' suresh '], ['लक्ष्मी', ' lakshmi '], ['लक्ष्मि', ' lakshmi '],
    ['चीनी', ' cheeni '], ['शक्कर', ' cheeni '], ['नकद', ' cash '], ['कैश', ' cash '],
    ['उधार', ' udhaar '], ['यूपीआई', ' upi '], ['यू पी आई', ' upi '], ['किलो', ' kilo '],
    ['दूध', ' doodh '], ['चावल', ' chawal '], ['तेल', ' tel '], ['दाल', ' dal '],
    ['बोरी', ' bori '], ['पेटी', ' peti '], ['पाव', ' paav '], ['गलती', ' galti '], ['रद्द', ' cancel '],
    ['लिख', ' likh '], ['रुपये', ' rupees '], ['रुपए', ' rupees '], ['डेयरी', ' dairy '],
    ['इलेक्ट्रीशियन', ' electrician '], ['दिया', ' diya '], ['दिए', ' diye '], ['दिये', ' diye '],
    ['लिया', ' liya '], ['लिये', ' liye '], ['खाता', ' khata '], ['खाते', ' khata '],
    ['मिला', ' mila '], ['मिले', ' mile '],
    ['जमा', ' jama '], ['पेमेंट', ' payment '], ['भुगतान', ' payment '], ['बेचा', ' becha '], ['पैकेट', ' packet '],
    ['कितना', ' kitna '],
    ['कितनी', ' kitna '], ['कौन', ' kaun '], ['दिखाओ', ' dikhao '], ['बिक्री', ' bikri '],
    ['आज', ' aaj '], ['बाकी', ' baaki '], ['भेजो', ' bhejo '], ['याद', ' yaad '], ['रिमाइंडर', ' reminder '],
    ['రమేష్', ' ramesh '], ['రమేశ్', ' ramesh '], ['సురేష్', ' suresh '], ['సురేశ్', ' suresh '],
    ['లక్ష్మి', ' lakshmi '], ['చక్కెర', ' cheeni '], ['పంచదార', ' cheeni '], ['బియ్యం', ' biyyam '],
    ['పాలు', ' paalu '], ['నూనె', ' nune '], ['కందిపప్పు', ' dal '], ['పప్పు', ' dal '],
    ['నగదు', ' cash '], ['క్యాష్', ' cash '], ['యూపీఐ', ' upi '], ['అప్పు', ' udhaar '],
    ['క్రెడిట్', ' credit '], ['కిలో', ' kilo '], ['బస్తా', ' bori '], ['పేటి', ' peti '],
    ['రాయి', ' raayi '], ['రాయండి', ' raayi '], ['రాసాడు', ' raayi '],
    ['ఇచ్చాను', ' ichadu '], ['ఇచ్చాడు', ' ichadu '], ['ఇచ్చారు', ' ichadu '], ['ఇచ్చింది', ' ichadu '],
    ['తీసుకున్నాడు', ' teeskunnadu '], ['తీసుకెళ్లాడు', ' teeskelladu '],
    ['చెల్లించాడు', ' paid '], ['చెల్లించారు', ' paid '], ['ప్యాకెట్', ' packet '],
    ['వచ్చింది', ' received '], ['వచ్చాయి', ' received '], ['నుండి', ' '], ['నుంచి', ' '],
    ['వద్దు', ' cancel '], ['తప్పు', ' galti '], ['రూపాయలు', ' rupees '],
    ['డైరీ', ' dairy '], ['డైరీవాలా', ' dairy '], ['ఎలక్ట్రీషియన్', ' electrician '],
    ['ఎంత', ' enta '], ['ఎవరు', ' evaru '], ['ఎవరికి', ' evariki '], ['ఎవరి', ' evari '],
    ['చూపించు', ' chupinchu '], ['అమ్మకాలు', ' ammakalu '], ['ఖాతా', ' khata '],
    ['ఈ రోజు', ' today '], ['రిమైండర్', ' reminder ']
  ];

  const PRODUCT_ALIASES = {
    sugar: ['sugar', 'cheeni', 'chini', 'chinni', 'cheni', 'suagr', 'suger', 'shakkar', 'sakkar', 'shakar', 'panchadara', 'pancadara'],
    rice: ['rice', 'biyyam', 'biyam', 'biyyamu', 'chawal', 'chaval', 'chaawal', 'chawla', 'arisi'],
    milk: ['milk', 'doodh', 'dudh', 'dudhh', 'dhoodh', 'paalu', 'palu', 'paal'],
    oil: ['oil', 'oils', 'tel', 'tail', 'nune', 'noone'],
    dal: ['dal', 'daal', 'dhal', 'dall', 'toor', 'tur', 'tuvar', 'kandipappu', 'pappu', 'arhar']
  };

  const NUM_UNITS = {
    ek: 1, one: 1, okati: 1, do: 2, two: 2, rendu: 2, teen: 3, three: 3, moodu: 3, mudu: 3,
    char: 4, chaar: 4, four: 4, nalugu: 4, naalugu: 4, paanch: 5, panch: 5, five: 5, aidu: 5,
    chhe: 6, chhah: 6, six: 6, aaru: 6, saat: 7, seven: 7, edu: 7, aath: 8, eight: 8, enimidi: 8,
    nau: 9, nine: 9, tommidi: 9, das: 10, ten: 10, padi: 10
  };
  const NUM_TENS = { bees: 20, twenty: 20, tees: 30, thirty: 30, chalis: 40, forty: 40, pachas: 50, pachaas: 50, fifty: 50 };
  const NUM_MULT = { sau: 100, hundred: 100, nooru: 100, hazaar: 1000, hazar: 1000, thousand: 1000, veyyi: 1000 };
  const NUM_HALF = { dedh: 1.5, dhai: 2.5, aadha: 0.5, adha: 0.5, half: 0.5, quarter: 0.25 };

  const UNIT_ALIASES = {
    kg: ['kilo', 'kg', 'kgs', 'kilos', 'kilogram', 'kilograms', 'kilogramu'],
    gram: ['gram', 'grams', 'gm', 'gms'],
    paav: ['paav', 'pav', 'paw', 'pao'],
    bori: ['bori', 'bora', 'basta', 'bastha', 'sack'],
    peti: ['peti', 'petti', 'box', 'tin'],
    packet: ['packet', 'packets', 'pkt', 'pkts', 'pack', 'packs'],
    litre: ['litre', 'liter', 'litres', 'liters', 'ltr', 'ltrs', 'lit']
  };

  const W = (a) => new Set(a);
  const CASH_W = W(['cash', 'nakad', 'nakdi', 'naqad', 'cashu', 'kaash', 'rokt', 'rokad']);
  const UPI_W = W(['upi', 'gpay', 'phonepe', 'paytm', 'online', 'bhim', 'netbanking']);
  const PAYMENT_W = W([
    'paid', 'pay', 'payment', 'diya', 'diye', 'diyo', 'diisadu', 'ichadu', 'ichaadu', 'ichindi',
    'bheja', 'bheje', 'jama', 'deposit', 'deposited', 'credited', 'received', 'mila', 'mile',
    'aaya', 'aaye', 'de gaya', 'pampadu', 'iccharu', 'pettadu', 'settle', 'settled', 'clear', 'cleared'
  ]);
  const CREDIT_W = W([
    'udhaar', 'udhar', 'uadhar', 'credit', 'baaki', 'baki', 'likh', 'likho', 'likhdo', 'likhlo',
    'raayi', 'rayi', 'raasi', 'rasi', 'vrayi', 'appu', 'khata', 'khaata', 'khate', 'khaate',
    'add', 'naam', 'chadha', 'chadhado', 'chadhao', 'daal', 'daaldo', 'dalo', 'daldo', 'account',
    'khatabook', 'ledger', 'baki', 'chadao', 'le gaya', 'legaya', 'le gaye', 'liya', 'liye',
    'teeskunnadu', 'teskunnadu', 'teeskelladu', 'teesukelladu', 'ivvandi', 'ivvu', 'ivvali'
  ]);
  const SALE_W = W(['becha', 'bech', 'beche', 'sold', 'sale', 'sell', 'ammaadu', 'ammanu', 'ammadu', 'ammindi']);
  const CANCEL_W = W(['cancel', 'galti', 'undo', 'ruko', 'wapas', 'thappu', 'galat', 'delete', 'remove', 'stop']);
  const TAG_W = { dairy: ['dairy', 'dairywala'], electrician: ['electrician', 'electric', 'bijli', 'bijliwala'] };

  /* ---------- Small helpers ---------- */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const round2 = (n) => Math.round(n * 100) / 100;
  const inr = (n) => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN');
  const isDigit = (t) => /^\d+(\.\d+)?$/.test(t);
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 1) return 2;
    const d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[m][n];
  }

  function tokenize(s) { return s.match(/\d+(?:\.\d+)?|[a-z]+/g) || []; }

  function numWordValue(t) {
    if (isDigit(t)) return parseFloat(t);
    if (NUM_UNITS[t] != null) return NUM_UNITS[t];
    if (NUM_TENS[t] != null) return NUM_TENS[t];
    if (NUM_HALF[t] != null) return NUM_HALF[t];
    return null;
  }

  // "do sau" -> 200, "paanch sau" -> 500, "ek hazaar" -> 1000, "sau rupaye" -> 100
  function collapseNumbers(tokens) {
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (NUM_MULT[t] != null) {
        let base = 1;
        if (out.length) {
          const prev = out[out.length - 1];
          const pv = numWordValue(prev);
          if (pv != null) { base = pv; out.pop(); }
        }
        let value = base * NUM_MULT[t];
        const nx = tokens[i + 1];
        const nv = nx != null ? numWordValue(nx) : null;
        if (nv != null && nv < NUM_MULT[t] && !(tokens[i + 2] && NUM_MULT[tokens[i + 2]] != null)) { value += nv; i++; }
        out.push(String(value));
      } else out.push(t);
    }
    return out;
  }

  function preprocess(text) {
    let s = String(text || '').toLowerCase();
    s = s.replace(/[०-९]/g, (d) => DEV_DIGITS[d]).replace(/[౦-౯]/g, (d) => TEL_DIGITS[d]);
    s = s.replace(/\b([a-z]+)(ji|bhai|bhaiya|garu|anna|saab|sahab|babu)\b/g, (m, p1, p2) => p1 + ' ' + p2);
    SCRIPT_MAP.forEach(([src, dst]) => { s = s.split(src).join(dst); });
    s = s.replace(/₹/g, ' rupees ').replace(/\brs\.?(?=\s|\d|$)/g, ' rupees ')
      .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
      .replace(/cooking oil/g, 'oil').replace(/(tur|toor|kandi)\s*(dal|daal|pappu)/g, 'dal')
      .replace(/google\s*pay/g, 'upi').replace(/phone\s*pe/g, 'phonepe')
      .replace(/kilo\s*gram\w*/g, 'kilo').replace(/\bmore than\b/g, ' morethan ')
      .replace(/\bke\s+khate?\s*(?:me|par|pe)?\b/g, ' khata ')
      .replace(/\bke\s+naam\s*(?:par|pe)?\b/g, ' naam ')
      .replace(/\bde\s+diya\b/g, ' diya ')
      .replace(/\bde\s+do\b/g, ' diya ')
      .replace(/\bdaal\s+do\b/g, ' khata ')
      .replace(/\bchadha\s+do\b/g, ' khata ')
      .replace(/\ble\s+gaya\b/g, ' legaya ')
      .replace(/\ble\s+gaye\b/g, ' legaya ');
    const raw = s.split(/[,;।\n?!]+|\.(?=\s|$)|\b(?:aur|and|mariyu|tatha|phir|then|plus)\b/);
    const clauses = raw.map((c) => collapseNumbers(tokenize(c))).filter((t) => t.length);
    return { clauses, all: [].concat(...clauses), text: s };
  }

  /* ---------- Data model helpers ---------- */
  function unitOf(tok) {
    for (const k in UNIT_ALIASES) if (UNIT_ALIASES[k].includes(tok)) return k;
    return null;
  }

  function pricePerBase(p) { return p.price / (p.units[p.sellUnit] || 1); }

  function isIntentToken(t) {
    return PAYMENT_W.has(t) || CREDIT_W.has(t) || CASH_W.has(t) || UPI_W.has(t) || SALE_W.has(t);
  }

  function findProduct(tokens, products) {
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      for (const p of products) {
        const al = PRODUCT_ALIASES[p.id] || [];
        if (al.includes(t)) return { idx: i, product: p };
        if (!isIntentToken(t) && !unitOf(t) && t.length >= 4 && al.some((a) => a.length >= 4 && lev(a, t) <= 1)) {
          return { idx: i, product: p };
        }
      }
    }
    return null;
  }

  // Convert n of `unit` into the product's base unit. unit null => the product's selling unit.
  function toBase(p, unit, n) {
    if (unit == null) return { ok: true, qty: n * (p.units[p.sellUnit] || 1), assumed: true, unit: p.sellUnit };
    if (unit === 'kg' && p.base === 'kg') return { ok: true, qty: n };
    if (unit === 'gram' && p.base === 'kg') return { ok: true, qty: n / 1000 };
    if (unit === 'paav' && p.base === 'kg') return { ok: true, qty: n * 0.25 };
    if (unit === 'litre' && p.base === 'litre') return { ok: true, qty: n };
    if (unit === 'packet' && p.base === 'packet') return { ok: true, qty: n };
    if ((unit === 'bori' || unit === 'peti') && p.units[unit]) return { ok: true, qty: n * p.units[unit] };
    return { ok: false };
  }

  function fmtBase(p, qty) {
    const q = round2(qty);
    return q + ' ' + (p.base === 'litre' ? 'L' : p.base);
  }
  function fmtStock(p) {
    const size = p.units[p.sellUnit];
    if (p.sellUnit !== p.base && size) {
      const n = round2(p.stock / size);
      return n + ' ' + p.sellUnit + ' (' + fmtBase(p, p.stock) + ')';
    }
    return fmtBase(p, p.stock);
  }
  function qtyText(p, n, unit, qtyBase) {
    if (unit === 'bori' || unit === 'peti') return n + ' ' + unit + ' (' + fmtBase(p, qtyBase) + ')';
    if (unit === 'paav') return n + ' paav (' + round2(qtyBase * 1000) + ' g)';
    if (unit === 'gram') return n + ' g';
    return fmtBase(p, qtyBase);
  }

  /* ---------- Quantity extraction ---------- */
  function findQty(t, pIdx, used) {
    let uIdx = -1, best = 99;
    for (let i = Math.max(0, pIdx - 3); i <= Math.min(t.length - 1, pIdx + 3); i++) {
      if (i === pIdx || used.has(i)) continue;
      if (unitOf(t[i]) && Math.abs(i - pIdx) < best) { best = Math.abs(i - pIdx); uIdx = i; }
    }
    const numAt = (i) => (i >= 0 && i < t.length && i !== pIdx && !used.has(i) ? numWordValue(t[i]) : null);
    used.add(pIdx);
    if (uIdx >= 0) {
      used.add(uIdx);
      let ni = numAt(uIdx - 1) != null ? uIdx - 1 : numAt(uIdx + 1) != null ? uIdx + 1 : -1;
      let n = 1, assumedN = true;
      if (ni >= 0) { n = numWordValue(t[ni]); used.add(ni); assumedN = false; }
      return { n, unit: unitOf(t[uIdx]), assumedN };
    }
    const ni = numAt(pIdx - 1) != null ? pIdx - 1 : numAt(pIdx + 1) != null ? pIdx + 1 : -1;
    if (ni >= 0) { const n = numWordValue(t[ni]); used.add(ni); return { n, unit: null, assumedN: false }; }
    return null;
  }

  /* ---------- Customer resolution ---------- */
  function customerAliases(c) {
    const first = c.name.toLowerCase().split(/\s+/)[0];
    return [first].concat((c.aliases || []).map((a) => a.toLowerCase()));
  }

  function detectCustomers(tokens, customers) {
    const hits = [];
    for (const t of tokens) {
      if (t.length < 3 || isDigit(t)) continue;
      const matched = customers.filter((c) => customerAliases(c).some((a) => a === t));
      if (matched.length) { hits.push({ token: t, list: matched, fuzzy: false }); break; }
    }
    if (!hits.length) {
      for (const t of tokens) {
        if (t.length < 4 || isDigit(t) || isIntentToken(t) || PRODUCT_ALIASES.sugar.includes(t)) continue;
        const matched = customers.filter((c) => customerAliases(c).some((a) => a.length >= 4 && lev(a, t) <= 1));
        if (matched.length) { hits.push({ token: t, list: matched, fuzzy: true }); break; }
      }
    }
    if (!hits.length) return { list: [], fuzzy: false };
    let list = hits[0].list;
    if (list.length > 1) {
      const narrowed = list.filter((c) => c.tag && (TAG_W[c.tag] || [c.tag]).some((w) => tokens.includes(w)));
      if (narrowed.length) list = narrowed;
    }
    return { list, fuzzy: hits[0].fuzzy };
  }

  /* ---------- Transaction parsing ---------- */
  function parseTxn(pre, data, opts) {
    const issues = [];
    const actions = [];
    let confidence = 0.96;
    const products = data.products;

    // "aadha kilo cheeni aur 1 paav dal udhaar likh lo": a bare item clause inherits the udhaar intent said elsewhere.
    const anyCreditClause = pre.clauses.some((c) => c.some((x) => CREDIT_W.has(x)) && !c.some((x) => CASH_W.has(x) || UPI_W.has(x)));

    for (const t of pre.clauses) {
      const used = new Set();
      const hasCash = t.some((x) => CASH_W.has(x));
      const hasUpi = t.some((x) => UPI_W.has(x));
      const hasPay = t.some((x) => PAYMENT_W.has(x));
      const hasCredit = t.some((x) => CREDIT_W.has(x));
      const hasSale = t.some((x) => SALE_W.has(x));
      const prod = findProduct(t, products);
      const clauseText = t.join(' ');
      const amountIdx = () => t.map((x, i) => (isDigit(x) && !used.has(i) ? i : -1)).filter((i) => i >= 0);

      if (prod) {
        const q = findQty(t, prod.idx, used);
        if (!q) { issues.push({ type: 'unclear', text: clauseText, reason: 'quantity', product: prod.product }); confidence -= 0.35; continue; }
        const conv = toBase(prod.product, q.unit, q.n);
        if (!conv.ok) { issues.push({ type: 'unit', product: prod.product.name, unit: q.unit, text: clauseText }); confidence -= 0.35; continue; }
        if (conv.assumed || q.assumedN) confidence -= 0.2;
        const amount = round2(conv.qty * pricePerBase(prod.product));
        const qt = qtyText(prod.product, q.n, q.unit || prod.product.sellUnit, conv.qty);
        const base = { productId: prod.product.id, qtyBase: conv.qty, qtyText: qt, amount, productName: prod.product.name };
        const inherit = !hasCredit && !hasCash && !hasUpi && !hasSale && anyCreditClause;
        if (inherit) confidence -= 0.05;
        if (hasCredit || inherit) actions.push(Object.assign({ type: 'credit_sale' }, base));
        else if (hasCash || hasUpi || hasSale) actions.push(Object.assign({ type: 'sale', method: hasUpi && !hasCash ? 'upi' : 'cash' }, base));
        else if (hasPay) actions.push(Object.assign({ type: 'sale', method: hasUpi ? 'upi' : 'cash' }, base));
        else {
          issues.push({ type: 'unclear', text: clauseText, reason: 'intent', product: prod.product, qty: q, base });
          confidence -= 0.35;
        }
        continue;
      }

      if (t.some((x) => unitOf(x)) && (amountIdx().length || t.some((x) => numWordValue(x) != null))) {
        const u = unitOf(t.find((x) => unitOf(x)));
        issues.push({ type: 'unclear', text: clauseText, reason: 'item', unit: u });
        confidence -= 0.35;
        continue;
      }

      const amts = amountIdx();
      if (hasCash || hasUpi || hasPay) {
        if (!amts.length) { issues.push({ type: 'unclear', text: clauseText, reason: 'amount' }); confidence -= 0.35; continue; }
        const methodIdx = t.map((x, i) => (CASH_W.has(x) ? { i, m: 'cash' } : UPI_W.has(x) ? { i, m: 'upi' } : null)).filter(Boolean);
        for (const ai of amts) {
          const m = methodIdx.length
            ? methodIdx.slice().sort((a, b) => Math.abs(a.i - ai) - Math.abs(b.i - ai))[0].m
            : (hasUpi ? 'upi' : 'cash');
          actions.push({ type: 'payment', method: m, amount: parseFloat(t[ai]) });
        }
      } else if (hasCredit && amts.length) {
        actions.push({ type: 'credit_amount', amount: parseFloat(t[amts[0]]) });
      } else if (amts.length) {
        issues.push({ type: 'unclear', text: clauseText, reason: 'intent', amount: parseFloat(t[amts[0]]) });
        confidence -= 0.35;
      }
    }

    if (!actions.length && !issues.length) issues.push({ type: 'nothing' });

    // Customer
    const needsCustomer = actions.some((a) => a.type !== 'sale');
    let customer = null;
    if (opts.customerId) customer = data.customers.find((c) => c.id === opts.customerId) || null;
    else {
      const det = detectCustomers(pre.all, data.customers);
      if (det.list.length === 1) { customer = det.list[0]; if (det.fuzzy) confidence -= 0.1; }
      else if (det.list.length > 1) issues.push({ type: 'ambiguous_customer', options: det.list.map((c) => c.id) });
    }
    if (!customer && needsCustomer && !issues.some((i) => i.type === 'ambiguous_customer') && actions.length)
      issues.push({ type: 'missing_customer', options: data.customers.map((c) => c.id) });

    // Stock
    for (const a of actions) {
      if (a.productId) {
        const p = products.find((x) => x.id === a.productId);
        const already = actions.filter((b) => b !== a && b.productId === a.productId && actions.indexOf(b) < actions.indexOf(a)).reduce((s, b) => s + b.qtyBase, 0);
        if (p.stock - already < a.qtyBase && !opts.allowOverstock)
          issues.push({ type: 'stock', product: p.name, have: fmtStock(p), want: a.qtyText });
      }
    }

    if (opts.speechConf != null && opts.speechConf < 0.72) issues.push({ type: 'speech_low', conf: opts.speechConf });

    confidence = Math.max(0.05, round2(confidence));
    return { kind: 'txn', transcript: opts.transcript, customerId: customer ? customer.id : null, actions, issues, confidence, auto: issues.length === 0 && confidence >= 0.8 };
  }

  /* ---------- Query / command parsing ---------- */
  function parseOther(pre, data) {
    const tk = pre.all;
    const has = (arr) => tk.some((t) => arr.includes(t));
    const digits = tk.filter(isDigit).map(parseFloat);
    const prod = findProduct(tk, data.products);
    const cust = detectCustomers(tk, data.customers);

    if (tk.length <= 4 && !digits.length && tk.some((t) => CANCEL_W.has(t))) return { kind: 'cancel' };
    if (has(['remind', 'reminder', 'reminders', 'yaad', 'gurtu', 'whatsapp', 'bhejo', 'bhej']) && !has(['diye', 'kiya', 'chesadu']))
      return { kind: 'query', type: 'reminder', customerIds: cust.list.length === 1 ? [cust.list[0].id] : null };
    if (has(['low', 'kam']) && has(['stock'])) return { kind: 'query', type: 'lowstock' };
    if (has(['who', 'kaun', 'kisko', 'kiske', 'kiska', 'kis', 'evaru', 'evariki', 'evari', 'which', 'list', 'show', 'dikhao', 'batao', 'chupinchu']) &&
      has(['owe', 'owes', 'owed', 'udhaar', 'baaki', 'pending', 'dena', 'ivvali', 'appu']) && !prod)
      return { kind: 'query', type: 'debtors', threshold: digits.length ? digits[0] : 0 };
    if (has(['balance', 'kitna', 'how', 'enta', 'pending', 'baaki', 'owe']) && cust.list.length >= 1 && !digits.length && !has(['cash', 'upi']))
      return { kind: 'query', type: 'balance', customerIds: cust.list.map((c) => c.id) };
    if (prod && has(['kitna', 'kitni', 'how', 'much', 'enta', 'entha', 'left', 'bacha', 'bachi', 'stock', 'migilindi', 'remaining']))
      return { kind: 'query', type: 'stock', productId: prod.product.id };
    if (has(['sales', 'sale', 'bikri', 'ammakalu', 'income', 'collection']) && has(['show', 'dikhao', 'batao', 'kitna', 'how', 'chupinchu', 'what', 'today', 'aaj', 'total']))
      return { kind: 'query', type: 'sales' };
    return null;
  }

  function parse(text, data, opts) {
    opts = Object.assign({ transcript: text }, opts || {});
    const pre = preprocess(text);
    if (!pre.all.length) return { kind: 'txn', transcript: text, customerId: null, actions: [], issues: [{ type: 'nothing' }], confidence: 0.05, auto: false };
    if (!opts.customerId) {
      const o = parseOther(pre, data);
      if (o) return o;
    }
    return parseTxn(pre, data, opts);
  }

  /* ---------- Optional AI parser adapter ---------- */
  // Expects the JSON schema returned by the serverless proxy (see ai-proxy-example.js).
  function fromAI(json, text, data, opts) {
    opts = Object.assign({ transcript: text }, opts || {});
    if (!json || typeof json !== 'object') return null;
    if (json.intent === 'cancel') return { kind: 'cancel' };
    if (json.intent !== 'transaction' || !Array.isArray(json.actions)) return null;
    const actions = [], issues = [];
    let conf = typeof json.confidence === 'number' ? json.confidence : 0.9;
    for (const a of json.actions) {
      const amount = Number(a.amount);
      if (a.type === 'payment' && amount > 0 && (a.method === 'cash' || a.method === 'upi')) actions.push({ type: 'payment', method: a.method, amount });
      else if (a.type === 'credit_amount' && amount > 0) actions.push({ type: 'credit_amount', amount });
      else if ((a.type === 'credit_sale' || a.type === 'sale') && a.product) {
        const p = data.products.find((x) => x.id === String(a.product).toLowerCase());
        const conv = p ? toBase(p, a.unit || null, Number(a.qty)) : { ok: false };
        if (!p || !conv.ok || !(Number(a.qty) > 0)) { issues.push({ type: 'unclear', text: JSON.stringify(a), reason: 'item' }); conf -= 0.35; continue; }
        actions.push({ type: a.type, method: a.type === 'sale' ? (a.method === 'upi' ? 'upi' : 'cash') : undefined, productId: p.id, productName: p.name, qtyBase: conv.qty, qtyText: qtyText(p, Number(a.qty), a.unit || p.sellUnit, conv.qty), amount: round2(conv.qty * pricePerBase(p)) });
      } else { issues.push({ type: 'unclear', text: JSON.stringify(a), reason: 'intent' }); conf -= 0.35; }
    }
    let customer = null;
    if (opts.customerId) customer = data.customers.find((c) => c.id === opts.customerId);
    else if (json.customer) {
      const det = detectCustomers(tokenize(String(json.customer).toLowerCase()).concat(preprocess(text).all), data.customers);
      if (det.list.length === 1) customer = det.list[0];
      else if (det.list.length > 1) issues.push({ type: 'ambiguous_customer', options: det.list.map((c) => c.id) });
    }
    if (!customer && actions.some((a) => a.type !== 'sale') && !issues.some((i) => i.type === 'ambiguous_customer'))
      issues.push({ type: 'missing_customer', options: data.customers.map((c) => c.id) });
    if (!actions.length && !issues.length) issues.push({ type: 'nothing' });
    conf = Math.max(0.05, round2(conf));
    return { kind: 'txn', transcript: text, customerId: customer ? customer.id : null, actions, issues, confidence: conf, auto: !issues.length && conf >= 0.8, source: 'ai' };
  }

  /* ---------- Ledger operations ---------- */
  function actionLabel(a) {
    if (a.type === 'payment') return (a.method === 'upi' ? 'UPI received' : 'Cash received');
    if (a.type === 'credit_sale') return a.qtyText + ' ' + a.productName + ' on udhaar';
    if (a.type === 'credit_amount') return 'Udhaar added';
    return a.qtyText + ' ' + a.productName + ' sold (' + (a.method === 'upi' ? 'UPI' : 'cash') + ')';
  }

  function applyTxn(state, parsed, meta) {
    meta = meta || {};
    const s = clone(state);
    const ts = meta.ts || Date.now();
    const id = meta.id || uid();
    const cust = parsed.customerId ? s.customers.find((c) => c.id === parsed.customerId) : null;
    const before = cust ? cust.balance : null;
    const effects = [];
    const stockChanges = [];
    parsed.actions.forEach((a, i) => {
      const label = actionLabel(a);
      if (a.type === 'payment' && cust) {
        const eid = id + '-' + i;
        cust.balance = round2(cust.balance - a.amount);
        cust.entries.unshift({ id: eid, ts, txnId: id, desc: label, amount: -a.amount });
        effects.push({ customerId: cust.id, delta: -a.amount, entryId: eid });
      } else if ((a.type === 'credit_sale' || a.type === 'credit_amount') && cust) {
        const eid = id + '-' + i;
        cust.balance = round2(cust.balance + a.amount);
        cust.entries.unshift({ id: eid, ts, txnId: id, desc: label, amount: a.amount });
        effects.push({ customerId: cust.id, delta: a.amount, entryId: eid });
      }
      if (a.productId) {
        const p = s.products.find((x) => x.id === a.productId);
        const prev = p.stock;
        p.stock = round2(p.stock - a.qtyBase);
        effects.push({ productId: p.id, stockDelta: -a.qtyBase });
        stockChanges.push({ productId: p.id, name: p.name, from: prev, to: p.stock, label: fmtStock(Object.assign({}, p, { stock: prev })) + ' → ' + fmtStock(p) });
      }
    });
    const txn = {
      id, ts, transcript: parsed.transcript, customerId: cust ? cust.id : null, customerName: cust ? cust.display : null,
      actions: parsed.actions.map((a) => Object.assign({}, a, { label: actionLabel(a) })),
      effects, stockChanges, before, after: cust ? cust.balance : null,
      status: 'active', synced: !!meta.synced, source: parsed.source || 'rules'
    };
    s.txns.unshift(txn);
    return { state: s, txn };
  }

  function undoTxn(state, txnId) {
    const s = clone(state);
    const txn = s.txns.find((t) => t.id === txnId);
    if (!txn || txn.status !== 'active') return { state: s, txn: null };
    txn.effects.forEach((e) => {
      if (e.customerId) {
        const c = s.customers.find((x) => x.id === e.customerId);
        c.balance = round2(c.balance - e.delta);
        c.entries = c.entries.filter((en) => en.id !== e.entryId);
      }
      if (e.productId) {
        const p = s.products.find((x) => x.id === e.productId);
        p.stock = round2(p.stock - e.stockDelta);
      }
    });
    txn.status = 'undone';
    txn.synced = false; // the reversal must also reach the cloud
    return { state: s, txn };
  }

  function totals(state, now) {
    now = now || Date.now();
    const r = { cash: 0, upi: 0, collected: 0, creditGiven: 0, salesCount: 0 };
    state.txns.forEach((t) => {
      if (t.status !== 'active' || !sameDay(t.ts, now)) return;
      t.actions.forEach((a) => {
        if (a.type === 'payment' || a.type === 'sale') {
          r[a.method] += a.amount;
          if (a.type === 'payment') r.collected += a.amount;
        } else r.creditGiven += a.amount;
        r.salesCount++;
      });
    });
    r.total = r.cash + r.upi;
    return r;
  }

  const lowStock = (state) => state.products.filter((p) => p.stock <= p.low);
  const totalPending = (state) => state.customers.reduce((s, c) => s + c.balance, 0);

  /* ---------- Answers to voice queries ---------- */
  function answer(q, state) {
    if (q.type === 'debtors') {
      const list = state.customers.filter((c) => c.balance > q.threshold).sort((a, b) => b.balance - a.balance);
      return { type: 'debtors', threshold: q.threshold, customerIds: list.map((c) => c.id), rows: list.map((c) => ({ k: c.display, v: inr(c.balance) })) };
    }
    if (q.type === 'stock') {
      const p = state.products.find((x) => x.id === q.productId);
      return { type: 'stock', product: p.name, text: fmtStock(p), rows: [{ k: p.name, v: fmtStock(p) }] };
    }
    if (q.type === 'sales') {
      const t = totals(state);
      return { type: 'sales', total: t.total, rows: [{ k: 'Cash', v: inr(t.cash) }, { k: 'UPI', v: inr(t.upi) }, { k: 'Udhaar given today', v: inr(t.creditGiven) }] };
    }
    if (q.type === 'balance') {
      const list = (q.customerIds || []).map((id) => state.customers.find((c) => c.id === id));
      return { type: 'balance', customerIds: list.map((c) => c.id), rows: list.map((c) => ({ k: c.display, v: inr(c.balance) })), list };
    }
    if (q.type === 'lowstock') {
      const l = lowStock(state);
      return { type: 'lowstock', rows: l.map((p) => ({ k: p.name, v: fmtStock(p) })) };
    }
    return null;
  }

  /* ---------- Spoken replies ---------- */
  const SAY = {
    en: {
      done: (n, b) => (n ? `Saved. ${n} now owes ${b} rupees.` : 'Saved.'),
      which: (f, names) => `Which ${f}? ${names}`,
      repeat: (t) => `Sorry, please repeat only this part: ${t}`,
      cancelled: () => 'Cancelled.',
      nothing: () => 'I did not catch that. Please say it again.',
      debtors: (n, thr) => `${n} customers owe more than ${thr} rupees.`,
      stock: (p, q) => `${p}: ${q} left.`,
      sales: (t) => `Today's sales are ${t} rupees.`,
      balance: (n, b) => `${n} owes ${b} rupees.`,
      remind: (n) => `${n} reminders are ready. Please approve before sending.`,
      kiska: () => 'Whose account is this for?',
      stockLow: (p, h) => `Only ${h} of ${p} in stock. Save anyway?`
    },
    hi: {
      done: (n, b) => (n ? `हो गया. ${n} का बाकी अब ${b} रुपये है.` : 'हो गया.'),
      which: (f, names) => `कौन सा ${f}? ${names}`,
      repeat: (t) => `माफ़ कीजिए, सिर्फ़ यह हिस्सा फिर से बोलिए: ${t}`,
      cancelled: () => 'रद्द कर दिया.',
      nothing: () => 'समझ नहीं आया. फिर से बोलिए.',
      debtors: (n, thr) => `${n} ग्राहकों का ${thr} रुपये से ज़्यादा बाकी है.`,
      stock: (p, q) => `${p}: ${q} बचा है.`,
      sales: (t) => `आज की बिक्री ${t} रुपये है.`,
      balance: (n, b) => `${n} का ${b} रुपये बाकी है.`,
      remind: (n) => `${n} रिमाइंडर तैयार हैं. भेजने से पहले मंज़ूरी दें.`,
      kiska: () => 'यह किसके खाते में लिखना है?',
      stockLow: (p, h) => `${p} सिर्फ़ ${h} है. फिर भी सेव करें?`
    },
    te: {
      done: (n, b) => (n ? `సేవ్ అయింది. ${n} బాకీ ఇప్పుడు ${b} రూపాయలు.` : 'సేవ్ అయింది.'),
      which: (f, names) => `ఏ ${f}? ${names}`,
      repeat: (t) => `దయచేసి ఈ భాగాన్ని మళ్లీ చెప్పండి: ${t}`,
      cancelled: () => 'రద్దు చేశాను.',
      nothing: () => 'అర్థం కాలేదు. మళ్లీ చెప్పండి.',
      debtors: (n, thr) => `${n} మంది ${thr} రూపాయల కంటే ఎక్కువ బాకీ ఉన్నారు.`,
      stock: (p, q) => `${p}: ${q} మిగిలి ఉంది.`,
      sales: (t) => `ఈ రోజు అమ్మకాలు ${t} రూపాయలు.`,
      balance: (n, b) => `${n} బాకీ ${b} రూపాయలు.`,
      remind: (n) => `${n} రిమైండర్లు సిద్ధంగా ఉన్నాయి. పంపే ముందు అనుమతి ఇవ్వండి.`,
      kiska: () => 'ఇది ఎవరి ఖాతాకు?',
      stockLow: (p, h) => `${p} ${h} మాత్రమే ఉంది. అయినా సేవ్ చేయాలా?`
    }
  };

  /* ---------- WhatsApp reminder + UPI link (always needs shopkeeper approval) ---------- */
  function buildReminder(c, shop, lang) {
    const total = round2(c.balance);
    const link = 'upi://pay?pa=' + shop.upi + '&am=' + total + '&cu=INR';
    const rows = c.entries.filter((e) => e.amount > 0).slice(0, 4).map((e) => {
      const d = new Date(e.ts);
      return '• ' + d.getDate() + ' ' + d.toLocaleString('en-IN', { month: 'short' }) + ' ' + e.desc.replace(' on udhaar', '') + ': ₹' + e.amount.toLocaleString('en-IN');
    }).join('\n');
    const tot = '₹' + total.toLocaleString('en-IN');
    const msgs = {
      en: `Hello ${c.display}, a friendly reminder from ${shop.name}.\nYour pending balance is ${tot}:\n${rows}\n\nPay by UPI: ${link}\nThank you!`,
      hi: `Namaste ${c.display} ji, ${shop.name} se yaad dilana tha.\nAapka baaki udhaar ${tot} hai:\n${rows}\n\nUPI se bhejein: ${link}\nDhanyavaad 🙏`,
      te: `Namaskaram ${c.display} garu, ${shop.name} nundi gurtu chestunnam.\nMee baaki ${tot}:\n${rows}\n\nUPI dwara pampandi: ${link}\nDhanyavadalu 🙏`
    };
    return { customerId: c.id, name: c.display, total, link, lang, text: msgs[lang] || msgs.en, msgs };
  }

  /* ---------- Seed data ---------- */
  function seed() {
    const now = Date.now();
    const day = 86400000;
    const e = (id, d, desc, amount) => ({ id, ts: now - d * day, txnId: 'seed', desc, amount });
    return {
      shop: { name: 'Sharma Kirana Store', upi: 'sharmakirana@upi' },
      products: [
        { id: 'sugar', name: 'Sugar / Cheeni', price: 45, sellUnit: 'kg', base: 'kg', units: {}, stock: 35, low: 10 },
        { id: 'rice', name: 'Rice / Biyyam', price: 1250, sellUnit: 'bori', base: 'kg', units: { bori: 25 }, stock: 100, low: 75 },
        { id: 'milk', name: 'Milk / Doodh', price: 30, sellUnit: 'packet', base: 'packet', units: {}, stock: 20, low: 20 },
        { id: 'oil', name: 'Cooking Oil', price: 1400, sellUnit: 'peti', base: 'litre', units: { peti: 10 }, stock: 30, low: 30 },
        { id: 'dal', name: 'Tur Dal', price: 160, sellUnit: 'kg', base: 'kg', units: {}, stock: 15, low: 10 }
      ],
      customers: [
        { id: 'c1', name: 'Ramesh', display: 'Ramesh (Dairy)', tag: 'dairy', lang: 'hi', balance: 1450, entries: [e('s1', 4, 'Paneer and ghee on udhaar', 550), e('s2', 9, 'Milk crates on udhaar', 900)] },
        { id: 'c2', name: 'Ramesh', display: 'Ramesh (Electrician)', tag: 'electrician', lang: 'hi', balance: 300, entries: [e('s3', 6, 'Tea and biscuits on udhaar', 300)] },
        { id: 'c3', name: 'Suresh Kirana', display: 'Suresh Kirana', tag: 'kirana', lang: 'te', balance: 2100, entries: [e('s4', 2, 'Sugar and dal on udhaar', 150), e('s5', 5, '5 L Cooking Oil on udhaar', 700), e('s6', 12, '1 bori Rice on udhaar', 1250)] },
        { id: 'c4', name: 'Lakshmi Garu', display: 'Lakshmi Garu', aliases: ['laxmi', 'lakshmi'], tag: 'garu', lang: 'te', balance: 650, entries: [e('s7', 3, '11 packets Milk on udhaar', 330), e('s8', 7, '2 kg Tur Dal on udhaar', 320)] }
      ],
      txns: [],
      cloud: { ids: [], blocked: 0 }
    };
  }

  // Intent words (udhaar/cash/UPI/sale/payment) in an already-normalised clause, so a repeated item can inherit them.
  function intentOf(str) {
    return tokenize(String(str || '')).filter((t) => CASH_W.has(t) || UPI_W.has(t) || CREDIT_W.has(t) || SALE_W.has(t) || PAYMENT_W.has(t)).join(' ');
  }

  /* ---------- Authentication & Multi-user isolation helpers ---------- */
  function sha256(ascii) {
    function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
    const mathPow = Math.pow; const maxWord = mathPow(2, 32); let i, j; let result = ''; const words = [];
    const asciiBitLength = ascii.length * 8; let hash = []; const k = []; let primeCounter = 0; const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = candidate * candidate; i < 313; i += candidate) isComposite[i] = true;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    hash = hash.slice(0, 8); ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << (((3 - i) % 4) * 8); }
    words[words.length] = (asciiBitLength / maxWord) | 0; words[words.length] = asciiBitLength | 0;
    for (j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16)); const oldHash = hash; hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
        const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
        const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
        const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
        const temp1 = hash[7] + (rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25)) + ch + k[i] + (w[i] = i < 16 ? w[i] : (w[i - 16] + s0 + w[i - 7] + s1) | 0);
        const temp2 = (rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22)) + maj;
        hash = [(temp1 + temp2) | 0, hash[0], hash[1], hash[2], (hash[3] + temp1) | 0, hash[4], hash[5], hash[6]];
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (let b = 3; b >= 0; b--) {
        const bval = (hash[i] >> (8 * b)) & 255;
        result += (bval < 16 ? '0' : '') + bval.toString(16);
      }
    }
    return result;
  }

  const DEMO_USER = {
    id: 'u_sharma',
    username: '9876543210',
    altUsername: 'sharma',
    ownerName: 'Ramesh Sharma',
    shopName: 'Sharma Kirana Store',
    upi: 'sharmakirana@upi',
    salt: 'demo_salt_sharma',
    hash: sha256('demo_salt_sharma:1234'),
    createdAt: 1700000000000
  };

  function createStarterShop(shopName, upi) {
    return {
      shop: { name: shopName || 'My Kirana Store', upi: upi || 'shop@upi' },
      products: [
        { id: 'sugar', name: 'Sugar / Cheeni', price: 45, sellUnit: 'kg', base: 'kg', units: {}, stock: 50, low: 10 },
        { id: 'rice', name: 'Rice / Biyyam', price: 1250, sellUnit: 'bori', base: 'kg', units: { bori: 25 }, stock: 100, low: 25 },
        { id: 'milk', name: 'Milk / Doodh', price: 30, sellUnit: 'packet', base: 'packet', units: {}, stock: 30, low: 15 },
        { id: 'oil', name: 'Cooking Oil', price: 1400, sellUnit: 'peti', base: 'litre', units: { peti: 10 }, stock: 20, low: 10 },
        { id: 'dal', name: 'Tur Dal', price: 160, sellUnit: 'kg', base: 'kg', units: {}, stock: 25, low: 10 }
      ],
      customers: [],
      txns: [],
      cloud: { ids: [], blocked: 0 }
    };
  }

  function registerUser(users, payload) {
    const username = String(payload.username || '').trim().toLowerCase();
    const pin = String(payload.pin || '').trim();
    const ownerName = String(payload.ownerName || '').trim();
    const shopName = String(payload.shopName || '').trim();
    const upi = String(payload.upi || '').trim();

    if (!username || username.length < 3) return { ok: false, error: 'Username/Phone must be at least 3 characters.' };
    if (!pin || pin.length < 4) return { ok: false, error: 'PIN must be at least 4 digits.' };
    if (!ownerName) return { ok: false, error: 'Please enter shopkeeper name.' };
    if (!shopName) return { ok: false, error: 'Please enter shop name.' };

    const exists = (users || []).some((u) => u.username.toLowerCase() === username || (u.altUsername && u.altUsername.toLowerCase() === username));
    if (exists) return { ok: false, error: 'An account with this phone or username already exists.' };

    const salt = uid();
    const hash = sha256(salt + ':' + pin);
    const newUser = {
      id: 'u_' + uid(),
      username,
      ownerName,
      shopName,
      upi: upi || (username.replace(/[^a-zA-Z0-9]/g, '') + '@upi'),
      salt,
      hash,
      createdAt: Date.now()
    };
    return { ok: true, user: newUser, users: (users || []).concat(newUser) };
  }

  function authenticateUser(users, identifier, pin) {
    const id = String(identifier || '').trim().toLowerCase();
    const p = String(pin || '').trim();
    if (!id || !p) return { ok: false, error: 'Please enter both username/phone and PIN.' };

    const user = (users || []).find((u) => u.username.toLowerCase() === id || (u.altUsername && u.altUsername.toLowerCase() === id));
    if (!user) return { ok: false, error: 'Account not found. Please check phone/username or register.' };

    const computed = sha256(user.salt + ':' + p);
    if (computed !== user.hash) return { ok: false, error: 'Incorrect PIN. Please try again.' };

    return { ok: true, user };
  }

  const Engine = { intentOf, parse, fromAI, applyTxn, undoTxn, totals, lowStock, totalPending, answer, SAY, buildReminder, seed, fmtStock, fmtBase, pricePerBase, inr, actionLabel, sameDay, clone, uid, round2, preprocess, sha256, DEMO_USER, createStarterShop, registerUser, authenticateUser };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
