/* Anonymous visitor counting for the admin "Insights" tab. No cookies, no names, no identifiers:
   the browser only remembers "already counted today" and sends plain "+1" messages. */
(function () {
  'use strict';
  const TABS = ['home', 'about', 'gallery', 'spectrum', 'members', 'contact', 'register', 'join', 'what-is-spectrum', 'vote'];
  const get = (s, k) => { try { return window[s].getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { window[s].setItem(k, v); } catch (e) { /* private mode */ } };
  /* skip automated browsers, devices that have signed in to the admin portal, and browsers that ask not to be tracked */
  if (navigator.webdriver || get('localStorage', 'sscpc-no-count') || navigator.globalPrivacyControl || location.protocol === 'file:') return;

  function post(data) {
    try {
      return fetch('/api/insights', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true })
        .then(r => r.json()).then(j => !!(j && j.ok)).catch(() => false);
    } catch (e) { return Promise.resolve(false); }
  }
  const send = events => post({ events });
  const count = (m, i, q) => send([q ? { m, i, q } : { m, i }]);
  function source() {
    let host = '';
    try { host = new URL(document.referrer).hostname; } catch (e) { return 'Direct'; }
    if (host === location.hostname) return null;
    const hit = [[/(^|\.)google\./, 'Google'], [/(^|\.)(facebook\.com|fb\.me|messenger\.com)$/, 'Facebook'], [/(^|\.)instagram\.com$/, 'Instagram'],
      [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)tiktok\.com$/, 'TikTok']].find(x => x[0].test(host));
    return hit ? hit[1] : 'Other';
  }
  function device() {
    const touch = matchMedia('(pointer: coarse)').matches, short = Math.min(screen.width, screen.height);
    return !touch ? 'Computer' : short < 600 ? 'Phone' : 'Tablet';
  }

  const tab = () => { const h = location.hash.slice(1); return TABS.indexOf(h) > -1 ? h : 'home'; };
  /* a random number for this open page only, used for "online now"; never saved on the device */
  /* an article page (/articles/:id) is not one of the home page tabs, so it is not counted as one */
  const article = document.querySelector('.art-page h1');
  const sid = article ? undefined : Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);

  const events = [];
  const marks = [];
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); /* Sri Lanka day, same as the server */
  const lastDay = get('localStorage', 'sscpc-counted');
  if (lastDay !== today) {
    events.push({ m: 'visitor', i: '' }, { m: 'device', i: device() }, { m: 'loyalty', i: lastDay ? 'Returning' : 'New' });
    marks.push(['localStorage', 'sscpc-counted', today]);
  }
  if (!get('sessionStorage', 'sscpc-visit')) {
    events.push({ m: 'visit', i: '' });
    const s = source();
    if (s) events.push({ m: 'source', i: s });
    marks.push(['sessionStorage', 'sscpc-visit', '1']);
  }
  let last = tab();
  if (!article) events.push({ m: 'tab', i: last });
  /* "already counted" is remembered only after the server confirms, so a lost connection does not lose the visit */
  post({ events, sid, tab: last }).then(ok => { if (ok) marks.forEach(m => set(m[0], m[1], m[2])); });
  addEventListener('hashchange', () => { const t = tab(); if (t !== last) { last = t; post({ events: [{ m: 'tab', i: t }], sid, tab: t }); } });

  /* time spent: counts only while the page is on screen; each step is reported once per visit */
  const STEPS = [[10, '10s'], [60, '1m'], [180, '3m'], [600, '10m']];
  let secs = +get('sessionStorage', 'sscpc-secs') || 0, beat = 0;
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    secs += 5; beat += 5; set('sessionStorage', 'sscpc-secs', secs);
    const step = STEPS.find(x => x[0] > secs - 5 && x[0] <= secs);
    if (step) count('stay', step[1]);
    if (beat >= 45) { beat = 0; post({ sid, tab: last }); }
  }, 5000);
  document.addEventListener('visibilitychange', () => { beat = 0; post(document.visibilityState === 'visible' ? { sid, tab: last } : { sid, gone: true }); });
  addEventListener('pagehide', () => post({ sid, gone: true }));

  /* taps on contact and social links */
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.closest('.art-share')) return;
    const h = a.getAttribute('href') || '';
    const hit = [[/wa\.me|whatsapp\.com/i, 'WhatsApp'], [/^tel:/i, 'Phone'], [/^mailto:/i, 'Email'], [/facebook\.com/i, 'Facebook'], [/instagram\.com/i, 'Instagram'], [/youtube\.com|youtu\.be/i, 'YouTube']].find(x => x[0].test(h));
    if (hit) count('click', hit[1]);
  }, true);

  if (article) {
    const title = article.textContent.trim().slice(0, 120), share = document.querySelector('.art-share');
    /* each is counted once per visit for each article */
    const once = m => { const k = 'sscpc-' + m + ':' + location.pathname; if (!get('sessionStorage', k)) { set('sessionStorage', k, '1'); count(m, title); } };
    once('article');
    /* "read to the end": the share bar at the bottom has been seen, after at least 15 seconds on screen */
    let shown = 0, atEnd = false;
    if (share && window.IntersectionObserver) new IntersectionObserver(x => { atEnd = x[0].isIntersecting; }).observe(share);
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (++shown >= 15 && atEnd) { once('artread'); clearInterval(timer); }
    }, 1000);
    if (share) share.addEventListener('click', e => { if (e.target.closest('a,button')) once('artshare'); });
  }

  const opened = {};
  const clean = n => String(n || '').trim().slice(0, 120);
  window.SSCPCInsights = {
    album(n) { n = clean(n); if (n && !opened[n]) { opened[n] = 1; count('album', n); } },
    photos(n, q) { n = clean(n); if (n) count('dlphoto', n, q || 1); },
    like(p, on) { count('like', p, on ? 1 : -1); },
    zip(n) { n = clean(n); if (n) count('dlzip', n); },
    pdf(id) { count('pdf', ['join', 'register', 'card', 'tips', 'chat'].indexOf(id) > -1 ? id : 'other'); },
    sent(form) { count('sent', form); }
  };
})();
