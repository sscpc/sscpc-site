(function () {
  var $ = function (i) { return document.getElementById(i); }, csrf = '', id = '', F = ['title', 'summary', 'image', 'body'], X = ['edition', 'date', 'photo2', 'photo3', 'sideTitle', 'sideText', 'color', 'pos1', 'pos2', 'pos3'], DEF = { color: '#0b3a6f', pos1: 'rt', pos2: 'lm', pos3: 'lb' };
  function call(url, data) {
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(data) }).then(function (r) { return r.json(); });
  }
  /* live preview of the card and the article while typing */
  function current() {
    var a = { extra: {} };
    F.forEach(function (k) { a[k] = $(k).value; }); X.forEach(function (k) { a.extra[k] = $(k).value; });
    return a;
  }
  function preview() { $('preview').innerHTML = window.SSCPCArticle(current()); } /* all text is escaped by the view */
  F.concat(X).forEach(function (k) { $(k).addEventListener('input', preview); $(k).addEventListener('change', preview); });
  function edit(a) {
    var x = a.extra || {}; id = a.id || '';
    F.forEach(function (k) { $(k).value = a[k] || ''; });
    X.forEach(function (k) { $(k).value = x[k] || DEF[k] || ''; });
    $('published').checked = !!a.published; preview();
  }
  /* choose a file: shrink it in the browser, upload it, and put its link in the box */
  Array.prototype.forEach.call(document.querySelectorAll('[data-for]'), function (input) {
    input.onchange = function () {
      var file = input.files[0]; if (!file) return;
      var pic = new Image(), local = URL.createObjectURL(file);
      pic.onload = function () {
        var k = Math.min(1, 1400 / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
        c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k);
        c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); URL.revokeObjectURL(local);
        $('msg').textContent = 'Uploading picture…';
        call('/api/admin', { action: 'articles.upload', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] }).then(function (d) {
          if (!d.ok) return fail(d);
          $(input.dataset.for).value = d.url; input.value = ''; $('msg').textContent = 'Picture added. Press Save article.'; preview();
        }).catch(fail);
      };
      pic.onerror = function () { fail({ message: 'That file is not a picture this browser can open.' }); };
      pic.src = local;
    };
  });
  function fail(d) { $('msg').textContent = (d && d.message) || 'Something went wrong. Please try again.'; }
  function load() {
    return call('/api/admin', { action: 'articles.list' }).then(function (d) {
      if (!d.ok) return fail(d);
      $('editor').hidden = false; $('list').textContent = '';
      function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
      if (!d.articles.length) $('list').appendChild(make('li', 'none', 'No articles yet. Fill in the form below to write the first one.'));
      d.articles.forEach(function (a) {
        var li = make('li'), pic = make(a.image ? 'img' : 'span', 'thumb'), info = make('div', 'info');
        if (a.image) { pic.src = a.image.replace(/^images/, '/images'); pic.alt = ''; }
        info.append(make('b', '', a.title), make('span', 'chip' + (a.published ? ' live' : ''), a.published ? 'Published' : 'Draft'));
        var e = make('button', 'btn ghost', 'Edit'), x = make('button', 'btn ghost danger', 'Delete');
        e.onclick = function () { edit(a); document.querySelector('.split').scrollIntoView({ behavior: 'smooth' }); };
        x.onclick = function () {
          if (x.textContent === 'Delete') { x.textContent = 'Press again'; return; }
          call('/api/admin', { action: 'articles.delete', id: a.id }).then(load, fail);
        };
        li.append(pic, info, e);
        if (a.published) {
          var share = make('button', 'btn ghost', 'Share'), url = location.origin + '/articles/' + a.id;
          share.onclick = function () {
            if (navigator.share) navigator.share({ title: a.title, text: a.summary, url: url }).catch(function () {});
            else navigator.clipboard.writeText(url).then(function () { share.textContent = 'Link copied'; });
          };
          li.appendChild(share);
        }
        li.appendChild(x); $('list').appendChild(li);
      });
    });
  }
  $('new').onclick = function () { edit({}); };
  $('save').onclick = function () {
    var a = current(); a.action = 'articles.save'; a.id = id; a.published = $('published').checked;
    $('save').disabled = true;
    call('/api/admin', a).then(function (d) {
      if (!d.ok) return fail(d);
      edit({}); $('msg').textContent = 'Saved.'; return load();
    }).catch(fail).then(function () { $('save').disabled = false; });
  };
  /* one-time copy of the old lessons (js/data.js) into drafts; titles already there are skipped */
  $('import').onclick = function () {
    $('import').disabled = true; $('msg').textContent = 'Importing…';
    call('/api/admin', { action: 'articles.list' }).then(function (d) {
      var have = d.articles.map(function (a) { return a.title; });
      return LEARN.filter(function (l) { return have.indexOf(l.title) < 0; }).reduce(function (p, l) {
        return p.then(function () {
          var body = l.summary + '\n\n' + (l.facts || []).map(function (x) { return '• ' + x; }).join('\n') + (l.tryIt ? '\n\nTry it: ' + l.tryIt : '');
          return call('/api/admin', { action: 'articles.save', title: l.title, summary: l.summary, body: body, image: (l.photos && l.photos[0] && l.photos[0].photo) || '', published: false })
            .then(function (r) { if (!r.ok) throw r; });
        });
      }, Promise.resolve());
    }).then(function () { $('msg').textContent = 'Imported as drafts. Edit each one, tick Published and save.'; return load(); }, fail)
      .then(function () { $('import').disabled = false; });
  };
  preview();
  call('/api/auth', { action: 'session' }).then(function (s) {
    if (!s.authenticated) return fail({ message: 'Sign in to the admin portal first, then open this page again.' });
    csrf = s.csrf; $('msg').textContent = ''; var u = s.user || {}; $('who').textContent = u.fullName || u.username || 'Signed in'; $('who').classList.add('live'); return load();
  }).catch(fail);
})();
