/* Article cards on the home page, and the Copy link button on an article. */
(function () {
  var copy = document.getElementById('copy');
  if (copy) copy.onclick = function () {
    navigator.clipboard.writeText(copy.dataset.url).then(function () { copy.textContent = 'Copied'; }, function () { prompt('Copy this link', copy.dataset.url); });
  };
  var grid = document.getElementById('art-grid');
  if (!grid) return;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  fetch('/api/article').then(function (r) { return r.json(); }).then(function (d) {
    d.articles.forEach(function (a) {
      var card = el('a', 'art-card'); card.href = '/articles/' + a.id;
      if (a.image) { var i = el('img'); i.src = a.image.replace(/^images/, '/images'); i.alt = ''; i.loading = 'lazy'; card.appendChild(i); }
      card.append(el('b', '', a.title), el('span', '', a.summary), el('em', '', 'Read and share →'));
      grid.appendChild(card);
    });
  }).catch(function () {});
})();
