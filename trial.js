// Cards That Play: free AI video (watch-only). Describe it, optionally add photos, we make it and email the link.
(function () {
  'use strict';
  // Temporary photo relay (see worker/photo-relay.js). Empty = upload straight to the bucket.
  var RELAY = 'https://ctp-photo-relay.john-dodd.workers.dev/';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var CLOSED = 'The free video is not open just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var $ = function (id) { return document.getElementById(id); };
  var TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
  var photos = [], look = '', token = new URLSearchParams(location.search).get('t'), email = '';
  function err(m) { var e = $('e'); e.textContent = m || ''; e.hidden = !m; }
  function api(path, body, method) {
    return fetch(API + path, { method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (r.status === 401 || r.status === 404 && !/trials\//.test(path) || r.status >= 502) throw new Error(CLOSED);
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j.errors && j.errors.join(' ')) || j.error || 'Something went wrong.'); return j; }); })
      .catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  function typeOf(f) { var t = (f.type || '').toLowerCase(); if (t) return t; var m = /\.([a-z0-9]+)$/i.exec(f.name || ''); return m ? (TYPES[m[1].toLowerCase()] || '') : ''; }
  function put(url, file, type) {
    return new Promise(function (res, rej) { var x = new XMLHttpRequest(); x.open('PUT', RELAY ? RELAY + '?u=' + encodeURIComponent(url) : url); x.setRequestHeader('Content-Type', type);
      x.onload = function () { x.status < 300 ? res() : rej(new Error('upload ' + x.status)); }; x.onerror = function () { rej(new Error(CLOSED)); }; x.send(file); });
  }
  function draw() {
    var box = $('photo-list'); box.innerHTML = '';
    photos.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'ph';
      if (p.type !== 'image/heic' && p.type !== 'image/heif') { var im = document.createElement('img'); im.src = URL.createObjectURL(p.file); im.alt = ''; d.appendChild(im); }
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
  function lookTile(key, title, lines) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.dataset.key = key;
    var pic = document.createElement(key ? 'img' : 'div');
    if (key) { pic.src = 'assets/looks/' + key + '.jpg'; pic.alt = ''; pic.loading = 'lazy'; pic.onerror = function () { pic.remove(); }; } else { pic.className = 'surprise'; pic.textContent = '\u2726'; }
    b.appendChild(pic);
    var h = document.createElement('span'); h.textContent = title; b.appendChild(h);
    lines.forEach(function (x) { var sm = document.createElement('small'); sm.textContent = x; b.appendChild(sm); });
    var pick = function () { look = key; Array.prototype.forEach.call($('looks').children, function (c) { var on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); };
    b.addEventListener('click', pick); $('looks').appendChild(b); return pick;
  }
  lookTile('', 'Surprise me', ['The AI chooses.'])();
  api('/looks', null, 'GET').then(function (list) { list.filter(function (l) { return !/^toon-/.test(l.key); }).forEach(function (l) { lookTile(l.key, l.title, ['Music: ' + l.music, 'Voice: ' + l.voice]); }); }).catch(function () {});
  $('cam').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  $('pick').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  window.ctpThemes($('theme')); window.ctpCamera($('cam'), add);

  // Progress thermometer while the video is made. The backend reports only queued/processing/ready, so the bar is an
  // honest ESTIMATE from the time spent (a free video usually takes about 4 minutes); it holds at 95% until it is ready.
  var meterTimer = null, EXPECT = 240;
  var STAGES = [[0, 'Getting started'], [20, 'Writing the story'], [60, 'Making the pictures'], [110, 'Filming the video'], [210, 'Adding voice, music and the finishing touches']];
  function stopMeter() { if (meterTimer) { clearInterval(meterTimer); meterTimer = null; } }
  function startedAt(t) {
    var k = 'ctp_trial_start_' + t, v = 0;
    try { v = parseInt(localStorage.getItem(k), 10) || 0; if (!v) { v = Date.now(); localStorage.setItem(k, String(v)); } } catch (e) { v = v || Date.now(); }
    return v;
  }
  function showMeter(t) {
    if ($('meter-fill')) return;                       // already drawn: the timer keeps it moving
    var t0 = startedAt(t);
    $('status').innerHTML = '<h2>Making your video...</h2><p id="meter-stage" aria-live="polite"></p>' +
      '<div class="progw" role="progressbar" aria-valuemin="0" aria-valuemax="100" id="meter"><div id="meter-fill" style="height:100%;width:0;background:var(--green);transition:width 1s linear"></div></div>' +
      '<p id="meter-note" style="color:var(--mute);font-size:14px">This usually takes about 4 minutes. You can leave this page: we will email you the link when it is ready.</p>';
    function tick() {
      var sec = Math.max(0, (Date.now() - t0) / 1000), pct = Math.min(95, Math.round(sec / EXPECT * 100)), label = STAGES[0][1];
      STAGES.forEach(function (s) { if (sec >= s[0]) label = s[1]; });
      if (!$('meter-fill')) return stopMeter();
      $('meter-fill').style.width = pct + '%'; $('meter').setAttribute('aria-valuenow', pct);
      $('meter-stage').textContent = label + '... ' + pct + '%' + (sec > EXPECT + 120 ? ' (taking a little longer than usual)' : '');
    }
    tick(); stopMeter(); meterTimer = setInterval(tick, 1000);
  }
  function step(n) { Array.prototype.forEach.call($('bar').children, function (c, i) { c.classList.toggle('on', i < n); }); }
  function watch(t) {
    step(2); $('form').hidden = true; $('status').hidden = false; token = t;
    var tries = 0;
    (function poll() {
      api('/trials/' + encodeURIComponent(t), null, 'GET').then(function (s) {
        if (s.status === 'ready' || s.status === 'failed') stopMeter();
        if (s.status === 'ready') {
          $('status').innerHTML = '<h2>Your video is ready</h2><video controls playsinline disablepictureinpicture src="' + s.video_url.replace(/"/g, '') + '" style="max-width:100%;border-radius:12px;background:#000"></video>' +
            '<p>Want it on a real printed card, mailed to someone? Your video is already made.</p><p><a class="btn" href="generate.html?trial=' + encodeURIComponent(t) + '&e=' + encodeURIComponent(email) + '">Put it on a real card</a></p>';
          if (s.download_url) $('status').querySelector('video').insertAdjacentElement('afterend', window.ctpDownload(s.download_url));
        } else if (s.status === 'failed') {
          $('status').innerHTML = '<h2>We could not make this video</h2><p>' + (s.error || 'Please try again tomorrow.') + '</p>';
        } else {
          showMeter(t);
          if (tries++ < 120) setTimeout(poll, 5000);
        }
      }).catch(function (e) { $('status').innerHTML = '<p class="err">' + e.message.replace(/</g, '') + '</p>'; });
    })();
  }
  if (token) { watch(token); return; }

  $('go').addEventListener('click', function () {
    err('');
    email = $('email').value.trim();
    var theme = window.ctpWithPets($('theme').value, $('pets').value);
    if (theme.length > 500) return err('The description and pets are too long together. Please shorten them.');
    if (photos.length && !$('likeness').checked) return err('Please confirm everyone in the photos agreed to appear in the video.');
    if (!$('terms').checked) return err('Please agree to the Terms and Privacy policy.');
    var btn = $('go'); btn.disabled = true; btn.textContent = 'Working...';
    var t;
    api('/trials', { email: email, theme: theme, consent: { terms: true }, marketing: $('marketing').checked, style: (document.querySelector('input[name=style]:checked') || {}).value || 'cinematic', look: look || undefined, voice: window.ctpVoice || undefined, website: $('website').value })
      .then(function (r) { t = r.token; var chain = Promise.resolve();
        photos.forEach(function (p) { chain = chain.then(function () { return api('/trials/' + t + '/upload-url', { content_type: p.type, size: p.file.size })
          .then(function (u) { return put(u.upload_url, p.file, p.type).then(function () { return api('/trials/' + t + '/uploaded', { path: u.path }); }); }); }); });
        return chain; })
      .then(function () { return api('/trials/' + t + '/start', { likeness: $('likeness').checked }); })
      .then(function () { history.replaceState(null, '', 'trial.html?t=' + t); watch(t); })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Make my free video'; err(e.message); });
  });
})();
