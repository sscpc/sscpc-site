/* Admin portal "Insights" tab: charts of the anonymous visitor counts. Plain DOM and SVG, no libraries. */
(function () {
  'use strict';
  const TAB_NAMES = { home: 'Home', about: 'About', gallery: 'Gallery', spectrum: 'Spectrum', members: 'Committee', contact: 'Contact', register: 'Registration', join: 'Join us', 'what-is-spectrum': 'What is Spectrum', vote: 'Vote' };
  const NS = 'http://www.w3.org/2000/svg';
  let range = 30;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k])); return e; };
  const num = n => Number(n).toLocaleString('en-GB');
  const dayName = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  let tip;
  function hover(target, text) {
    const show = e => {
      if (!tip) { tip = el('div', 'iv-tip'); document.body.append(tip); }
      tip.textContent = text; tip.hidden = false;
      const r = target.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top;
      tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + 'px';
      tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
    };
    const hide = () => { if (tip) tip.hidden = true; };
    target.addEventListener('pointermove', show); target.addEventListener('pointerleave', hide);
    target.addEventListener('focus', show); target.addEventListener('blur', hide);
    target.setAttribute('tabindex', '0'); target.setAttribute('aria-label', text);
  }

  function card(title, note, wide) {
    const c = el('section', 'iv-card' + (wide ? ' iv-wide' : ''));
    c.append(el('h3', null, title));
    if (note) c.append(el('p', 'iv-note', note));
    return c;
  }
  function table(head, rows) {
    const d = el('details', 'iv-table'), t = el('table');
    d.append(el('summary', null, 'Show as table'), t);
    [head].concat(rows).forEach((r, i) => { const tr = el('tr'); r.forEach(v => tr.append(el(i ? 'td' : 'th', null, v))); t.append(tr); });
    return d;
  }

  /* column chart: one column per day */
  function columns(series) {
    const c = card('Visitors per day', 'Each browser counts once a day.', true);
    const top = Math.max(1, ...series.map(s => s.visitors));
    const step = Math.pow(10, Math.floor(Math.log10(top))), max = Math.max(4, Math.ceil(top / step * 2) / 2 * step);
    const plot = el('div', 'iv-cols'), grid = el('div', 'iv-grid'), bars = el('div', 'iv-bars');
    [max, max / 2, 0].forEach(v => { const l = el('div'); l.style.bottom = (v / max * 100) + '%'; l.append(el('span', null, num(Math.round(v)))); grid.append(l); });
    series.forEach(s => {
      const col = el('div', 'iv-col'), bar = el('i');
      bar.style.height = s.visitors ? Math.max(2, s.visitors / max * 100) + '%' : '0';
      col.append(bar);
      hover(col, dayName(s.day) + ': ' + num(s.visitors) + ' visitors, ' + num(s.views) + ' page views');
      bars.append(col);
    });
    plot.append(grid, bars);
    const axis = el('div', 'iv-axis');
    [series[0], series[Math.floor(series.length / 2)], series[series.length - 1]].forEach(s => axis.append(el('span', null, dayName(s.day))));
    c.append(plot, axis, table(['Day', 'Visitors', 'Page views'], series.slice().reverse().map(s => [dayName(s.day), num(s.visitors), num(s.views)])));
    return c;
  }

  /* horizontal bars, largest first */
  function bars(title, note, rows, unit, nested) {
    const c = card(title, note);
    if (!rows.length) { c.append(el('p', 'iv-empty', 'Nothing counted yet.')); return c; }
    const max = rows[0].n, total = rows.reduce((a, r) => a + r.n, 0), list = el('ul', 'iv-rows');
    rows.forEach(r => {
      const li = el('li'), track = el('span', 'iv-track'), fill = el('i');
      fill.style.width = Math.max(1, r.n / max * 100) + '%'; track.append(fill);
      li.append(el('span', 'iv-label', r.item), track, el('b', null, num(r.n)));
      hover(li, r.item + ': ' + num(r.n) + ' ' + unit + (nested ? '' : ' (' + Math.round(r.n / total * 100) + '%)'));
      list.append(li);
    });
    c.append(list);
    return c;
  }

  /* donut: phone / tablet / computer */
  function donut(title, note, rows) {
    const c = card(title, note);
    const total = rows.reduce((a, r) => a + r.n, 0);
    if (!total) { c.append(el('p', 'iv-empty', 'Nothing counted yet.')); return c; }
    const colour = { Phone: 'var(--iv-1)', Computer: 'var(--iv-2)', Tablet: 'var(--iv-3)', New: 'var(--iv-1)', Returning: 'var(--iv-2)' };
    const wrap = el('div', 'iv-donut'), s = svg('svg', { viewBox: '0 0 120 120', role: 'group', 'aria-label': title }), key = el('ul', 'iv-key');
    const R = 46, LEN = 2 * Math.PI * R;
    let at = 0;
    rows.forEach(r => {
      const part = r.n / total * LEN, gap = rows.length > 1 ? 2 : 0;
      const ring = svg('circle', { cx: 60, cy: 60, r: R, fill: 'none', 'stroke-width': 18, 'stroke-dasharray': Math.max(.5, part - gap) + ' ' + LEN, 'stroke-dashoffset': -at, transform: 'rotate(-90 60 60)' });
      ring.style.stroke = colour[r.item];
      const text = r.item + ': ' + num(r.n) + ' (' + Math.round(r.n / total * 100) + '%)';
      hover(ring, text); s.append(ring); at += part;
      const li = el('li'), dot = el('i'); dot.style.background = colour[r.item];
      li.append(dot, el('span', null, r.item), el('b', null, Math.round(r.n / total * 100) + '%')); key.append(li);
    });
    wrap.append(s, key); c.append(wrap);
    return c;
  }

  /* most liked photos, with a small picture of each */
  function liked(rows) {
    const c = card('Most liked photos', 'Top 10. Likes added in this period, minus likes taken back.', true);
    if (!rows.length) { c.append(el('p', 'iv-empty', 'Nothing counted yet.')); return c; }
    const list = el('ol', 'iv-liked');
    rows.forEach(r => {
      const li = el('li'), a = el('a'), img = el('img'), parts = r.item.split('/'), file = parts.pop();
      a.href = '/' + encodeURI(r.item); a.target = '_blank'; a.rel = 'noopener';
      img.alt = ''; img.loading = 'lazy';
      img.onerror = () => { img.onerror = null; img.src = a.href; };
      img.src = '/' + encodeURI(parts.join('/') + '/thumbs/' + file);
      a.append(img);
      li.append(a, el('b', null, num(r.n) + (r.n === 1 ? ' like' : ' likes')), el('span', null, parts[parts.length - 1] + ' · ' + file));
      list.append(li);
    });
    c.append(list);
    return c;
  }

  const PDF_NAMES = { join: 'Membership application', register: 'Visitor registration', card: 'Card', tips: 'Photo tips', chat: 'Chat copy', other: 'Other' };
  const STAY_NAMES = [['10s', '10 seconds or more'], ['1m', '1 minute or more'], ['3m', '3 minutes or more'], ['10m', '10 minutes or more']];
  const FORM_TABS = [['Join us', 'join', 'join'], ['Contact', 'contact', 'contact'], ['Registration', 'register', 'registration']];
  const hourName = h => (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
  const get = (rows, item) => { const r = rows.find(x => x.item === item); return r ? r.n : 0; };
  const named = (rows, names) => rows.map(r => ({ item: names[r.item] || r.item, n: r.n }));
  const heading = text => el('h2', 'iv-h', text);
  const layout = (...cards) => { const g = el('div', 'iv-layout'); g.append(...cards); return g; };

  /* small column chart for a fixed set of buckets (hours, weekdays) */
  function buckets(title, note, list, unit) {
    const c = card(title, note, true), max = Math.max(...list.map(x => x.v));
    if (!max) { c.append(el('p', 'iv-empty', 'Nothing counted yet.')); return c; }
    const plot = el('div', 'iv-mini'), axis = el('div', 'iv-axis iv-ax0');
    list.forEach(x => { const col = el('div', 'iv-col'), bar = el('i'); bar.style.height = x.v ? Math.max(2, x.v / max * 100) + '%' : '0'; col.append(bar); hover(col, x.name + ': ' + num(x.v) + ' ' + unit); plot.append(col); axis.append(el('span', null, x.tick)); });
    c.append(plot, axis, table(['When', unit], list.map(x => [x.name, num(x.v)])));
    return c;
  }
  function forms(d) {
    const c = card('Forms', 'How often each form page was opened, and how many forms were sent.'), t = el('table', 'iv-plain');
    [['Form', 'Opened', 'Sent', 'Sent per 100 opens']].concat(FORM_TABS.map(([n, tabId, form]) => {
      const o = get(d.tabs, tabId), s = get(d.sent, form);
      return [n, num(o), num(s), o ? String(Math.min(100, Math.round(s / o * 100))) : '-'];
    })).forEach((r, i) => { const tr = el('tr'); r.forEach(v => tr.append(el(i ? 'td' : 'th', null, v))); t.append(tr); });
    c.append(t);
    return c;
  }
  function weekdays(d) {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], sum = [0, 0, 0, 0, 0, 0, 0], days = [0, 0, 0, 0, 0, 0, 0];
    d.series.filter(s => s.day >= d.first).forEach(s => { const w = new Date(s.day + 'T00:00:00Z').getUTCDay(); sum[w] += s.visitors; days[w]++; });
    return names.map((n, w) => ({ name: n, tick: n.slice(0, 3), v: days[w] ? Math.round(sum[w] / days[w] * 10) / 10 : 0 }));
  }
  function summary(d, hours, week) {
    const out = [], t = d.totals;
    const top = list => list.reduce((a, b) => (b.v > a.v ? b : a), list[0]);
    if (top(hours).v) out.push('Busiest time of day: ' + top(hours).name + '.');
    if (d.days > 7 && top(week).v) out.push('Busiest day of the week: ' + top(week).name + '.');
    if (d.sources.length) out.push('Most common way in: ' + d.sources[0].item + '.');
    if (d.photoDownloads.length) out.push('Most downloaded album: ' + d.photoDownloads[0].item + ' (' + num(d.photoDownloads[0].n) + ' photos).');
    if (t.visits) out.push(Math.min(100, Math.round(get(d.stay, '1m') / t.visits * 100)) + '% of visits lasted a minute or more.');
    return out;
  }
  function csv(d) {
    const q = v => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['Section', 'Item', 'Count']];
    d.series.forEach(s => ['visitors', 'visits', 'views', 'downloads'].forEach(k => rows.push(['Daily ' + k, s.day, s[k]])));
    ['tabs', 'sources', 'devices', 'loyalty', 'hours', 'stay', 'albums', 'photoDownloads', 'zipDownloads', 'likedPhotos', 'articleReads', 'articleFinished', 'articleShares', 'pdfs', 'sent', 'clicks'].forEach(k => d[k].forEach(r => rows.push([k, r.item, r.n])));
    const a = el('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
    a.download = 'sscpc-insights-' + d.series[d.series.length - 1].day + '.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function draw(body, d) {
    const t = d.totals, p = d.previous, label = d.days === 1 ? 'today' : 'last ' + d.days + ' days';
    const live = el('div', 'iv-card iv-live'), dot = el('i');
    live.append(dot, el('strong', null, num(d.online.n)), el('span', null, (d.online.n === 1 ? 'person' : 'people') + ' online now' +
      (d.online.n ? ': ' + d.online.tabs.map(r => (TAB_NAMES[r.item] || r.item) + ' ' + r.n).join(', ') : '')));
    const tiles = el('div', 'iv-tiles');
    [['Visitors', 'visitors'], ['Visits', 'visits'], ['Page views', 'views'], ['Photos downloaded', 'photos'], ['ZIP downloads', 'zips'], ['PDF downloads', 'pdfs'], ['Forms sent', 'sent'], ['Photo likes', 'likes'], ['Article reads', 'reads']].forEach(([k, key]) => {
      const x = el('div', 'iv-tile'); x.append(el('small', null, k + ', ' + label), el('strong', null, num(t[key])));
      if (p && p[key]) { const c = Math.round((t[key] - p[key]) / p[key] * 100); x.append(el('em', null, (c > 0 ? '▲ ' : c < 0 ? '▼ ' : '') + Math.abs(c) + '% on the period before')); }
      tiles.append(x);
    });
    const x = el('div', 'iv-tile'); x.append(el('small', null, 'Pages per visit'), el('strong', null, t.visits ? (t.views / t.visits).toFixed(1) : '-')); tiles.append(x);

    const hours = []; for (let h = 0; h < 24; h++) hours.push({ name: hourName(h) + ' to ' + hourName((h + 1) % 24), tick: h % 3 ? '' : hourName(h).replace(' ', ''), v: get(d.hours, (h < 10 ? '0' : '') + h) });
    const week = weekdays(d), notes = summary(d, hours, week), parts = [live, tiles];
    if (notes.length) { const c = el('div', 'iv-card iv-notes'), ul = el('ul'); c.append(el('h3', null, 'What stands out')); notes.forEach(n => ul.append(el('li', null, n))); c.append(ul); parts.push(c); }
    parts.push(heading('Visitors'));
    if (d.days > 1) parts.push(columns(d.series));
    parts.push(layout(buckets('Time of day', 'Visits by the hour they started (Sri Lanka time).', hours, 'visits'), buckets('Day of the week', 'Average visitors on each day.', week, 'visitors'),
      donut('Phone or computer', 'Share of daily visitors.', d.devices), donut('New or returning', 'Returning: visited on an earlier day in the same browser.', d.loyalty),
      bars('Where visitors come from', 'Counted once per visit.', d.sources, 'visits'),
      bars('How long they stay', 'Visits that reached each length.', STAY_NAMES.filter(s => get(d.stay, s[0])).map(s => ({ item: s[1], n: get(d.stay, s[0]) })), 'visits', true)));
    parts.push(heading('Likes'), layout(liked(d.likedPhotos || [])));
    parts.push(heading('Articles'), layout(
      bars('Most read articles', 'Times each article was opened.', d.articleReads || [], 'reads'),
      bars('Read to the end', 'Reached the bottom after at least 15 seconds.', d.articleFinished || [], 'readers'),
      bars('Shared from the article page', 'Visits where a share button was pressed.', d.articleShares || [], 'shares')));
    parts.push(heading('Downloads'), layout(
      bars('Photos downloaded by album', 'Single photos and photos inside ZIP files.', d.photoDownloads, 'photos'),
      bars('Album ZIP downloads', 'Times a ZIP was downloaded.', d.zipDownloads, 'downloads'),
      bars('PDF downloads', 'By document.', named(d.pdfs, PDF_NAMES), 'downloads')));
    parts.push(heading('What people do'), layout(
      bars('Most visited tabs', 'Times each tab was opened.', named(d.tabs, TAB_NAMES), 'views'),
      bars('Most opened albums', 'Top 10 in the gallery.', d.albums, 'opens'),
      bars('Contact and social links', 'Taps on each kind of link.', d.clicks, 'taps'),
      forms(d)));
    const open = [...body.querySelectorAll('details')].map(e => e.open);
    body.replaceChildren(...parts);
    body.querySelectorAll('details').forEach((e, i) => { e.open = !!open[i]; });
  }

  window.SSCPCInsightsView = function () {
    const root = el('div', 'iv'), bar = el('div', 'iv-bar'), body = el('div'), stamp = el('span', 'iv-stamp');
    let turn = 0, data = null, touched = Date.now(), shown = false;
    async function load(quiet) {
      const mine = ++turn;
      bar.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.days === range)));
      if (!quiet) { body.replaceChildren(el('p', 'iv-empty', 'Loading…')); if (tip) tip.hidden = true; }
      try {
        const r = await window.SSCPC_AUTH.admin('insights', { days: range });
        if (mine !== turn) return;
        if (!r || !r.ok) throw new Error('failed');
        data = r.report;
        if (tip) tip.hidden = true;
        draw(body, data);
        stamp.textContent = 'Updated ' + new Date().toLocaleTimeString('en-GB');
      } catch (e) {
        if (mine !== turn) return;
        if (quiet) stamp.textContent = 'Could not update. Press Refresh.';
        else body.replaceChildren(el('p', 'iv-empty', 'Could not load the numbers. Press Refresh to try again.'));
      }
    }
    [[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']].forEach(([n, t]) => { const b = el('button', 'chip', t); b.type = 'button'; b.dataset.days = n; b.onclick = () => { touched = Date.now(); range = n; load(); }; bar.append(b); });
    const again = el('button', 'btn ghost sm', 'Refresh'); again.type = 'button'; again.onclick = () => { touched = Date.now(); load(); };
    const out = el('button', 'btn ghost sm', 'Export CSV'); out.type = 'button'; out.onclick = () => { if (data) csv(data); };
    bar.append(again, out, stamp);
    root.append(bar, el('p', 'iv-note', 'Updates every 30 seconds while you are using it. Anonymous totals only. Devices that have signed in to this portal are not counted.'), body);
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(ev => root.addEventListener(ev, () => { touched = Date.now(); }, { passive: true }));
    /* stops after 10 idle minutes, so an unattended screen can still be signed out */
    const timer = setInterval(() => {
      if (root.isConnected) shown = true; else { if (shown) clearInterval(timer); return; }
      if (document.visibilityState !== 'visible' || root.offsetParent === null) return;
      if (Date.now() - touched > 600000) { stamp.textContent = 'Paused. Press Refresh to continue.'; return; }
      load(true);
    }, 30000);
    load();
    return root;
  };
})();
