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
      .then(function (r) { if (r.status === 401 && path === '/trials') { forget(); who(); throw new Error('Your sign-in ran out. Sign in again, or continue as a guest.'); }
        if (r.status === 401 || r.status === 404 && !/trials\//.test(path) || r.status >= 502) throw new Error(CLOSED);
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
    summary();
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
  var lookTitle = 'None';
  // Optional sign-in. The session is a key kept in this browser; guests have none.
  function session() { try { var x = JSON.parse(localStorage.getItem('ctp_session') || 'null'); return x && x.s ? x : null; } catch (e) { return null; } }
  function forget() { try { localStorage.removeItem('ctp_session'); sessionStorage.removeItem('ctp_orders'); } catch (e) {} }
  var accounts = false;                                 // true once the server says it has sender accounts
  function who() {
    var x = session();
    $('who-out').hidden = !!x || !accounts; $('who-in').hidden = !x;
    $('who-email').textContent = x ? x.email : '';
    $('email').readOnly = !!x;
    if (x) $('email').value = x.email;
  }
  function signinUI() {
    var say = function (m) { $('signin-msg').textContent = m; };
    Array.prototype.forEach.call(document.querySelectorAll('input[name=who]'), function (r) {
      r.addEventListener('change', function () { $('signin-box').hidden = r.value !== 'signin'; if (!$('signin-email').value) $('signin-email').value = $('email').value; });
    });
    var enter = function () {
      var i = $('signin-email'), p = $('signin-pass'), b = $('signin-go');
      if (!i.value.trim() || !i.checkValidity() || !p.value) return say('Enter your email and password.');
      b.disabled = true; say('Signing in...');
      fetch(API + '/signin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: i.value.trim(), password: p.value }) })
        .then(function (r) { return r.json().then(function (j) {
          if (!r.ok || !j.session) return say(j.error || 'Please try again, or continue as a guest.');
          try { localStorage.setItem('ctp_session', JSON.stringify({ s: j.session, email: j.email })); } catch (e) { return say('This browser does not keep a sign-in. Please continue as a guest.'); }
          p.value = ''; say(''); who(); summary();
        }); })
        .catch(function () { say('Sign-in is not available right now. Please continue as a guest.'); })
        .then(function () { b.disabled = false; });
    };
    $('signin-go').onclick = enter;
    $('signin-pass').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); enter(); } };
    // Offer sign-in only where the server has accounts; an older server answers differently.
    fetch(API + '/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.json(); })
      .then(function (j) { accounts = j.error === 'Please sign in again.'; who(); }).catch(function () {});
    $('signout').onclick = function () {
      var x = session(); forget(); $('email').value = ''; who();
      if (x) api('/signout', { session: x.s }).catch(function () {});
    };
    who();
  }
  // Videos made or opened on this device, newest first. No login: the link is the key, so it stays in this browser.
  function mine() { try { var a = JSON.parse(localStorage.getItem('ctp_videos') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function remember(v) {
    var all = mine(), old = all.filter(function (x) { return x.t === v.t; })[0] || {};
    Object.keys(v).forEach(function (k) { old[k] = v[k]; });
    try { localStorage.setItem('ctp_videos', JSON.stringify([old].concat(all.filter(function (x) { return x.t !== v.t; })).slice(0, 10))); } catch (e) {}
  }
  function el(tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
  function link(href, text, cls) { var a = el('a', text, cls); a.href = href; return a; }
  function chosenStyle() { return (document.querySelector('input[name=style]:checked') || {}).value || ''; }
  function voiceName() { var b = document.querySelector('#voices .tile.on'); return window.ctpVoice && b ? b.textContent : ''; }
  function isSilent() { return look === 'musiconly' || window.ctpVoice === 'music'; }
  function soundText() {
    if (isSilent()) return 'Music only, no voice';
    return voiceName() ? 'Spoken greeting (' + voiceName() + ')' + (look ? ' with music' : '') : '';
  }
  function picks() {
    var tile = document.querySelector('.tile[data-text].on'), text = $('theme').value.trim(), style = chosenStyle();
    return [
      ['Scene', tile ? tile.textContent.trim() : (text ? 'Your own description' : '')],
      ['Style', style === 'cartoon' ? 'Cartoon (animated, drawn)' : style === 'cinematic' ? 'Photo-real' : ''],
      ['Pictures', photos.length ? photos.length + (photos.length > 1 ? ' pictures' : ' picture') + ' of the people in it' : 'None, we make up the people'],
      ['Title', look === 'musiconly' ? 'None, black and white' : look ? lookTitle : 'None'],
      ['Sound', soundText()]
    ];
  }
  function summary() {
    var dl = $('picked-list'); if (!dl) return;
    var wrap = $('voicewrap'); if (wrap && wrap.dataset.ready) wrap.hidden = look === 'musiconly';
    dl.innerHTML = '';
    picks().forEach(function (p) { dl.appendChild(el('dt', p[0])); dl.appendChild(el('dd', p[1] || 'Not picked yet', p[1] ? '' : 'todo')); });
  }
  function showMine() {
    var all = mine(), box = $('mine'); if (!all.length) return;
    box.appendChild(el('h2', 'Your videos on this device'));
    var ul = el('ul');
    all.forEach(function (v) {
      var li = el('li'), pic = el('span', '', 'pic'), name = el('span', '', 'name');
      var when = v.at ? ' (' + new Date(v.at).toLocaleDateString() + ')' : '';
      name.textContent = title(v) + when;
      var watchIt = link('trial.html?t=' + encodeURIComponent(v.t), 'Watch', 'btn');
      li.appendChild(pic); li.appendChild(name); li.appendChild(watchIt);
      li.appendChild(renamer(v, name, when));
      if (v.theme) li.appendChild(link('trial.html?change=' + encodeURIComponent(v.t), 'Change it', 'btn alt'));
      ul.appendChild(li);
      describe(v, li, pic, name, when);
    });
    box.appendChild(ul); box.appendChild(el('p', 'A finished video is never edited. "Change it" starts a new one and keeps this one.', 'small')); box.hidden = false;
  }
  // Every video has a title: the one you typed, else what was picked, else the start of its description.
  function title(v) {
    var d = v.theme_text || '';
    return v.name || v.label || (d.length > 60 ? d.slice(0, 57) + '...' : d) || 'Holiday video';
  }
  function renamer(v, name, when) {
    var b = el('button', 'Rename', 'btn alt'); b.type = 'button';
    b.onclick = function () {
      var i = el('input'), save = el('button', 'Save', 'btn alt'); i.type = 'text'; i.maxLength = 60; i.value = v.name || title(v); i.setAttribute('aria-label', 'Video title'); save.type = 'button';
      var done = function () {
        v.name = i.value.trim();                          // empty goes back to the automatic title
        var all = mine().map(function (x) { if (x.t === v.t) x.name = v.name; return x; });   // keeps the order
        try { localStorage.setItem('ctp_videos', JSON.stringify(all)); } catch (e) {}
        name.textContent = title(v) + when; b.hidden = false;
      };
      save.onclick = done; i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); done(); } };
      name.textContent = ''; name.appendChild(i); name.appendChild(save); b.hidden = true; i.focus(); i.select();
    };
    return b;
  }
  // A picture and a few words for each saved video, from the server. One that is gone says so and can be removed.
  function describe(v, li, pic, name, when) {
    fetch(API + '/trials/' + encodeURIComponent(v.t)).then(function (r) {
      if (r.status === 404) return { gone: true };
      return r.ok ? r.json() : null;                     // a busy or sleeping server changes nothing
    }).then(function (s) {
      if (!s) return;
      if (s.gone) {
        li.textContent = '';
        li.appendChild(el('span', (v.name || v.label || 'A saved video') + when + ' is no longer available.', 'name'));
        var out = el('button', 'Remove', 'btn alt'); out.type = 'button';
        out.onclick = function () {
          try { localStorage.setItem('ctp_videos', JSON.stringify(mine().filter(function (x) { return x.t !== v.t; }))); } catch (e) {}
          li.remove();
        };
        li.appendChild(out); return;
      }
      if (s.theme) { v.theme_text = s.theme; if (!v.name && !v.label) name.textContent = title(v) + when; }
      if (s.status === 'ready' && s.video_url) {
        var f = document.createElement('video');
        f.muted = true; f.playsInline = true; f.preload = 'metadata'; f.src = s.video_url + '#t=1'; f.setAttribute('aria-hidden', 'true');
        pic.appendChild(f);
      }
    }).catch(function () {});
  }
  function lookTile(key, title, lines) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.dataset.key = key;
    var pic = document.createElement(key ? 'img' : 'div');
    if (key) { pic.src = 'assets/looks/' + key + '.jpg'; pic.alt = ''; pic.loading = 'lazy'; pic.onerror = function () { pic.remove(); }; } else { pic.className = 'surprise'; pic.textContent = '\u2726'; }
    b.appendChild(pic);
    var h = document.createElement('span'); h.textContent = title; b.appendChild(h);
    lines.forEach(function (x) { var sm = document.createElement('small'); sm.textContent = x; b.appendChild(sm); });
    var pick = function () { look = key; lookTitle = title; Array.prototype.forEach.call($('looks').children, function (c) { var on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); summary(); };
    b.addEventListener('click', pick); $('looks').appendChild(b); return pick;
  }
  var saved = null;                                     // choices of an earlier video, when changing it
  var change = new URLSearchParams(location.search).get('change');
  if (change) saved = mine().filter(function (v) { return v.t === change; })[0] || null;
  lookTile('', 'None', ['No title or added music.', 'A voice reads a greeting.'])();
  api('/looks', null, 'GET').then(function (list) { list.filter(function (l) { return !/^toon-/.test(l.key); }).forEach(function (l) {
    var pick = lookTile(l.key, l.title, l.key === 'musiconly' ? ['Black and white picture.', 'Music: ' + window.ctpMood(l), 'No voice.'] : [l.style + ' colours', l.overlay, 'Music: ' + window.ctpMood(l), 'Voice: ' + l.voice]);
    if (saved && saved.look === l.key) pick();
  }); }).catch(function () {});
  $('cam').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  $('pick').addEventListener('change', function (e) { add(e.target.files); e.target.value = ''; });
  window.ctpThemes($('theme')); window.ctpCamera($('cam'), add); window.ctpSongs($('theme'), $('looks'));

  // Progress thermometer while the video is made. The backend reports only queued/processing/ready, so the bar is an
  // honest ESTIMATE from the time spent (a lip-synced video takes about 13 minutes); it holds at 95% until it is ready.
  var meterTimer = null, EXPECT = 780;
  var STAGES = [[0, 'Getting started'], [20, 'Writing the story'], [70, 'Making the pictures'], [130, 'Filming the video'], [230, 'Adding voice, music and the finishing touches']];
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
      '<p id="meter-note" style="color:var(--mute);font-size:14px">Our videos take a little longer because we make them properly: allow up to 15 minutes. Keep this page open. If you leave, come back on this device and it is listed under Your videos.</p>';
    function tick() {
      var sec = Math.max(0, (Date.now() - t0) / 1000), pct = Math.min(95, Math.round(sec / EXPECT * 100)), label = STAGES[0][1];
      STAGES.forEach(function (s) { if (sec >= s[0]) label = s[1]; });
      if (!$('meter-fill')) return stopMeter();
      $('meter-fill').style.width = pct + '%'; $('meter').setAttribute('aria-valuenow', pct);
      $('meter-stage').textContent = label + '... ' + pct + '%' + (sec > EXPECT + 180 ? ' (taking a little longer than usual)' : '');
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
            '<p><button type="button" class="btn alt" id="shr">Share this video</button></p>' + '<p>Want it on a real printed card, mailed to someone? Your video is already made.</p><p><a class="btn" href="generate.html?trial=' + encodeURIComponent(t) + '&e=' + encodeURIComponent(email) + '">Put it on a real card</a></p>';
          $('shr').onclick = function () { var u = location.origin + '/watch.html?t=' + encodeURIComponent(t), d = { title: 'A video for you', text: 'Press play: a video made with Cards That Play.', url: u };
            if (navigator.share) return navigator.share(d).catch(function () {});
            (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { $('shr').textContent = 'Link copied'; }).catch(function () { window.prompt('Copy this link', u); }); };
          if (s.download_url) $('status').querySelector('video').insertAdjacentElement('afterend', window.ctpDownload(s.download_url));
          afterReady(t);
        } else if (s.status === 'failed') {
          $('status').innerHTML = '<h2>We could not make this video</h2><p>' + (s.error || 'Please try again tomorrow.') + '</p>';
        } else {
          showMeter(t);
          if (tries++ < 360) setTimeout(poll, 5000);   // 30 minutes: stopping earlier left finished videos unseen
        }
      }).catch(function (e) { $('status').innerHTML = '<p class="err">' + e.message.replace(/</g, '') + '</p>'; });
    })();
  }
  // Under a finished video: what was picked, the private link, sending it on, and changing it.
  function afterReady(t) {
    var v = mine().filter(function (x) { return x.t === t; })[0] || {}, box = $('status');
    var url = new URL('watch.html?t=' + encodeURIComponent(t), location.href).href;   // shared links show the video only
    if (v.picks) {
      var p = el('div', '', 'picked'), dl = el('dl'); p.appendChild(el('h3', 'What you picked'));
      v.picks.forEach(function (x) { dl.appendChild(el('dt', x[0])); dl.appendChild(el('dd', x[1])); });
      p.appendChild(dl); box.appendChild(p);
    }
    box.appendChild(el('h3', 'Keep your link'));
    box.appendChild(el('p', session() ? 'This private link shows only your video. It is also listed under My videos and orders.' : 'This private link shows only your video. Keep it, or send it on. Anyone with it can watch.'));
    if (session()) box.appendChild(link('my-orders.html', 'My videos and orders', 'btn alt'));
    var shown = el('p', url, 'linkbox'); box.appendChild(shown);
    var copy = el('button', 'Copy link', 'btn alt'); copy.type = 'button';
    copy.onclick = function () {
      var select = function () { var r = document.createRange(); r.selectNodeContents(shown); var s = getSelection(); s.removeAllRanges(); s.addRange(r); };
      if (!navigator.clipboard) return select();
      navigator.clipboard.writeText(url).then(function () { copy.textContent = 'Copied'; }, select);
    };
    box.appendChild(copy);

    var send = el('div', '', 'send'); send.appendChild(el('h3', 'Send it to someone'));
    send.appendChild(el('p', 'This opens an email in your own mail app, from you. Nothing is sent until you press send there.'));
    var field = function (id, label) { var l = el('label', label); l.htmlFor = id; var i = el('input'); i.type = 'email'; i.id = id; i.maxLength = 200; send.appendChild(l); send.appendChild(i); return i; };
    var to = field('send-to', 'Their email'), from = field('send-from', 'Your email (we put you on copy)');
    from.value = v.email || '';
    var go = el('button', 'Open the email', 'btn'); go.type = 'button';
    var msg = el('p', '', 'err'); msg.hidden = true;
    go.onclick = function () {
      var ok = function (i) { return i.value.trim() && i.checkValidity(); };
      msg.hidden = ok(to) && ok(from); msg.textContent = 'Enter their email and yours.';
      if (!msg.hidden) return;
      location.href = 'mailto:' + encodeURIComponent(to.value.trim()) + '?cc=' + encodeURIComponent(from.value.trim()) +
        '&subject=' + encodeURIComponent('A holiday video for you') + '&body=' + encodeURIComponent('I made you a video:\n\n' + url + '\n');
    };
    var row = el('p'); row.appendChild(go); send.appendChild(row); send.appendChild(msg); box.appendChild(send);

    var again = el('div', '', 'again');
    if (v.theme) again.appendChild(link('trial.html?change=' + encodeURIComponent(t), 'Change it and make a new one', 'btn alt'));
    again.appendChild(link('trial.html', 'All my videos', 'btn alt'));
    box.appendChild(again);
    box.appendChild(el('p', 'A new version is a new video; this one stays as it is. Free through the holidays.', 'small'));
  }
  if (token) { remember({ t: token }); watch(token); return; }

  showMine();
  signinUI();
  if (saved) {
    $('theme').value = saved.theme; $('theme').dispatchEvent(new Event('input'));
    $('pets').value = saved.pets || ''; if (!session()) $('email').value = saved.email || '';
    var r = document.querySelector('input[name=style][value="' + (saved.style === 'cartoon' ? 'cartoon' : 'cinematic') + '"]'); if (r) r.checked = true;
    if (saved.pictures) $('photo-list').textContent = 'Add your pictures again: they are not kept in this browser.';
  }
  // Voice tiles arrive from the server after the page: label the default honestly and follow every pick.
  new MutationObserver(function () {
    var first = document.querySelector('#voices .tile span');
    if (first && first.textContent === 'Surprise me') { first.parentNode.remove(); $('voicewrap').dataset.ready = '1';
      if (saved && saved.voiceTitle) Array.prototype.forEach.call(document.querySelectorAll('#voices .tile'), function (b) { if (b.textContent === saved.voiceTitle) b.click(); });
      summary(); }
  }).observe($('voices'), { childList: true });
  $('form').addEventListener('click', function () { setTimeout(summary, 0); });
  $('form').addEventListener('input', summary);
  $('form').addEventListener('change', summary);
  summary();

  $('go').addEventListener('click', function () {
    err('');
    email = $('email').value.trim();
    var theme = window.ctpWithPets($('theme').value, $('pets').value);
    if (!chosenStyle()) return err('Pick a style: Photo-real or Cartoon.');
    if ($('voicewrap').dataset.ready && !isSilent() && !window.ctpVoice) return err('Pick a voice, so it fits the person in the video.');
    if (theme.length > 500) return err('The description and pets are too long together. Please shorten them.');
    if (photos.length && !$('likeness').checked) return err('Please confirm everyone in the photos agreed to appear in the video.');
    if (!$('terms').checked) return err('Please agree to the Terms and Privacy policy.');
    var btn = $('go'); btn.disabled = true; btn.textContent = 'Working...';
    var t, chosen = { theme: $('theme').value, pets: $('pets').value, email: email, style: chosenStyle(), voice: window.ctpVoice, voiceTitle: voiceName(), look: look, pictures: photos.length, picks: picks() };
    chosen.label = chosen.picks[0][1] + ', ' + (chosen.style === 'cartoon' ? 'Cartoon' : 'Photo-real');
    chosen.name = $('vname').value.trim();
    api('/trials', { email: email, theme: theme, consent: { terms: true }, marketing: $('marketing').checked, style: chosen.style, look: look || undefined, voice: window.ctpVoice || undefined, language: window.ctpLang === 'es' ? 'es' : undefined, song: window.ctpSong || undefined, song_style: window.ctpSongStyle || undefined, music_custom: window.ctpMusicCustom || undefined, website: $('website').value, session: session() ? session().s : undefined })
      .then(function (r) { t = r.token; var chain = Promise.resolve();
        photos.forEach(function (p) { chain = chain.then(function () { return api('/trials/' + t + '/upload-url', { content_type: p.type, size: p.file.size })
          .then(function (u) { return put(u.upload_url, p.file, p.type).then(function () { return api('/trials/' + t + '/uploaded', { path: u.path }); }); }); }); });
        return chain; })
      .then(function () { return api('/trials/' + t + '/start', { likeness: $('likeness').checked }); })
      .then(function () { chosen.t = t; chosen.at = Date.now(); remember(chosen); history.replaceState(null, '', 'trial.html?t=' + t); watch(t); })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Make my free video'; err(e.message); });
  });
})();
