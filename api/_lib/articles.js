/* Club articles, stored in PostgreSQL (table created on first use). */
let pool, ready;
async function db(q, p) {
  if (!pool) pool = new (require('pg').Pool)({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 8000 });
  if (!ready) ready = pool.query(`create table if not exists articles (id bigserial primary key, title text not null, summary text not null default '',
    body text not null, image text not null default '', published boolean not null default false, created_at timestamptz not null default now());
    alter table articles add column if not exists extra jsonb not null default '{}';
    create table if not exists article_images (id bigserial primary key, data bytea not null)`).catch(e => { ready = null; throw e; });
  await ready;
  return (await pool.query(q, p)).rows;
}
const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
module.exports = {
  list: all => db('select id, title, summary, image, published, created_at' + (all ? ', body, extra' : '') + ' from articles' + (all ? '' : ' where published') + ' order by created_at desc limit 100'),
  get: async id => /^\d{1,12}$/.test(id) ? (await db('select * from articles where id = $1 and published', [id]))[0] : undefined,
  async save(a) {
    const x = a.extra || {}, extra = {};
    for (const [k, n] of [['edition', 60], ['date', 40], ['sideTitle', 100], ['sideText', 8000], ['photo2', 500], ['photo3', 500], ['color', 7], ['pos1', 4], ['pos2', 4], ['pos3', 4]]) extra[k] = clean(x[k], n);
    const v = [clean(a.title, 150), clean(a.summary, 300), clean(a.body, 20000), clean(a.image, 500), a.published === true];
    if (!v[0] || !v[2]) return 'Add a title and the article text.';
    if ([v[3], extra.photo2, extra.photo3].some(u => u && !/^(https:\/\/|\/?images\/|\/api\/article\?img=)[^\s"'<>]+$/.test(u))) return 'The picture must be an https:// link or an images/ path.';
    if (/^\d+$/.test(String(a.id || ''))) await db('update articles set title=$1, summary=$2, body=$3, image=$4, published=$5, extra=$6 where id=$7', v.concat(JSON.stringify(extra), a.id));
    else await db('insert into articles (title, summary, body, image, published, extra) values ($1,$2,$3,$4,$5,$6)', v.concat(JSON.stringify(extra)));
    return '';
  },
  /* uploaded pictures: the editor shrinks them to JPEG before sending */
  async upload(b64) {
    const data = Buffer.from(String(b64 || ''), 'base64');
    if (data.length > 1500000 || data[0] !== 0xff || data[1] !== 0xd8) return null;
    return '/api/article?img=' + (await db('insert into article_images (data) values ($1) returning id', [data]))[0].id;
  },
  image: async id => /^\d{1,12}$/.test(id) ? (await db('select data from article_images where id = $1', [id]))[0] : undefined,
  remove: id => /^\d+$/.test(String(id)) ? db('delete from articles where id = $1', [id]) : null
};
