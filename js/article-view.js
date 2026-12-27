/* The magazine layout of one article. Used by the server (api/article.js) and by the admin live preview. */
(function (root) {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function paras(t) { return String(t || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean); }
  function p(list) { return list.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join(''); }
  function img(src) { return src ? '<img src="' + esc(String(src).replace(/^images/, '/images')) + '" alt="">' : ''; }
  function view(a) {
    var x = a.extra || {}, body = paras(a.body), half = Math.ceil(body.length / 2), color = /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#0b3a6f';
    /* each picture goes where the editor chose: wide, lt, lm, lb (left column), rt, rb (right column) */
    var at = {};
    [[a.image, x.pos1, 'rt'], [x.photo2, x.pos2, 'lm'], [x.photo3, x.pos3, 'lb']].forEach(function (q) { var k = q[1] || q[2]; at[k] = (at[k] || '') + img(q[0]); });
    function g(k) { return at[k] || ''; }
    var side = x.sideTitle || x.sideText ? '<aside><h2>' + esc(x.sideTitle) + '</h2>' + p(paras(x.sideText)) + '</aside>' : '';
    return '<article class="mag" style="--accent:' + color + '"><div class="mag-sheet"><header class="mag-top"><span>' + esc(x.edition || 'SSCPC EDITION') + '</span><span>' + esc(x.date) + '</span></header>' +
      '<h1>' + esc(a.title) + '</h1>' + g('wide') + '<div class="mag-cols"><div>' + g('lt') + p(body.slice(0, half)) + g('lm') + p(body.slice(half)) + g('lb') +
      '</div><div>' + g('rt') + side + g('rb') + '</div></div></div></article>';
  }
  if (typeof module === 'object') module.exports = view; else root.SSCPCArticle = view;
})(this);
