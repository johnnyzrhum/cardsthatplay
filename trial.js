// Cards That Play: free AI video (watch-only). Describe it, optionally add photos, we make it and email the link.
(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var CLOSED = 'The free video is not open just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var $ = function (id) { return document.getElementById(id); };
  var TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
  var photos = [], token = new URLSearchParams(location.search).get('t'), email = '';
  function err(m) { var e = $('e'); e.textContent = m || ''; e.hidden = !m; }
  function api(path, body, method) {
    return fetch(API + path, { method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (r.status === 401 || r.status === 404 && !/trials\//.test(path) || r.status >= 502) throw new Error(CLOSED);
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j.errors && j.errors.join(' ')) || j.error || 'Something went wrong.'); return j; }); })
      .catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  function typeOf(f) { var t = (f.type || '').toLowerCase(); if (t) return t; var m = /\.([a-z0-9]+)$/i.exec(f.name || ''); return m ? (TYPES[m[1].toLowerCase()] || '') : ''; }
  function put(url, file, type) {
    return new Promise(function (res, rej) { var x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Type', type);
      x.onload = function () { x.status < 300 ? res() : rej(new Error('upload ' + x.status)); }; x.onerror = function () { rej(new Error(CLOSED)); }; x.send(file); });
  }
  function draw() {
    var box = $('photo-list'); box.innerHTML = '';
    photos.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'ph';
      d.appendChild(document.createTextNode(p.file.name || 'Photo ' + (i + 1)));
      var x = document.createElement('button'); x.type = 'button'; x.className = 'btn alt'; x.textContent = 'Remove'; x.onclick = function () { photos.splice(i, 1); draw(); };
      d.appendChild(x); box.appendChild(d);
    });
    $('likeness-row').hidden = !photos.length;
  }
  function add(files) {
    err('');
    Array.prototype.forEach.call(files, function (f) {
      var t = typeOf(f);
      if (['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].indexOf(t) < 0) return err('Use a JPEG, PNG, WebP or HEIC photo.');
      if (f.size > 25 * 1048576) return err('A photo is too large.');
      if (photos.length >= 3) return err('You can add up to 3 photos.');
      photos.push({ file: f, type: t });
    });
    draw();
  }
  api('/looks', null, 'GET').then(function (list) { list.forEach(function (l) { var o = document.createElement('option'); o.value = l.key; o.textContent = l.title + ' (' + l.style + ')'; $('look').appendChild(o); }); }).catch(function () {});
  $('cam').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  $('pick').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) { c.addEventListener('click', function () { $('theme').value = c.dataset.text; }); });

  function watch(t) {
    $('form').hidden = true; $('status').hidden = false; token = t;
    var tries = 0;
    (function poll() {
      api('/trials/' + encodeURIComponent(t), null, 'GET').then(function (s) {
        if (s.status === 'ready') {
          $('status').innerHTML = '<h2>Your video is ready</h2><video controls playsinline controlsList="nodownload" disablepictureinpicture src="' + s.video_url.replace(/"/g, '') + '" style="max-width:100%;border-radius:12px;background:#000"></video>' +
            '<p>Want it on a real printed card, mailed to someone? Your video is already made.</p><p><a class="btn" href="generate.html?trial=' + encodeURIComponent(t) + '&e=' + encodeURIComponent(email) + '">Put it on a real card</a></p>';
        } else if (s.status === 'failed') {
          $('status').innerHTML = '<h2>We could not make this video</h2><p>' + (s.error || 'Please try again tomorrow.') + '</p>';
        } else {
          $('status').innerHTML = '<h2>Making your video...</h2><p>This takes a few minutes. You can leave this page: we will email you the link when it is ready.</p>';
          if (tries++ < 120) setTimeout(poll, 5000);
        }
      }).catch(function (e) { $('status').innerHTML = '<p class="err">' + e.message.replace(/</g, '') + '</p>'; });
    })();
  }
  if (token) { watch(token); return; }

  $('go').addEventListener('click', function () {
    err('');
    email = $('email').value.trim();
    var theme = $('theme').value.trim();
    if (photos.length && !$('likeness').checked) return err('Please confirm everyone in the photos agreed to appear in the video.');
    if (!$('terms').checked) return err('Please agree to the Terms and Privacy policy.');
    var btn = $('go'); btn.disabled = true; btn.textContent = 'Working...';
    var t;
    api('/trials', { email: email, theme: theme, consent: { terms: true }, marketing: $('marketing').checked, style: (document.querySelector('input[name=style]:checked') || {}).value || 'cinematic', look: $('look').value || undefined, website: $('website').value })
      .then(function (r) { t = r.token; var chain = Promise.resolve();
        photos.forEach(function (p) { chain = chain.then(function () { return api('/trials/' + t + '/upload-url', { content_type: p.type, size: p.file.size })
          .then(function (u) { return put(u.upload_url, p.file, p.type).then(function () { return api('/trials/' + t + '/uploaded', { path: u.path }); }); }); }); });
        return chain; })
      .then(function () { return api('/trials/' + t + '/start', { likeness: $('likeness').checked }); })
      .then(function () { history.replaceState(null, '', 'trial.html?t=' + t); watch(t); })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Make my free video'; err(e.message); });
  });
})();
