/* GET /api/article            -> list of published articles (JSON)
   GET /articles/:id           -> the article as a page, with link-preview tags for social media */
const store = require('./_lib/articles');
const view = require('../js/article-view.js');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

module.exports = async (req, res) => {
  const out = (code, type, body) => { res.statusCode = code; res.setHeader('Content-Type', type + '; charset=utf-8'); res.setHeader('Cache-Control', 'no-cache'); res.end(body); };
  try {
    const host = String(req.headers.host || '').replace(/[^\w.:-]/g, ''), site = 'https://' + host;
    const query = new URL(req.url, site).searchParams, id = query.get('id');
    if (query.get('img')) {
      const pic = await store.image(query.get('img'));
      if (!pic) return out(404, 'text/plain', 'Not found');
      res.statusCode = 200; res.setHeader('Content-Type', 'image/jpeg'); res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); return res.end(pic.data);
    }
    if (!id) return out(200, 'application/json', JSON.stringify({ ok: true, articles: await store.list(false) }));
    const a = await store.get(id);
    if (!a) return out(404, 'text/html', '<meta name="viewport" content="width=device-width"><p>Article not found. <a href="/#learn">Back to the site</a></p>');
    const url = site + '/articles/' + a.id, img = a.image ? new URL(a.image.replace(/^images/, '/images'), site).href : site + '/images/logo.png';
    const u = encodeURIComponent(url), t = encodeURIComponent(a.title);
    out(200, 'text/html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.title)} | SSCPC</title><meta name="description" content="${esc(a.summary)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(a.title)}"><meta property="og:description" content="${esc(a.summary)}">
<meta property="og:image" content="${esc(img)}"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Poppins:wght@300;500;600;700&display=swap"><link rel="stylesheet" href="/css/articles.css?v=4"></head><body class="art-page">
<div id="art-progress"></div><header class="art-nav"><a class="art-brand" href="/#home"><img src="/images/logo.png" alt="" width="34" height="34"><b>SSCPC</b></a><nav aria-label="Main"><a href="/#home">Home</a><a href="/#about">About</a><a href="/#spectrum">Spectrum</a><a href="/#gallery">Gallery</a><a href="/#members">Members</a><a href="/#contact">Contact</a></nav><a class="art-btn" href="/#register">Register</a></header>
<main class="wide"><div class="art-crumb"><a class="art-btn ghost art-back" href="/#learn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back to articles</a><a class="art-btn art-go" href="#share"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>Share</a></div>${view(a)}
<nav id="share" class="art-share" aria-label="Share"><b>Enjoyed it? Share this article</b>
<a class="wa" href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener">WhatsApp</a>
<a class="fb" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
<a class="tw" href="https://twitter.com/intent/tweet?text=${t}&url=${u}" target="_blank" rel="noopener">X</a>
<button type="button" class="art-btn" id="copy" data-url="${url}">Copy link</button></nav>
<section class="art-more"><h2>More articles</h2><div class="art-grid" id="art-grid" data-skip="${a.id}"></div></section></main>
<footer class="art-foot"><img src="/images/logo.png" alt="" width="38" height="38"><p>The Photography Club of St. Sylvester’s College</p><p><a href="/#home">Home</a> · <a href="/#gallery">Gallery</a> · <a href="/#contact">Contact</a></p></footer><script src="/js/articles.js?v=2"></script><script src="/js/insights.js?v=5"></script></body></html>`);
  } catch (e) { console.error('[article]', e && e.code); out(500, 'text/plain', 'Articles are unavailable right now.'); }
};
