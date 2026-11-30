const E = require('../src/engine.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: got ${JSON.stringify(a)} expected ${JSON.stringify(b)}`);
const S = () => E.seed();

// 1. Doc example (Hinglish) -> ambiguous Ramesh
let s = S();
let p = E.parse('Ramesh ne 200 cash diye, 300 UPI kiya, aur 2 kilo cheeni udhaar likh lo.', s);
eq(p.kind, 'txn', 'hinglish kind');
eq(p.actions.map(a => a.type), ['payment', 'payment', 'credit_sale'], 'hinglish action types');
eq(p.actions.map(a => a.method || null), ['cash', 'upi', null], 'hinglish methods');
eq(p.actions[2].amount, 90, 'sugar 2kg = 90');
ok(p.issues.some(i => i.type === 'ambiguous_customer'), 'Ramesh ambiguous');
eq(p.auto, false, 'ambiguous must not auto save');
// resolve with Dairy
p = E.parse('Ramesh ne 200 cash diye, 300 UPI kiya, aur 2 kilo cheeni udhaar likh lo.', s, { customerId: 'c1' });
eq(p.issues, [], 'no issues after choosing');
ok(p.auto, 'auto after choosing');
let r = E.applyTxn(s, p, { id: 't1' });
eq(r.state.customers[0].balance, 1040, 'Ramesh dairy 1450-200-300+90');
eq(r.state.products[0].stock, 33, 'sugar 35-2');
eq(r.txn.before, 1450, 'before'); eq(r.txn.after, 1040, 'after');
let t = E.totals(r.state); eq([t.cash, t.upi, t.total, t.creditGiven], [200, 300, 500, 90], 'totals');
// undo
let u = E.undoTxn(r.state, 't1');
eq(u.state.customers[0].balance, 1450, 'undo balance'); eq(u.state.products[0].stock, 35, 'undo stock');
eq(u.state.customers[0].entries.length, 2, 'undo entries');
eq(E.totals(u.state).total, 0, 'undo totals');

// 2. Tenglish
p = E.parse('Suresh 500 UPI chesadu, 1 bori biyyam credit lo raayi', S());
eq(p.customerId, 'c3', 'suresh');
eq(p.actions.map(a => a.type), ['payment', 'credit_sale'], 'tenglish actions');
eq(p.actions[1].amount, 1250, '1 bori = 1250'); eq(p.actions[1].qtyBase, 25, 'bori=25kg');
ok(p.auto, 'tenglish auto');
r = E.applyTxn(S(), p, {});
eq(r.state.customers[2].balance, 2850, 'Suresh 2100-500+1250');
eq(r.state.products[1].stock, 75, 'rice 100-25');

// 3. Configurable unit sizes
s = S(); s.products[1].units.bori = 50;
p = E.parse('Suresh 1 bori biyyam udhaar', s);
eq(p.actions[0].qtyBase, 50, 'bori 50kg'); eq(p.actions[0].amount, 1250, 'price per bori stays 1250');
s.products[1].units.bori = 25;

// 4. Local units
p = E.parse('Lakshmi aadha kilo cheeni udhaar', S()); eq(p.actions[0].amount, 22.5, 'aadha kilo sugar'); eq(p.customerId, 'c4', 'lakshmi');
p = E.parse('Lakshmi 1 paav tur dal udhaar likh lo', S()); eq(p.actions[0].qtyBase, 0.25, 'paav'); eq(p.actions[0].amount, 40, 'paav dal 40');
p = E.parse('Suresh do kilo cheeni udhaar', S()); eq(p.actions[0].amount, 90, 'number word do kilo');
p = E.parse('Suresh 2 peti tel udhaar', S()); eq(p.actions[0].qtyBase, 20, '2 peti = 20L'); eq(p.actions[0].amount, 2800, '2 peti = 2800');
p = E.parse('Lakshmi ne paanch sau cash diye', S()); eq(p.actions[0].amount, 500, 'paanch sau');
p = E.parse('Suresh ne ek hazaar UPI kiya', S()); eq(p.actions[0].amount, 1000, 'ek hazaar');
p = E.parse('Suresh 1,200 rupees cash diye', S()); eq(p.actions[0].amount, 1200, '1,200');
p = E.parse('Lakshmi 3 packet doodh udhaar', S()); eq(p.actions[0].amount, 90, 'milk 3 packets');

// 5. Dairy / electrician context
p = E.parse('Ramesh dairy ne 500 UPI kiya', S()); eq(p.customerId, 'c1', 'ramesh dairy'); ok(!p.issues.length, 'no issue dairy');
p = E.parse('Ramesh electrician ne 100 cash diye', S()); eq(p.customerId, 'c2', 'ramesh electrician');
p = E.parse('Ramesh ne 100 cash diye', S()); ok(p.issues.some(i => i.type === 'ambiguous_customer'), 'plain ramesh ambiguous');

// 6. Never guess
p = E.parse('Suresh ke naam 2 kilo kuch udhaar likh lo', S()); ok(p.issues.some(i => i.type === 'unclear'), 'unknown item is unclear'); eq(p.auto, false, 'unclear not auto');
p = E.parse('500 cash diye', S()); ok(p.issues.some(i => i.type === 'missing_customer'), 'missing customer');
p = E.parse('Suresh 2 sugar', S()); ok(p.issues.some(i => i.type === 'unclear'), 'no intent -> unclear');
p = E.parse('blah blah', S()); ok(p.issues.some(i => i.type === 'nothing'), 'nothing');
p = E.parse('Lakshmi 25 packet doodh udhaar', S()); ok(p.issues.some(i => i.type === 'stock'), 'stock warning');
p = E.parse('Lakshmi 500 cash', S(), { speechConf: 0.5 }); ok(p.issues.some(i => i.type === 'speech_low'), 'low speech conf');
p = E.parse('Suresh 3 kilo doodh udhaar', S()); ok(p.issues.some(i => i.type === 'unit'), 'bad unit for milk');

// 7. Cancel words
for (const w of ['Cancel', 'Galti', 'galti ho gayi', 'undo']) eq(E.parse(w, S()).kind, 'cancel', 'cancel ' + w);

// 8. Queries
p = E.parse('Who owes me more than 1,000 rupees?', S()); eq([p.kind, p.type, p.threshold], ['query', 'debtors', 1000], 'debtors');
let a = E.answer(p, S()); eq(a.rows.map(x => x.k), ['Suresh Kirana', 'Ramesh (Dairy)'], 'debtors > 1000');
p = E.parse('How much sugar is left?', S()); eq([p.type, p.productId], ['stock', 'sugar'], 'stock query');
p = E.parse("Show today's sales", S()); eq(p.type, 'sales', 'sales query');
p = E.parse('Send payment reminders to these customers', S()); eq(p.type, 'reminder', 'reminder');
p = E.parse('kaun kaun ka udhaar baaki hai', S()); eq(p.type, 'debtors', 'hinglish debtors');
p = E.parse('sugar kitna bacha hai', S()); eq(p.type, 'stock', 'hinglish stock');
p = E.parse('Suresh ka kitna baaki hai', S()); eq(p.type, 'balance', 'hinglish balance');
p = E.parse('aaj ki bikri dikhao', S()); eq(p.type, 'sales', 'hinglish sales');

// 9. Devanagari / Telugu script
p = E.parse('सुरेश ने 500 कैश दिए', S()); eq(p.customerId, 'c3', 'devanagari suresh'); eq(p.actions[0].method, 'cash', 'devanagari cash');
p = E.parse('లక్ష్మి 2 కిలో చక్కెర అప్పు', S()); eq(p.customerId, 'c4', 'telugu lakshmi'); eq(p.actions[0].amount, 90, 'telugu sugar');

// 10. Sale without customer
p = E.parse('3 packet doodh cash becha', S()); eq(p.actions[0].type, 'sale', 'cash sale'); ok(p.auto, 'sale auto');
r = E.applyTxn(S(), p, {}); eq(E.totals(r.state).cash, 90, 'cash sale total'); eq(r.state.products[2].stock, 17, 'milk stock');

// 11. Reminder
const c = S().customers[0]; const rem = E.buildReminder(c, S().shop, 'hi');
ok(rem.text.includes('₹1,450') && rem.link.startsWith('upi://pay') && rem.link.includes('am=1450'), 'reminder content');

// 11b. Intent inheritance across clauses
p = E.parse('Lakshmi Garu aadha kilo cheeni aur 1 paav tur dal udhaar', S());
eq(p.actions.map(a => a.type), ['credit_sale', 'credit_sale'], 'inherit credit'); eq(p.actions.map(a => a.amount), [22.5, 40], 'inherit amounts'); ok(p.auto, 'inherit auto');
p = E.parse('Suresh 2 sugar', S()); ok(p.issues.some(i => i.type === 'unclear'), 'still unclear alone');

// 11c. Repeating only the unclear part inherits intent
p = E.parse('Suresh ke naam 2 kilo kuch udhaar likh lo', S());
const un = p.issues.find(i => i.type === 'unclear');
p = E.parse('2 kilo tur dal ' + E.intentOf(un.text), S(), { customerId: 'c3' });
eq(p.actions.map(a => a.type), ['credit_sale'], 'repeat inherits udhaar'); eq(p.actions[0].amount, 320, 'repeat amount');

// 12. AI adapter
p = E.fromAI({ intent: 'transaction', customer: 'Suresh', confidence: 0.95, actions: [{ type: 'payment', method: 'upi', amount: 500 }, { type: 'credit_sale', product: 'rice', qty: 1, unit: 'bori' }] }, 'x', S());
eq(p.customerId, 'c3', 'AI customer'); eq(p.actions[1].amount, 1250, 'AI rice');

// 13. Authentication & User Management
const users = [E.DEMO_USER];
let auth = E.authenticateUser(users, '9876543210', '1234');
ok(auth.ok && auth.user.id === 'u_sharma', 'authenticate demo phone');
auth = E.authenticateUser(users, 'sharma', '1234');
ok(auth.ok && auth.user.shopName === 'Sharma Kirana Store', 'authenticate demo alias');
auth = E.authenticateUser(users, 'sharma', '9999');
ok(!auth.ok && auth.error.includes('Incorrect PIN'), 'reject wrong pin');
auth = E.authenticateUser(users, 'unknown_user', '1234');
ok(!auth.ok && auth.error.includes('not found'), 'reject unknown user');

// 14. Registration & validation
let reg = E.registerUser(users, { username: '9876543210', pin: '1111', ownerName: 'Other', shopName: 'Shop' });
ok(!reg.ok && reg.error.includes('already exists'), 'reject duplicate username');
reg = E.registerUser(users, { username: '9988776655', pin: '4321', ownerName: 'Anil Gupta', shopName: 'Gupta Traders', upi: 'gupta@upi' });
ok(reg.ok && reg.user.ownerName === 'Anil Gupta', 'register new user');
let allUsers = reg.users;
auth = E.authenticateUser(allUsers, '9988776655', '4321');
ok(auth.ok && auth.user.shopName === 'Gupta Traders', 'authenticate newly registered user');

// 15. Isolated starter shop state
const guptaShop = E.createStarterShop(reg.user.shopName, reg.user.upi);
eq(guptaShop.shop.name, 'Gupta Traders', 'isolated shop name');
eq(guptaShop.customers.length, 0, 'new shop starts with 0 customers (secure & isolated)');
eq(guptaShop.txns.length, 0, 'new shop starts with 0 transactions');
ok(guptaShop.products.length >= 5, 'starter products populated');

// 16. Colloquial kirana phrasing, common verbs & typo tolerance
p = E.parse('Suresh ko 2 kilo cheeni de diya', S());
ok(p.auto && p.actions.length === 1 && p.actions[0].productId === 'sugar', 'colloquial de diya sale');

p = E.parse('Suresh se 500 mila', S());
ok(p.auto && p.actions.length === 1 && p.actions[0].type === 'payment' && p.actions[0].amount === 500, 'colloquial mila payment');

p = E.parse('Suresh 2 kilo sugar le gaya', S());
ok(p.auto && p.actions.length === 1 && p.actions[0].productId === 'sugar', 'colloquial le gaya');

p = E.parse('Suresh 2 kilo suagr udhaar', S());
ok(p.auto && p.actions.length === 1 && p.actions[0].productId === 'sugar', 'damerau-levenshtein suagr typo');

p = E.parse('సురేష్ కి 2 కిలో చక్కెర ఇచ్చాను', S());
ok(p.auto && p.actions.length === 1 && p.actions[0].productId === 'sugar', 'Telugu script verb ఇచ్చాను');

p = E.parse('सुरेश से 500 मिले', S());
ok(p.auto && p.actions.length === 1 && p.actions[0].type === 'payment' && p.actions[0].amount === 500, 'Hindi script verb मिले');

p = E.parse('Suresh 2 kilo sugar', S());
ok(!p.auto && p.issues.length === 1 && p.issues[0].type === 'unclear' && p.issues[0].reason === 'intent', 'unclear reason intent');
eq(p.issues[0].product.id, 'sugar', 'unclear product attached');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
