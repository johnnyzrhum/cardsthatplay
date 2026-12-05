// Cards That Play: AI card wizard. Describe it, add photos, message, addresses, pay. The video is made AFTER payment.
(function () {
  'use strict';
  // Temporary photo relay (see worker/photo-relay.js). Empty = upload straight to the bucket.
  var RELAY = 'https://ctp-photo-relay.john-dodd.workers.dev/';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var CLOSED = 'Ordering is not open just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var $ = function (id) { return document.getElementById(id); };
  var QS = new URLSearchParams(location.search), TRIAL = QS.get('trial'), TRIAL_EMAIL = QS.get('e') || '';
  var state = { look: '', qty: 1, token: null, photos: [], uploaded: {} };
  var steps = ['s-theme', 's-photos', 's-look', 's-message', 's-address', 's-pay'];
  function go(id) { show(steps.indexOf(id)); }
  var TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };

  function show(i) { Array.prototype.forEach.call($('bar').children, function (c, k) { c.classList.toggle('on', k < (i < 3 ? 1 : i < 4 ? 2 : 3)); }); steps.forEach(function (s, k) { $(s).hidden = k !== i; }); $('progress').textContent = 'Step ' + (i + 1) + ' of ' + steps.length; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function err(id, m) { var e = $(id); e.textContent = m || ''; e.hidden = !m; }
  function api(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401 || r.status === 404 || r.status >= 502) throw new Error(CLOSED); if (!r.ok) throw new Error((j.errors && j.errors.join(' ')) || j.error || 'Something went wrong.'); return j; }); }).catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  function typeOf(f) { var t = (f.type || '').toLowerCase(); if (t) return t; var m = /\.([a-z0-9]+)$/i.exec(f.name || ''); return m ? (TYPES[m[1].toLowerCase()] || '') : ''; }
  function price(n) { return '$' + ((n === 1 ? 499 : 1499 + Math.max(0, n - 3) * 399) / 100).toFixed(2); }

  // 1: description
  var theme = $('theme');
  theme.addEventListener('input', function () { $('theme-count').textContent = theme.value.length + ' / 500'; });
  window.ctpThemes(theme);
  window.ctpSongs(theme, $('looks'));
  $('theme-next').addEventListener('click', function () { if (theme.value.trim().length < 10) return err('e-theme', 'Describe the card you want in a sentence or two.'); if (window.ctpWithPets(theme.value, $('pets').value).length > 500) return err('e-theme', 'The description and pets are too long together. Please shorten them.'); err('e-theme'); go('s-photos'); });

  // 2: photos (1 to 3)
  function drawPhotos() {
    var box = $('photo-list'); box.innerHTML = '';
    state.photos.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'ph';
      if (p.type !== 'image/heic' && p.type !== 'image/heif') { var im = document.createElement('img'); im.src = URL.createObjectURL(p.file); im.alt = ''; d.appendChild(im); }
      else d.appendChild(document.createTextNode(p.file.name));
      var x = document.createElement('button'); x.type = 'button'; x.className = 'btn alt'; x.textContent = 'Remove'; x.onclick = function () { state.photos.splice(i, 1); drawPhotos(); };
      d.appendChild(x); box.appendChild(d);
    });
    $('photos-next').disabled = !state.photos.length;
  }
  function addPhotos(files) {
    err('e-photos');
    Array.prototype.forEach.call(files, function (f) {
      var t = typeOf(f);
      if (!TYPES[t.split('/')[1]] && Object.keys(TYPES).map(function (k) { return TYPES[k]; }).indexOf(t) < 0) return err('e-photos', 'Use a JPEG, PNG, WebP or HEIC photo.');
      if (f.size > 25 * 1048576) return err('e-photos', 'A photo is too large.');
      if (state.photos.length >= 3) return err('e-photos', 'You can add up to 3 photos.');
      state.photos.push({ file: f, type: t });
    });
    drawPhotos();
  }
  $('photo-cam').addEventListener('change', function (e) { addPhotos(e.target.files); e.target.value = ''; });
  $('photo-file').addEventListener('change', function (e) { addPhotos(e.target.files); e.target.value = ''; });
  window.ctpCamera($('photo-cam'), addPhotos);
  $('photos-back').addEventListener('click', function () { go('s-theme'); });
  $('photos-next').addEventListener('click', function () { go('s-look'); });

  // 3: look (grade, title style, music and spoken greeting)
  api('/looks', null, 'GET').then(function (list) {
    var box = $('looks'); box.innerHTML = '';
    var mk = function (key, title, lines) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.dataset.key = key;
      var pic = document.createElement(key ? 'img' : 'div');
      if (key) { pic.src = 'assets/looks/' + key + '.jpg'; pic.alt = ''; pic.loading = 'lazy'; pic.onerror = function () { pic.remove(); }; } else { pic.className = 'surprise'; pic.textContent = '\u2726'; }
      b.appendChild(pic);
      var h = document.createElement('span'); h.textContent = title; b.appendChild(h);
      lines.forEach(function (t) { var sp = document.createElement('small'); sp.textContent = t; b.appendChild(sp); });
      b.addEventListener('click', function () { state.look = key; Array.prototype.forEach.call(box.children, function (c) { c.classList.toggle('on', c === b); }); });
      // music play buttons hidden until a real song list exists
      box.appendChild(b); return b;
    };
    mk('', 'Surprise me', ['The AI chooses.']).classList.add('on');
    list.filter(function (l) { return !/^toon-/.test(l.key); }).forEach(function (l) { mk(l.key, l.title, ['Music: ' + window.ctpMood(l), 'Voice: ' + l.voice]); });
  }).catch(function () { $('looks').textContent = 'The title and music choices could not be loaded. You can continue without choosing one.'; });
  $('look-back').addEventListener('click', function () { go('s-photos'); });
  $('look-next').addEventListener('click', function () { go('s-message'); });

  // 3: message
  var msg = $('message');
  function live() {
    var m = msg.value.trim() || 'Merry Christmas!', s = $('signoff').value.trim();
    $('livecap').textContent = (m.length > 70 ? m.slice(0, 70) + '...' : m) + (s ? ' ' + s : '');
    var on = document.querySelector('.tile.on[data-text] img'); if (on) $('live-img').src = on.getAttribute('src');
  }
  msg.addEventListener('input', live); $('signoff').addEventListener('input', live); theme.addEventListener('input', live); live();
  msg.addEventListener('input', function () { $('msg-count').textContent = msg.value.length + ' / 400'; });
  $('msg-back').addEventListener('click', function () { if (TRIAL) location.href = 'trial.html?t=' + encodeURIComponent(TRIAL); else go('s-look'); });
  $('msg-next').addEventListener('click', function () { if (!msg.value.trim()) return err('e-msg', 'Write the message for the back of the card.'); err('e-msg'); go('s-address'); });

  // 4: addresses (3 to 13)
  function block(i) {
    var d = document.createElement('fieldset'); d.className = 'addr';
    d.innerHTML = '<legend>Card ' + (i + 1) + ' goes to</legend><label>Name<input data-f="name" maxlength="80"></label><label>Street address<input data-f="street" maxlength="100"></label><label>Apt / suite (optional)<input data-f="apt" maxlength="40"></label><div class="row3"><label>City<input data-f="city" maxlength="60"></label><label>State<input data-f="state" maxlength="2" placeholder="TX"></label><label>ZIP<input data-f="zip" inputmode="numeric" maxlength="10"></label></div>';
    return d;
  }
  function readAddrs() { return Array.prototype.map.call(document.querySelectorAll('.addr'), function (d) { var o = {}; Array.prototype.forEach.call(d.querySelectorAll('[data-f]'), function (i) { o[i.dataset.f] = i.value.trim(); }); return o; }); }
  function render() {
    var keep = readAddrs(), box = $('addrs'); box.innerHTML = '';
    for (var i = 0; i < state.qty; i++) { var b = block(i); box.appendChild(b); var k = keep[i]; if (k) Object.keys(k).forEach(function (f) { var inp = b.querySelector('[data-f=' + f + ']'); if (inp) inp.value = k[f]; }); }
    $('qty').textContent = state.qty; $('price-line').textContent = price(state.qty);
  }
  $('qty-minus').addEventListener('click', function () { if (state.qty > 1) { state.qty--; render(); } });
  $('qty-plus').addEventListener('click', function () { if (state.qty < 13) { state.qty++; render(); } });
  render();
  $('addr-back').addEventListener('click', function () { go('s-message'); });
  $('addr-next').addEventListener('click', function () {
    var bad = readAddrs().some(function (a) { return !a.name || !a.street || !a.city || !/^[A-Za-z]{2}$/.test(a.state) || !/^\d{5}(-\d{4})?$/.test(a.zip); });
    if (bad) return err('e-addr', 'Please complete every address: name, street, city, 2-letter state and a 5-digit ZIP.');
    err('e-addr'); go('s-pay');
  });

  // 5: pay, then upload photos, then Stripe
  $('pay-back').addEventListener('click', function () { go('s-address'); });
  function put(url, file, type, cb) {
    return new Promise(function (res, rej) {
      var x = new XMLHttpRequest(); x.open('PUT', RELAY ? RELAY + '?u=' + encodeURIComponent(url) : url); x.setRequestHeader('Content-Type', type);
      x.upload.onprogress = function (e) { if (e.lengthComputable) cb(e.loaded / e.total); };
      x.onload = function () { x.status < 300 ? res() : rej(new Error('upload ' + x.status)); }; x.onerror = function () { rej(new Error('network')); }; x.send(file);
    });
  }
  function sendPhoto(i) {
    var p = state.photos[i]; if (state.uploaded[i]) return Promise.resolve();
    return api('/orders/' + state.token + '/upload-url', { kind: 'selfie', content_type: p.type, size: p.file.size }).then(function (u) {
      return put(u.upload_url, p.file, p.type, function (f) { $('prog').hidden = false; $('prog-label').textContent = 'Uploading photo ' + (i + 1) + ' of ' + state.photos.length; $('prog-bar').style.width = Math.round(f * 100) + '%'; })
        .then(function () { return api('/orders/' + state.token + '/uploaded', { kind: 'selfie', path: u.path }); }).then(function () { state.uploaded[i] = true; });
    });
  }
  $('pay').addEventListener('click', function () {
    err('e-pay');
    var email = $('email').value.trim(), name = $('yourname').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err('e-pay', 'Enter a valid email address.');
    if (!name) return err('e-pay', 'Enter your name.');
    if (!$('c-rights').checked || (!TRIAL && !$('c-likeness').checked) || !$('c-terms').checked) return err('e-pay', 'Please tick all three boxes to continue.');
    var btn = $('pay'); btn.disabled = true; btn.textContent = 'Working...';
    var make = state.token ? Promise.resolve() : api('/orders', {
      product: 'generate', qty: state.qty, email: email, name: name, message: msg.value.trim(), sign_off: $('signoff').value.trim(),
      recipients: readAddrs(), consent: { rights: true, likeness: true, terms: true }, website: $('website').value, border: $('c-border').checked, source: 'generate-wizard',
      options: TRIAL ? { trial: TRIAL } : { theme: window.ctpWithPets(theme.value, $('pets').value), style: (document.querySelector('input[name=style]:checked') || {}).value || 'cinematic', look: state.look || undefined, voice: window.ctpVoice || undefined, language: window.ctpLang === 'es' ? 'es' : undefined, song: window.ctpSong || undefined, song_style: window.ctpSongStyle || undefined, music_custom: window.ctpMusicCustom || undefined },
    }).then(function (o) { state.token = o.token; });
    var chain = make; state.photos.forEach(function (_, i) { chain = chain.then(function () { return sendPhoto(i); }); });
    chain.then(function () { return api('/orders/' + state.token + '/checkout'); }).then(function (c) { window.location.href = c.url; })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Try again'; err('e-pay', e.message === 'network' ? 'The connection dropped. Press Try again; your photos are kept.' : e.message); });
  });
  if (TRIAL) {
    $('c-likeness').parentNode.hidden = true;
    $('email').value = TRIAL_EMAIL; $('email').readOnly = !!TRIAL_EMAIL;
    document.querySelector('#s-message h2').textContent = '1. Message on the back';
    document.querySelector('.sub').textContent = 'Your free video is already made. Add the message for the back, the addresses, and pay for the printed cards.';
    $('progress').textContent = '';
    go('s-message');
  } else go('s-theme');
})();
