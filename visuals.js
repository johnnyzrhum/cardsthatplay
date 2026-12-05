// Play buttons on tiles: one small sample at a time. window.ctpPlay(tile, url, label).
(function () {
  'use strict';
  var cur = null, curBtn = null;
  function reset() { if (curBtn) { curBtn.classList.remove('on'); curBtn.textContent = '\u25B6'; curBtn.setAttribute('aria-label', curBtn.dataset.l); } cur = null; curBtn = null; }
  window.ctpPlay = function (tile, url, label) {
    var b = document.createElement('span'); b.className = 'pl'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.textContent = '\u25B6'; b.dataset.l = label; b.setAttribute('aria-label', label); b.title = label;
    var toggle = function (e) {
      e.preventDefault(); e.stopPropagation();
      var was = curBtn === b; if (cur) cur.pause(); reset(); if (was) return;
      cur = new Audio(url); curBtn = b; b.classList.add('on'); b.textContent = '\u275A\u275A'; b.setAttribute('aria-label', 'Stop');
      cur.addEventListener('ended', reset); cur.play().catch(reset);
    };
    b.addEventListener('click', toggle);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') toggle(e); });
    tile.style.position = 'relative'; tile.appendChild(b);
  };
})();
// Cards That Play: picture-choice helpers shared by the AI pages.
(function () {
  'use strict';
  // Theme tiles fill the description box.
  window.ctpThemes = function (box) {
    var tiles = document.querySelectorAll('.tile[data-text]');
    var mark = function () { Array.prototype.forEach.call(tiles, function (t) { var on = box.value === t.dataset.text; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); }); };
    Array.prototype.forEach.call(tiles, function (t) { t.addEventListener('click', function () { box.value = t.dataset.text; box.dispatchEvent(new Event('input')); }); });
    box.addEventListener('input', mark);
  };
  // Description plus pets, as one text for the video.
  window.ctpWithPets = function (text, pets) { pets = (pets || '').trim(); return pets ? text.trim() + ' Also in the scene, the family pets: ' + pets + '.' : text.trim(); };
  // "Take a selfie": open the camera in the page; fall back to the file chooser if there is no camera or access is refused.
  window.ctpCamera = function (input, addFiles) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    var box = document.createElement('div'); box.id = 'cambox'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Camera');
    box.innerHTML = '<video autoplay playsinline muted></video><div><button type="button" class="btn" data-a="snap">Take photo</button><button type="button" class="btn alt" data-a="file">Choose a file</button><button type="button" class="btn alt" data-a="cancel">Cancel</button></div>';
    document.body.appendChild(box);
    var v = box.querySelector('video'), stream = null, plain = false;
    var stop = function () { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; box.hidden = true; };
    var chooser = function () { plain = true; input.removeAttribute('capture'); input.click(); };
    input.addEventListener('click', function (e) {
      if (plain) { plain = false; return; }
      // Phones and tablets open their own camera from this input (capture=user): leave that alone.
      if (window.matchMedia('(pointer: coarse)').matches) return;
      e.preventDefault();
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }).then(function (s) { stream = s; v.srcObject = s; box.hidden = false; }).catch(chooser);
    });
    box.addEventListener('click', function (e) {
      var a = e.target.dataset.a;
      if (a === 'cancel') stop();
      if (a === 'file') { stop(); chooser(); }
      if (a === 'snap' && v.videoWidth) {
        var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
        c.toBlob(function (b) { addFiles([new File([b], 'selfie.jpg', { type: 'image/jpeg' })]); stop(); }, 'image/jpeg', 0.9);
      }
    });
  };
  // Download button, shown only when the server offers a download file (download_url).
  window.ctpDownload = function (url) {
    var a = document.createElement('a'); a.className = 'btn alt'; a.textContent = 'Download video'; a.href = url; a.download = 'cards-that-play-video.mp4'; a.rel = 'noopener';
    var p = document.createElement('p'); p.appendChild(a); return p;
  };
})();
// Narrator voice tiles. The section stays hidden until the server offers voices; ctpVoice is the pick ('' = the look's own voice).
(function () {
  'use strict';
  window.ctpVoice = '';
  var wrap = document.getElementById('voicewrap'), box = document.getElementById('voices');
  if (!wrap || !box) return;
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  fetch(API + '/voices').then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
    if (!Array.isArray(list) || !list.length) return;
    [{ key: '', title: 'Surprise me' }].concat(list).forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tile' + (v.key ? '' : ' on'); b.setAttribute('aria-pressed', String(!v.key));
      var s = document.createElement('span'); s.textContent = v.title; b.appendChild(s);
      b.addEventListener('click', function () { window.ctpVoice = v.key; Array.prototype.forEach.call(box.children, function (c) { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', String(c === b)); }); });
      if (v.key && window.ctpPlay) window.ctpPlay(b, 'assets/audio/voice-' + v.key + '.mp3', 'Hear this voice');
      box.appendChild(b);
    });
    wrap.hidden = false;
  }).catch(function () {});
})();
