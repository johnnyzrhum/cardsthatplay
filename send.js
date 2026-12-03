// Cards That Play: upload / record order wizard. No framework. Talks to /api/v1/public/cards.
(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var CLOSED = 'Ordering is not open just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var $ = function (id) { return document.getElementById(id); };
  var state = { video: null, photo: null, qty: 1, token: null, orderBody: null, uploaded: {} };
  var steps = ['s-video', 's-photo', 's-message', 's-address', 's-pay'], cur = 0;

  var EXT = { mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp',
              jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
  function typeOf(f) {
    var t = (f.type || '').split(';')[0].toLowerCase();
    if (t) return t;
    var m = /\.([a-z0-9]+)$/i.exec(f.name || ''); return m ? (EXT[m[1].toLowerCase()] || '') : '';
  }
  function show(i) {
    cur = i;
    steps.forEach(function (s, k) { $(s).hidden = k !== i; });
    $('progress').textContent = 'Step ' + (i + 1) + ' of ' + steps.length;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function err(id, msg) { var e = $(id); e.textContent = msg || ''; e.hidden = !msg; }
  function mb(n) { return (n / 1048576).toFixed(1) + ' MB'; }

  // ---- step 1: video (pick, film with phone camera, or record in the browser)
  function setVideo(file) {
    err('e-video');
    if (!file) return;
    var t = typeOf(file);
    if (['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v', 'video/3gpp'].indexOf(t) < 0) return err('e-video', 'That file is not a video we can use. Try MP4 or a phone video.');
    if (file.size > 500 * 1048576) return err('e-video', 'The video is too large. Keep it under 60 seconds.');
    state.video = { file: file, type: t };
    var v = $('video-preview'); v.src = URL.createObjectURL(file); v.hidden = false;
    $('video-info').textContent = (file.name || 'Recorded video') + ' (' + mb(file.size) + ')';
    $('video-next').disabled = false;
  }
  $('video-file').addEventListener('change', function (e) { setVideo(e.target.files[0]); });
  $('video-cam').addEventListener('change', function (e) { setVideo(e.target.files[0]); });

  var rec = { stream: null, mr: null, chunks: [], timer: null, t0: 0 };
  var canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  $('rec-open').hidden = !canRecord;
  function stopStream() { if (rec.stream) rec.stream.getTracks().forEach(function (t) { t.stop(); }); rec.stream = null; }
  $('rec-open').addEventListener('click', function () {
    err('e-video');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true }).then(function (s) {
      rec.stream = s; var l = $('live'); l.srcObject = s; l.hidden = false; $('rec-panel').hidden = false; $('rec-open').hidden = true;
    }).catch(function () { err('e-video', 'We could not open the camera. Allow camera and microphone access, or choose a video instead.'); });
  });
  $('rec-start').addEventListener('click', function () {
    var types = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'], mime = '';
    types.some(function (t) { if (MediaRecorder.isTypeSupported(t)) { mime = t; return true; } });
    rec.chunks = []; rec.mr = new MediaRecorder(rec.stream, mime ? { mimeType: mime } : {});
    rec.mr.ondataavailable = function (e) { if (e.data.size) rec.chunks.push(e.data); };
    rec.mr.onstop = function () {
      clearInterval(rec.timer);
      var base = (rec.mr.mimeType || mime || 'video/webm').split(';')[0];
      var blob = new Blob(rec.chunks, { type: base });
      var f = new File([blob], 'recording.' + (base.indexOf('mp4') > -1 ? 'mp4' : 'webm'), { type: base });
      stopStream(); $('live').hidden = true; $('rec-panel').hidden = true; $('rec-open').hidden = false;
      setVideo(f);
    };
    rec.mr.start(); rec.t0 = Date.now();
    $('rec-start').hidden = true; $('rec-stop').hidden = false;
    rec.timer = setInterval(function () {
      var s = Math.floor((Date.now() - rec.t0) / 1000); $('rec-time').textContent = s + 's / 60s';
      if (s >= 60) $('rec-stop').click();
    }, 250);
  });
  $('rec-stop').addEventListener('click', function () { $('rec-stop').hidden = true; $('rec-start').hidden = false; if (rec.mr && rec.mr.state !== 'inactive') rec.mr.stop(); });
  $('rec-cancel').addEventListener('click', function () {
    clearInterval(rec.timer); if (rec.mr && rec.mr.state !== 'inactive') { rec.mr.onstop = null; rec.mr.stop(); }
    stopStream(); $('live').hidden = true; $('rec-panel').hidden = true; $('rec-open').hidden = false; $('rec-start').hidden = false; $('rec-stop').hidden = true;
  });
  $('video-next').addEventListener('click', function () { show(1); });

  // ---- step 2: the picture on the front of the card
  function setPhoto(file) {
    err('e-photo');
    if (!file) return;
    var t = typeOf(file);
    if (['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].indexOf(t) < 0) return err('e-photo', 'The photo must be a JPEG, PNG, WebP or HEIC image.');
    if (file.size > 25 * 1048576) return err('e-photo', 'The photo is too large.');
    state.photo = { file: file, type: t };
    var im = $('photo-preview');
    if (t === 'image/heic' || t === 'image/heif') { im.hidden = true; $('photo-info').textContent = file.name + ' (preview not available for HEIC, it will print fine)'; }
    else { im.src = URL.createObjectURL(file); im.hidden = false; $('photo-info').textContent = file.name; }
    $('photo-next').disabled = false;
  }
  $('photo-file').addEventListener('change', function (e) { setPhoto(e.target.files[0]); });
  $('photo-frame').addEventListener('click', function () {
    err('e-photo');
    var v = $('video-preview');
    if (!state.video) return;
    var go = function () {
      try {
        var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        if (!c.width) throw new Error('no frame');
        c.getContext('2d').drawImage(v, 0, 0);
        c.toBlob(function (b) {
          if (!b) return err('e-photo', 'Could not take a picture from the video. Please choose a photo.');
          setPhoto(new File([b], 'frame.jpg', { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.92);
      } catch (e) { err('e-photo', 'Could not take a picture from the video. Please choose a photo.'); }
    };
    var wasPaused = v.paused; v.currentTime = Math.min(1, (v.duration || 1) / 2);
    v.addEventListener('seeked', function once() { v.removeEventListener('seeked', once); go(); }, { once: true });
  });
  $('photo-back').addEventListener('click', function () { show(0); });
  $('photo-next').addEventListener('click', function () { show(2); });

  // ---- step 3: message
  var msg = $('message');
  msg.addEventListener('input', function () { $('msg-count').textContent = msg.value.length + ' / 400'; });
  $('msg-back').addEventListener('click', function () { show(1); });
  $('msg-next').addEventListener('click', function () {
    if (!msg.value.trim()) return err('e-msg', 'Write the message for the back of the card.');
    err('e-msg'); show(3);
  });

  // ---- step 4: addresses
  function addrBlock(i) {
    var d = document.createElement('fieldset'); d.className = 'addr'; d.dataset.i = i;
    d.innerHTML = '<legend>Card ' + (i + 1) + ' goes to</legend>' +
      '<label>Name<input data-f="name" autocomplete="off" maxlength="80"></label>' +
      '<label>Street address<input data-f="street" autocomplete="off" maxlength="100"></label>' +
      '<label>Apt / suite (optional)<input data-f="apt" autocomplete="off" maxlength="40"></label>' +
      '<div class="row3"><label>City<input data-f="city" autocomplete="off" maxlength="60"></label>' +
      '<label>State<input data-f="state" autocomplete="off" maxlength="2" placeholder="TX"></label>' +
      '<label>ZIP<input data-f="zip" inputmode="numeric" autocomplete="off" maxlength="10"></label></div>';
    return d;
  }
  function renderAddrs() {
    var box = $('addrs'); box.innerHTML = '';
    for (var i = 0; i < state.qty; i++) box.appendChild(addrBlock(i));
    $('price-line').textContent = state.qty === 1 ? '$4.99' : '$12.99';
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name=qty]'), function (r) {
    r.addEventListener('change', function () { state.qty = Number(r.value); renderAddrs(); });
  });
  renderAddrs();
  function readAddrs() {
    return Array.prototype.map.call(document.querySelectorAll('.addr'), function (d) {
      var o = {}; Array.prototype.forEach.call(d.querySelectorAll('[data-f]'), function (i) { o[i.dataset.f] = i.value.trim(); }); return o;
    });
  }
  $('addr-back').addEventListener('click', function () { show(2); });
  $('addr-next').addEventListener('click', function () {
    var bad = readAddrs().some(function (a) { return !a.name || !a.street || !a.city || !/^[A-Za-z]{2}$/.test(a.state) || !/^\d{5}(-\d{4})?$/.test(a.zip); });
    if (bad) return err('e-addr', 'Please complete every address: name, street, city, 2-letter state and a 5-digit ZIP.');
    err('e-addr'); show(4);
  });

  // ---- step 5: you, consent, pay
  $('pay-back').addEventListener('click', function () { show(3); });

  function put(url, file, type, onProgress) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest(); x.open('PUT', url);
      x.setRequestHeader('Content-Type', type);
      x.upload.onprogress = function (e) { if (e.lengthComputable) onProgress(e.loaded / e.total); };
      x.onload = function () { x.status >= 200 && x.status < 300 ? resolve() : reject(new Error('upload ' + x.status)); };
      x.onerror = function () { reject(new Error('network')); };
      x.send(file);
    });
  }
  function api(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401 || r.status === 404 || r.status >= 502) throw new Error(CLOSED); if (!r.ok) { var e = new Error((j.errors && j.errors.join(' ')) || j.error || 'Something went wrong.'); throw e; } return j; }); }).catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  function bar(label, f) { $('prog').hidden = false; $('prog-label').textContent = label; $('prog-bar').style.width = Math.round(f * 100) + '%'; }
  function sendFile(kind, item) {
    if (state.uploaded[kind]) return Promise.resolve();
    return api('/orders/' + state.token + '/upload-url', { kind: kind, content_type: item.type, size: item.file.size }).then(function (u) {
      return put(u.upload_url, item.file, item.type, function (f) { bar(kind === 'video' ? 'Uploading your video' : 'Uploading your photo', f); })
        .then(function () { return api('/orders/' + state.token + '/uploaded', { kind: kind, path: u.path }); })
        .then(function () { state.uploaded[kind] = true; });
    });
  }
  $('pay').addEventListener('click', function () {
    err('e-pay');
    var email = $('email').value.trim(), name = $('yourname').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err('e-pay', 'Enter a valid email address.');
    if (!name) return err('e-pay', 'Enter your name.');
    if (!$('c-rights').checked || !$('c-terms').checked) return err('e-pay', 'Please tick both boxes to continue.');
    var btn = $('pay'); btn.disabled = true; btn.textContent = 'Working...';
    var make = state.token ? Promise.resolve() : api('/orders', {
      product: 'upload', qty: state.qty, email: email, name: name, message: msg.value.trim(), sign_off: $('signoff').value.trim(),
      recipients: readAddrs(), consent: { rights: true, terms: true }, website: $('website').value, border: $('c-border').checked, source: 'upload-wizard',
    }).then(function (o) { state.token = o.token; try { sessionStorage.setItem('ctp_token', o.token); } catch (e) {} });
    make.then(function () { return sendFile('video', state.video); })
      .then(function () { return sendFile('photo', state.photo); })
      .then(function () { bar('Opening secure payment', 1); return api('/orders/' + state.token + '/checkout'); })
      .then(function (c) { window.location.href = c.url; })
      .catch(function (e) {
        btn.disabled = false; btn.textContent = 'Try again';
        err('e-pay', e.message === 'network' ? 'The connection dropped. Press Try again; your files are kept.' : e.message);
      });
  });
  window.addEventListener('beforeunload', stopStream);
  show(0);
})();
