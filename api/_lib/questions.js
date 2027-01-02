/* What visitors ask the AI assistant. No names or IP addresses; emails and phone numbers are masked; deleted after 30 days.
   The table is created on first use in the same PostgreSQL database as the admin accounts (DATABASE_URL). */
let pool, ready;
async function db(q, p) {
  if (!pool) pool = new (require('pg').Pool)({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 2500, query_timeout: 2500 });
  if (!ready) ready = pool.query('CREATE TABLE IF NOT EXISTS chat_questions (id BIGSERIAL PRIMARY KEY, at TIMESTAMPTZ NOT NULL DEFAULT now(), q TEXT NOT NULL)').catch(e => { ready = null; throw e; });
  await ready;
  return pool.query(q, p);
}
const mask = t => String(t).replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]').replace(/\+?\d(?:[\s-]?\d){6,}/g, '[number]').slice(0, 500);
async function add(text) {
  if (!process.env.DATABASE_URL || !text) return;
  await db('INSERT INTO chat_questions (q) VALUES ($1)', [mask(text)]);
}
async function list() {
  await db("DELETE FROM chat_questions WHERE at < now() - interval '30 days'");
  return (await db('SELECT id, at, q FROM chat_questions ORDER BY id DESC LIMIT 500')).rows;
}
async function clear() { await db('DELETE FROM chat_questions'); }
module.exports = { add, list, clear, mask };
