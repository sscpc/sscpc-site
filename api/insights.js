/* Public endpoint: the website reports anonymous counts here. It can only add to totals, never read them
   (the admin portal reads them through /api/admin, which needs a signed-in user). */
const crypto = require('crypto');
const { send, sameOrigin, isJson, readBody, ipKey } = require('./_lib/http');
const insights = require('./_lib/insights');

/* light flood protection, held in memory only; the key is a random-salted hash and is never stored */
const salt = crypto.randomBytes(32);
const seen = new Map();
function tooMany(key, now) {
  if (seen.size > 5000) seen.clear();
  const s = seen.get(key);
  if (!s || now - s.t > 60000) { seen.set(key, { t: now, n: 1 }); return false; }
  return ++s.n > 1500; /* generous: a whole school can share one internet address */
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return send(res, 405, { ok: false }, { Allow: 'POST' });
    if (!sameOrigin(req) || !isJson(req)) return send(res, 403, { ok: false });
    if (!process.env.DATABASE_URL) return send(res, 200, { ok: false });
    if (/bot|crawl|spider|preview|headless/i.test(String(req.headers['user-agent'] || ''))) return send(res, 200, { ok: true });
    const now = Date.now();
    if (tooMany(ipKey(req, salt), now)) return send(res, 429, { ok: false });
    let body;
    try { body = await readBody(req, 2048); } catch (e) { return send(res, 400, { ok: false }); }
    if (body && body.sid) await insights.presence(body.sid, body.tab, body.gone === true, now);
    await insights.record(body && body.events, now);
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error('[insights]', (e && (e.code || e.message)) || 'unknown');
    return send(res, 200, { ok: false }); /* counting must never disturb the website */
  }
};
