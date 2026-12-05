// Pick a song: carols we play ourselves. The description comes first: a named carol is used, other music in the words means ours is skipped,
// and otherwise a carol is suggested for the scene and pre-selected. Same rules as the server (ctpMusicIntent.js); keep them in step.
(function () {
  'use strict';
  var SONGS = [['jingle-bells', 'Jingle Bells'], ['we-wish-you-a-merry-christmas', 'We Wish You a Merry Christmas'], ['silent-night', 'Silent Night'], ['deck-the-halls', 'Deck the Halls']];
  var WANTS = /\b(music|songs?|sing|sings|singing|sang|soundtrack|tune|melody|carols?|choir|reggae|jazz|hip hop|lofi|lo-fi|orchestra|orchestral|jingle bells|silent night|deck the halls|joy to the world|we wish you a merry christmas|background music)\b/i;
  function named(t) { t = t.toLowerCase(); for (var i = 0; i < SONGS.length; i++) if (t.indexOf(SONGS[i][1].toLowerCase()) >= 0) return SONGS[i][0]; return null; }
  function suggest(t) {
    var n = named(t); if (n) return n; if (WANTS.test(t)) return null; t = t.toLowerCase();
    if (/beach|tropic|palm|island|ocean|florida|hawai|sun/.test(t)) return 'jingle-bells';
    if (/snow|fire|candle|cozy|quiet|night|village|carol|peace|calm/.test(t)) return 'silent-night';
    if (/cookie|party|dance|kids?|fun|game|wreath|decorat|tree/.test(t)) return 'deck-the-halls';
    return 'we-wish-you-a-merry-christmas';
  }
  function title(k) { for (var i = 0; i < SONGS.length; i++) if (SONGS[i][0] === k) return SONGS[i][1]; return ''; }
  window.ctpSong = '';
  window.ctpSongs = function (themeEl, anchor) {
    if (!themeEl || !anchor || document.getElementById('songwrap')) return;
    var wrap = document.createElement('div'); wrap.id = 'songwrap';
    wrap.innerHTML = '<p><strong>Pick a song</strong></p><p class="small" id="songnote"></p><div class="tiles" id="songs"></div>';
    anchor.insertAdjacentElement('afterend', wrap);
    var box = wrap.querySelector('#songs'), note = wrap.querySelector('#songnote'), tiles = {}, userPick = null, last = null;
    SONGS.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.dataset.key = s[0];
      var t = document.createElement('span'); t.textContent = s[1]; b.appendChild(t);
      var sm = document.createElement('small'); sm.textContent = 'Played as a music box'; b.appendChild(sm);
      b.addEventListener('click', function () { if (box.classList.contains('off')) return; userPick = s[0]; refresh(true); });
      if (window.ctpPlay) window.ctpPlay(b, 'assets/audio/song-' + s[0] + '-musicbox.mp3', 'Hear the song');
      box.appendChild(b); tiles[s[0]] = b;
    });
    function show(key, label, off) {
      window.ctpSong = key || '';
      box.classList.toggle('off', !!off);
      Object.keys(tiles).forEach(function (k) { var on = k === key; tiles[k].classList.toggle('on', on); tiles[k].setAttribute('aria-pressed', String(on)); });
      note.textContent = label;
    }
    function refresh(force) {
      var text = themeEl.value || '';
      if (!force && text === last) return; last = text;
      var n = named(text);
      if (n) return show(n, 'Your description names ' + title(n) + ', so we will use it as the music.', false);
      if (WANTS.test(text)) return show('', 'Your description asks for its own music, so we will use that and skip the song and title music below.', true);
      var pick = userPick || suggest(text);
      show(pick, userPick ? 'Your pick: ' + title(pick) + '.' : 'Suggested for your scene: ' + title(pick) + '. Pick another if you like, or ask for music in your description.', false);
    }
    themeEl.addEventListener('input', function () { refresh(false); });
    themeEl.addEventListener('change', function () { refresh(false); });
    setInterval(function () { refresh(false); }, 1200);   // theme tiles fill the box without an input event
    refresh(true);
  };
})();
// Mood wording for each look's music (the server's text names carols; our music is original, in a style).
window.ctpMood = function (l) {
  var m = { classic: 'Soft strings and piano', snowfall: 'Playful swing jazz trio', storybook: 'Music box and glockenspiel', acoustic: 'Warm acoustic guitar',
    vintage: 'Old-time brass band and sleigh bells', pop: 'Upbeat pop with bells', lofi: 'Lo-fi chill beats', gold: 'Cinematic orchestral swell', swing: 'Holiday big band swing', musiconly: 'Gentle Celtic folk' };
  return m[l.key] || String(l.music || '').replace(/\s+style:.*$/i, '').replace(/^.*style:\s*/i, '');
};
// Play buttons on tiles: one sample at a time. ctpPlay(tile, url, label) = audio; ctpPlayVideo(tile, url, label) = a short video inside the tile.
(function () {
  'use strict';
  var stopFn = null;
  function stopAll() { if (stopFn) { var f = stopFn; stopFn = null; f(); } }
  function button(tile, label) {
    var b = document.createElement('span'); b.className = 'pl'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.textContent = '\u25B6'; b.setAttribute('aria-label', label); b.title = label;
    tile.style.position = 'relative'; tile.appendChild(b); return b;
  }
  function wire(b, label, start) {
    var on = false;
    var off = function () { on = false; b.classList.remove('on'); b.textContent = '\u25B6'; b.setAttribute('aria-label', label); b.parentNode.classList.remove('playing'); };
    var toggle = function (e) {
      e.preventDefault(); e.stopPropagation();
      var was = on; stopAll(); if (was) return;
      on = true; b.classList.add('on'); b.innerHTML = '<i></i><i></i><i></i>'; b.setAttribute('aria-label', 'Stop'); b.parentNode.classList.add('playing');
      stopFn = start(off) || off;
    };
    b.addEventListener('click', toggle);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') toggle(e); });
  }
  window.ctpPlay = function (tile, url, label) {
    var b = button(tile, label);
    wire(b, label, function (off) { var a = new Audio(url); a.addEventListener('ended', off); a.play().catch(off); return function () { a.pause(); off(); }; });
  };
  window.ctpPlayVideo = function (tile, url, label) {
    var b = button(tile, label), img = tile.querySelector('img');
    wire(b, label, function (off) {
      var vd = document.createElement('video'); vd.src = url; vd.autoplay = true; vd.playsInline = true; vd.loop = false; vd.className = 'pvid';
      if (img) { vd.style.aspectRatio = (img.clientWidth || 1) + '/' + (img.clientHeight || 1); img.style.display = 'none'; img.parentNode.insertBefore(vd, img); }
      vd.addEventListener('ended', function () { stopFn = null; cleanup(); off(); });
      var cleanup = function () { vd.pause(); if (vd.parentNode) vd.parentNode.removeChild(vd); if (img) img.style.display = ''; };
      vd.play().catch(function () { cleanup(); off(); });
      return function () { cleanup(); off(); };
    });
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
    box.innerHTML = '<p class="cammsg" hidden></p><video autoplay playsinline muted></video><div><button type="button" class="btn" data-a="snap">Take photo</button><button type="button" class="btn alt" data-a="file">Choose a file</button><button type="button" class="btn alt" data-a="cancel">Cancel</button></div>';
    document.body.appendChild(box);
    var v = box.querySelector('video'), stream = null, plain = false;
    var stop = function () { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; box.hidden = true; };
    var chooser = function () { plain = true; input.removeAttribute('capture'); input.click(); };
    input.addEventListener('click', function (e) {
      if (plain) { plain = false; return; }
      // Phones and tablets open their own camera from this input (capture=user): leave that alone.
      if (window.matchMedia('(pointer: coarse)').matches) return;
      e.preventDefault();
      var mm = box.querySelector('.cammsg'); mm.hidden = true; v.hidden = false; box.querySelector('[data-a=snap]').hidden = false;
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }).then(function (s) { stream = s; v.srcObject = s; box.hidden = false; }).catch(function (e) {
        var m = box.querySelector('.cammsg'), snap = box.querySelector('[data-a=snap]');
        var why = e && e.name === 'NotAllowedError' ? 'Your browser or computer is blocking the camera for this site. Click the camera or lock icon in the address bar and choose Allow, then try again. On a Mac, also check System Settings, Privacy and Security, Camera.'
          : e && e.name === 'NotFoundError' ? 'No camera was found on this device.'
          : e && e.name === 'NotReadableError' ? 'The camera is busy in another app. Close it and try again.' : 'The camera could not start.';
        m.textContent = why + ' You can also choose a photo from your files.'; m.hidden = false; v.hidden = true; snap.hidden = true; box.hidden = false;
      });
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
      if (v.key && v.key !== 'music' && window.ctpPlay) window.ctpPlay(b, 'assets/audio/voice-' + v.key + '.mp3', 'Hear this voice');
      box.appendChild(b);
    });
    wrap.hidden = false;
  }).catch(function () {});
})();
