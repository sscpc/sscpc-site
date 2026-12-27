/* Articles tab of the admin portal: window.SSCPCArticlesView(lessons) returns the tab's content. */
(function () {
  var view;
  window.SSCPCArticlesView = function (lessons) {
    if (view) return view; /* kept, so unsaved typing survives switching tabs */
    var root = document.createElement('div'); root.className = 'artb';
    root.innerHTML = "<p data-k=\"msg\" role=\"status\">Loading…</p>\n<div data-k=\"editor\" hidden>\n<section class=\"box\"><div class=\"row\"><h2>Your articles</h2><button class=\"btn ghost sm\" data-k=\"import\" type=\"button\">Import photography tips</button><button class=\"btn sm\" data-k=\"new\" type=\"button\">+ New article</button></div><ul data-k=\"list\"></ul></section>\n<div class=\"split\"><div>\n<section class=\"box\"><h2><i>1</i>Story</h2><label class=\"f\">Title<input class=\"in\" data-k=\"title\" maxlength=\"150\" placeholder=\"Article title\"></label><label class=\"f\">Short summary<textarea class=\"in\" data-k=\"summary\" rows=\"2\" maxlength=\"300\" placeholder=\"Shown on the card and when shared\"></textarea></label><div class=\"two\"><label class=\"f\">Edition label<input class=\"in\" data-k=\"edition\" maxlength=\"60\" placeholder=\"PHOTOGRAPHY EDITION\"></label><label class=\"f\">Date<input class=\"in\" data-k=\"date\" maxlength=\"40\" placeholder=\"DECEMBER 2026\"></label></div><label class=\"f\">Article text<textarea class=\"in\" data-k=\"body\" rows=\"10\" maxlength=\"20000\" placeholder=\"Leave an empty line between paragraphs\"></textarea></label></section>\n<section class=\"box\"><h2><i>2</i>Photos</h2><div class=\"pic\"><b>Cover</b><label class=\"drop\">Choose a photo<input type=\"file\" accept=\"image/*\" data-for=\"image\"></label><input class=\"in\" data-k=\"image\" maxlength=\"500\" placeholder=\"or paste a link\" aria-label=\"Cover link\"><label class=\"f\">Place on page<select class=\"in\" data-k=\"pos1\"><option value=\"wide\">Wide, under the title</option><option value=\"lt\">Left column, top</option><option value=\"lm\">Left column, middle</option><option value=\"lb\">Left column, bottom</option><option value=\"rt\" selected>Right column, above the box</option><option value=\"rb\">Right column, below the box</option></select></label></div><div class=\"pic\"><b>Second photo</b><label class=\"drop\">Choose a photo<input type=\"file\" accept=\"image/*\" data-for=\"photo2\"></label><input class=\"in\" data-k=\"photo2\" maxlength=\"500\" placeholder=\"or paste a link\" aria-label=\"Second photo link\"><label class=\"f\">Place on page<select class=\"in\" data-k=\"pos2\"><option value=\"wide\">Wide, under the title</option><option value=\"lt\">Left column, top</option><option value=\"lm\" selected>Left column, middle</option><option value=\"lb\">Left column, bottom</option><option value=\"rt\">Right column, above the box</option><option value=\"rb\">Right column, below the box</option></select></label></div><div class=\"pic\"><b>Third photo</b><label class=\"drop\">Choose a photo<input type=\"file\" accept=\"image/*\" data-for=\"photo3\"></label><input class=\"in\" data-k=\"photo3\" maxlength=\"500\" placeholder=\"or paste a link\" aria-label=\"Third photo link\"><label class=\"f\">Place on page<select class=\"in\" data-k=\"pos3\"><option value=\"wide\">Wide, under the title</option><option value=\"lt\">Left column, top</option><option value=\"lm\">Left column, middle</option><option value=\"lb\" selected>Left column, bottom</option><option value=\"rt\">Right column, above the box</option><option value=\"rb\">Right column, below the box</option></select></label></div></section>\n<section class=\"box\"><h2><i>3</i>Side box and colour</h2><label class=\"f\">Heading<input class=\"in\" data-k=\"sideTitle\" maxlength=\"100\" placeholder=\"\"></label><label class=\"f\">Text<textarea class=\"in\" data-k=\"sideText\" rows=\"5\" maxlength=\"8000\" placeholder=\"\"></textarea></label><label class=\"f\">Page colour<input type=\"color\" data-k=\"color\" value=\"#0b3a6f\"></label></section>\n</div><div class=\"pv box\"><h2>Live preview</h2><div data-k=\"preview\"></div></div></div>\n<div class=\"savebar\"><label class=\"sw\"><input type=\"checkbox\" data-k=\"published\"><span class=\"sw-t\"></span>Published</label><button class=\"btn sm\" data-k=\"save\" type=\"button\">Save article</button></div>\n</div>";
    var $ = function (k) { return root.querySelector('[data-k="' + k + '"]'); }, id = '';
    var F = ['title', 'summary', 'image', 'body'], X = ['edition', 'date', 'photo2', 'photo3', 'sideTitle', 'sideText', 'color', 'pos1', 'pos2', 'pos3'], DEF = { color: '#0b3a6f', pos1: 'rt', pos2: 'lm', pos3: 'lb' };
    /* the preview lives in a shadow root, so portal styles cannot change how the article looks */
    var shadow = $('preview').attachShadow({ mode: 'open' }), sheet = document.createElement('div');
    shadow.innerHTML = '<link rel="stylesheet" href="/css/articles.css"><style>.mag{margin:0;zoom:.75;font-family:Inter,sans-serif}.mag img{display:block;width:100%;margin:0 0 1rem}</style>';
    shadow.appendChild(sheet);
    function call(data) { return window.SSCPC_AUTH.admin(data.action, data); }
  /* live preview of the card and the article while typing */
  function current() {
    var a = { extra: {} };
    F.forEach(function (k) { a[k] = $(k).value; }); X.forEach(function (k) { a.extra[k] = $(k).value; });
    return a;
  }
  function preview() { sheet.innerHTML = window.SSCPCArticle(current()); } /* all text is escaped by the view */
  F.concat(X).forEach(function (k) { $(k).addEventListener('input', preview); $(k).addEventListener('change', preview); });
  function edit(a) {
    var x = a.extra || {}; id = a.id || '';
    F.forEach(function (k) { $(k).value = a[k] || ''; });
    X.forEach(function (k) { $(k).value = x[k] || DEF[k] || ''; });
    $('published').checked = !!a.published; preview();
  }
  /* choose a file: shrink it in the browser, upload it, and put its link in the box */
  Array.prototype.forEach.call(root.querySelectorAll('[data-for]'), function (input) {
    input.onchange = function () {
      var file = input.files[0]; if (!file) return;
      var pic = new Image(), local = URL.createObjectURL(file);
      pic.onload = function () {
        var k = Math.min(1, 1400 / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
        c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k);
        c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); URL.revokeObjectURL(local);
        $('msg').textContent = 'Uploading picture…';
        call({ action: 'articles.upload', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] }).then(function (d) {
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
    return call({ action: 'articles.list' }).then(function (d) {
      if (!d.ok) return fail(d);
      $('editor').hidden = false; $('list').textContent = '';
      function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
      if (!d.articles.length) $('list').appendChild(make('li', 'none', 'No articles yet. Fill in the form below to write the first one.'));
      d.articles.forEach(function (a) {
        var li = make('li'), pic = make(a.image ? 'img' : 'span', 'thumb'), info = make('div', 'art-info');
        if (a.image) { pic.src = a.image.replace(/^images/, '/images'); pic.alt = ''; }
        info.append(make('b', '', a.title), make('span', 'chip' + (a.published ? ' live' : ''), a.published ? 'Published' : 'Draft'));
        var e = make('button', 'btn ghost', 'Edit'), x = make('button', 'btn ghost danger', 'Delete');
        e.onclick = function () { edit(a); root.querySelector('.split').scrollIntoView({ behavior: 'smooth' }); };
        x.onclick = function () {
          if (x.textContent === 'Delete') { x.textContent = 'Press again'; return; }
          call({ action: 'articles.delete', id: a.id }).then(load, fail);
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
        li.appendChild(x);
        /* the article's public link, on its own line with a Copy button */
        var row = make('div', 'link');
        if (a.published) {
          var box = make('input'), copy = make('button', 'btn', 'Copy link');
          box.readOnly = true; box.value = location.origin + '/articles/' + a.id; box.setAttribute('aria-label', 'Link to ' + a.title);
          box.onfocus = function () { box.select(); };
          copy.type = 'button';
          copy.onclick = function () {
            box.select();
            navigator.clipboard.writeText(box.value).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Press and hold the link to copy'; });
          };
          row.append(box, copy);
        } else row.textContent = 'Publish this article to get its link.';
        li.appendChild(row); $('list').appendChild(li);
      });
    });
  }
  $('new').onclick = function () { edit({}); };
  $('save').onclick = function () {
    var a = current(); a.action = 'articles.save'; a.id = id; a.published = $('published').checked;
    $('save').disabled = true;
    call(a).then(function (d) {
      if (!d.ok) return fail(d);
      edit({}); $('msg').textContent = 'Saved.'; return load();
    }).catch(fail).then(function () { $('save').disabled = false; });
  };
  /* one-time copy of the old lessons (js/data.js) into drafts; titles already there are skipped */
  $('import').onclick = function () {
    $('import').disabled = true; $('msg').textContent = 'Importing…';
    call({ action: 'articles.list' }).then(function (d) {
      var have = d.articles.map(function (a) { return a.title; });
      return (lessons || []).filter(function (l) { return have.indexOf(l.title) < 0; }).reduce(function (p, l) {
        return p.then(function () {
          var body = l.summary + '\n\n' + (l.facts || []).map(function (x) { return '• ' + x; }).join('\n') + (l.tryIt ? '\n\nTry it: ' + l.tryIt : '');
          return call({ action: 'articles.save', title: l.title, summary: l.summary, body: body, image: (l.photos && l.photos[0] && l.photos[0].photo) || '', published: false })
            .then(function (r) { if (!r.ok) throw r; });
        });
      }, Promise.resolve());
    }).then(function () { $('msg').textContent = 'Imported as drafts. Edit each one, tick Published and save.'; return load(); }, fail)
      .then(function () { $('import').disabled = false; });
  };
  preview();
    preview();
    $('msg').textContent = 'Loading…';
    load().then(function () { if (!$('editor').hidden) $('msg').textContent = ''; }, fail);
    return (view = root);
  };
})();
