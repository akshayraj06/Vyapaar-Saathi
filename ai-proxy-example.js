// Optional AI intent parser: a tiny Cloudflare Worker. The Anthropic API key lives ONLY here (as a secret),
// never in the frontend. Point AI_ENDPOINT in src/app.jsx at this Worker's URL, then rebuild.
// If this endpoint is down or returns anything invalid, the app falls back to the built-in rules parser.
const SYSTEM = `You convert a shopkeeper's spoken sentence (English, Hindi, Telugu, Hinglish or Tenglish) into JSON only.
Schema: {"intent":"transaction"|"cancel"|"other","customer":string|null,"confidence":number,
"actions":[{"type":"payment","method":"cash"|"upi","amount":number} |
{"type":"credit_amount","amount":number} |
{"type":"credit_sale"|"sale","product":"sugar"|"rice"|"milk"|"oil"|"dal","qty":number,"unit":"kg"|"gram"|"paav"|"bori"|"peti"|"packet"|"litre","method":"cash"|"upi"}]}
Rules: never invent amounts or quantities; if unsure lower confidence; "aadha kilo"=0.5 kg; output JSON only.`;

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const { text, customers, products } = await req.json();
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-haiku-5-5', max_tokens: 400, system: SYSTEM,
        messages: [{ role: 'user', content: `Customers: ${customers.join(', ')}\nProducts: ${products.join(', ')}\nSentence: ${text}` }]
      })
    });
    const j = await r.json();
    const out = (j.content && j.content[0] && j.content[0].text) || '{}';
    return new Response(out.match(/\{[\s\S]*\}/)?.[0] || '{}', { headers: { ...cors, 'content-type': 'application/json' } });
  }
};
