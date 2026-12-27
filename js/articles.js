/* Article cards on the home page, and the Copy link button on an article. */
(function () {
  var copy = document.getElementById('copy');
  if (copy) copy.onclick = function () {
    navigator.clipboard.writeText(copy.dataset.url).then(function () { copy.textContent = 'Copied'; }, function () { prompt('Copy this link', copy.dataset.url); });
  };
  var bar = document.getElementById('art-progress');
  if (bar) addEventListener('scroll', function () {
    var max = document.documentElement.scrollHeight - innerHeight; bar.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 100) + '%';
  }, { passive: true });
  var grid = document.getElementById('art-grid');
  if (!grid) return;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  fetch('/api/article').then(function (r) { return r.json(); }).then(function (d) {
    var skip = grid.dataset.skip, list = d.articles.filter(function (a) { return String(a.id) !== skip; });
    if (skip) list = list.slice(0, 3);
    if (!list.length) { if (skip) grid.parentNode.hidden = true; else grid.appendChild(el('p', 'art-none', 'New articles are coming soon.')); }
    list.forEach(function (a) {
      var card = el('article', 'art-card'), url = '/articles/' + a.id;
      var pic = el('a', 'art-pic'); pic.href = url; pic.setAttribute('aria-label', a.title);
      if (a.image) { var i = el('img'); i.src = a.image.replace(/^images/, '/images'); i.alt = ''; i.loading = 'lazy'; pic.appendChild(i); } else pic.appendChild(el('span', '', 'SSCPC'));
      var body = el('div', 'art-info'), h = el('h3'), t = el('a', '', a.title), row = el('div', 'art-actions');
      t.href = url; h.appendChild(t);
      var read = el('a', 'art-btn', 'Read article'); read.href = url;
      var share = el('button', 'art-btn ghost', 'Share'); share.type = 'button';
      share.onclick = function () {
        var full = location.origin + url;
        if (navigator.share) navigator.share({ title: a.title, url: full }).catch(function () {});
        else navigator.clipboard.writeText(full).then(function () { share.textContent = 'Link copied'; }, function () { location.href = url + '#share'; });
      };
      row.append(read, share);
      body.append(el('time', '', new Date(a.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })), h, el('p', '', a.summary), row);
      card.append(pic, body); grid.appendChild(card);
    });
  }).catch(function () {});
})();
