/* Anonymous visitor counts for the admin "Insights" tab. Only daily totals are stored:
   no names, no IP addresses, no cookies, nothing that can point to one person.
   The table is created on first use, so no SQL has to be run by hand. */
let pool;
function pg(text, params) {
  if (!pool) pool = new (require('pg').Pool)({ connectionString: process.env.DATABASE_URL, max: 2, idleTimeoutMillis: 10000, connectionTimeoutMillis: 8000 });
  return pool.query(text, params);
}

const TABS = ['home', 'about', 'gallery', 'spectrum', 'members', 'contact', 'register', 'join', 'what-is-spectrum', 'vote'];
const SOURCES = ['Direct', 'Google', 'Facebook', 'Instagram', 'WhatsApp', 'YouTube', 'TikTok', 'Other'];
const DEVICES = ['Phone', 'Tablet', 'Computer'];
const PDFS = ['join', 'register', 'card', 'tips', 'chat', 'other'];
const FORMS = ['join', 'contact', 'registration'];
const LINKS = ['WhatsApp', 'Phone', 'Email', 'Facebook', 'Instagram', 'YouTube'];
const STAY = ['10s', '1m', '3m', '10m'];
const name = i => i.length > 0 && i.length <= 120 && !/[\u0000-\u001f<>]/.test(i);
const one = list => i => list.indexOf(i) > -1;
const VALID = {
  visitor: i => i === '', visit: i => i === '', loyalty: one(['New', 'Returning']),
  tab: one(TABS), source: one(SOURCES), device: one(DEVICES), stay: one(STAY),
  pdf: one(PDFS), sent: one(FORMS), click: one(LINKS),
  album: name, dlphoto: name, dlzip: name, article: name, artread: name, artshare: name,
  like: i => i.length <= 120 && /^images\/[\w\/.() -]+$/.test(i) && i.indexOf('..') < 0
};
const NAMED = ['album', 'dlphoto', 'dlzip', 'like', 'article', 'artread', 'artshare']; /* free text: capped per day so junk cannot fill the database */
const MAX_NAMES_PER_DAY = 300;
const ONLINE_SECONDS = 100;

/* Sri Lanka calendar day and hour */
const local = t => new Date(t + 5.5 * 3600e3).toISOString();
const dayOf = t => local(t).slice(0, 10);

function createInsights(query) {
  let ready = null;
  const table = () => ready || (ready = (async () => {
    await query('create table if not exists insights (day date not null, metric text not null, item text not null, n integer not null default 0, primary key (day, metric, item))');
    await query('create table if not exists insights_online (sid text primary key, tab text not null, seen timestamptz not null)');
  })().catch(e => { ready = null; throw e; }));

  async function add(day, m, item, q) {
    if (NAMED.indexOf(m) > -1) {
      await query(
        'insert into insights (day, metric, item, n) select $1::date, $2::text, $3::text, $4::int where exists (select 1 from insights where day = $1::date and metric = $2::text and item = $3::text) ' +
        'or (select count(*) from insights where day = $1::date and metric = $2::text) < $5::int on conflict (day, metric, item) do update set n = insights.n + excluded.n', [day, m, item, q, MAX_NAMES_PER_DAY]);
    } else {
      await query('insert into insights (day, metric, item, n) values ($1::date, $2, $3, $4::int) on conflict (day, metric, item) do update set n = insights.n + excluded.n', [day, m, item, q]);
    }
  }

  return {
    async record(events, now) {
      const good = (Array.isArray(events) ? events.slice(0, 8) : []).filter(e => e && typeof e.m === 'string' && typeof e.i === 'string' && Object.prototype.hasOwnProperty.call(VALID, e.m) && VALID[e.m](e.i));
      if (!good.length) return 0;
      await table();
      const day = dayOf(now);
      for (const e of good) {
        const q = e.m === 'like' && e.q === -1 ? -1 : e.m === 'dlphoto' && Number.isInteger(e.q) ? Math.min(150, Math.max(1, e.q)) : 1; /* -1: a like taken back */ /* one ZIP part holds at most 150 photos */
        await add(day, e.m, e.i, q);
        if (e.m === 'visit') await add(day, 'hour', local(now).slice(11, 13), 1); /* the server's clock, not the visitor's */
      }
      return good.length;
    },

    /* "online now": a random number per open page, forgotten within minutes */
    async presence(sid, tab, gone, now) {
      if (typeof sid !== 'string' || !/^[a-z0-9]{8,40}$/.test(sid)) return;
      await table();
      if (gone) { await query('delete from insights_online where sid = $1', [sid]); return; }
      if (TABS.indexOf(tab) < 0) return;
      await query('insert into insights_online (sid, tab, seen) values ($1, $2, $3) on conflict (sid) do update set tab = excluded.tab, seen = excluded.seen', [sid, tab, new Date(now).toISOString()]);
    },

    async report(days, now) {
      const span = [1, 7, 30, 90].indexOf(days) > -1 ? days : 30;
      const to = dayOf(now), from = dayOf(now - (span - 1) * 864e5);
      const prevTo = dayOf(now - span * 864e5), prevFrom = dayOf(now - (2 * span - 1) * 864e5);
      await table();
      await query('delete from insights_online where seen < $1', [new Date(now - 600e3).toISOString()]);
      const sumBy = async (a, b) => (await query('select metric, item, sum(n)::int as n from insights where day between $1::date and $2::date group by metric, item order by n desc, item', [a, b])).rows;
      const items = await sumBy(from, to), before = await sumBy(prevFrom, prevTo);
      const daily = (await query("select to_char(day, 'YYYY-MM-DD') as day, metric, sum(n)::int as n from insights where day between $1::date and $2::date group by day, metric", [from, to])).rows;
      const first = (await query("select to_char(min(day), 'YYYY-MM-DD') as day from insights")).rows[0].day || to;
      const online = (await query('select tab as item, count(*)::int as n from insights_online where seen >= $1 group by tab order by n desc, tab', [new Date(now - ONLINE_SECONDS * 1000).toISOString()])).rows;
      const pick = m => items.filter(r => r.metric === m).map(r => ({ item: r.item, n: r.n }));
      const totals = rows => {
        const t = m => rows.filter(r => r.metric === m).reduce((x, r) => x + r.n, 0);
        return { visitors: t('visitor'), visits: t('visit'), views: t('tab'), photos: t('dlphoto'), zips: t('dlzip'), pdfs: t('pdf'), sent: t('sent'), likes: Math.max(0, t('like')), reads: t('article') };
      };
      const series = [];
      for (let k = span - 1; k >= 0; k--) {
        const d = dayOf(now - k * 864e5);
        const at = m => { const r = daily.find(x => x.day === d && x.metric === m); return r ? r.n : 0; };
        series.push({ day: d, visitors: at('visitor'), visits: at('visit'), views: at('tab'), downloads: at('dlphoto') + at('pdf') });
      }
      return {
        days: span, first, series, totals: totals(items),
        previous: first <= prevFrom ? totals(before) : null, /* only compare with a period that was fully counted */
        online: { n: online.reduce((x, r) => x + r.n, 0), tabs: online },
        tabs: pick('tab'), sources: pick('source'), devices: pick('device'), loyalty: pick('loyalty'), hours: pick('hour'), stay: pick('stay'),
        albums: pick('album').slice(0, 10), photoDownloads: pick('dlphoto').slice(0, 10), zipDownloads: pick('dlzip').slice(0, 10),
        likedPhotos: pick('like').filter(r => r.n > 0).slice(0, 10),
        articleReads: pick('article'), articleFinished: pick('artread'), articleShares: pick('artshare'),
        pdfs: pick('pdf'), sent: pick('sent'), clicks: pick('click')
      };
    }
  };
}

module.exports = Object.assign(createInsights(pg), { createInsights });
