// Cards That Play: premade scene wizard. Choose a scene, fill in its words, message, addresses, pay.
(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var CLOSED = 'Ordering is not open just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var $ = function (id) { return document.getElementById(id); };
  var state = { scenes: [], scene: null, qty: 1, token: null };
  var steps = ['s-scene', 's-words', 's-message', 's-address', 's-pay'], cur = 0;

  function show(i) {
    cur = i; steps.forEach(function (s, k) { $(s).hidden = k !== i; });
    $('progress').textContent = 'Step ' + (i + 1) + ' of ' + steps.length; window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function err(id, msg) { var e = $(id); e.textContent = msg || ''; e.hidden = !msg; }
  function price(n) { return (n === 1 ? 499 : 1499 + Math.max(0, n - 3) * 399) / 100; }
  function api(path, body, method) {
    return fetch(API + path, { method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401 || r.status === 404 || r.status >= 502) throw new Error(CLOSED); if (!r.ok) throw new Error((j.errors && j.errors.join(' ')) || j.error || 'Something went wrong.'); return j; }); }).catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---- step 1: scenes
  api('/scenes', null, 'GET').then(function (list) {
    state.scenes = list; var box = $('scenes'); box.innerHTML = '';
    if (!list.length) { box.appendChild(el('p', 'small', 'Premade scenes are coming very soon.')); return; }
    list.forEach(function (s) {
      var b = el('button', 'scene'); b.type = 'button';
      if (s.image) { var im = el('img'); im.src = s.image; im.alt = s.title; b.appendChild(im); }
      b.appendChild(el('strong', null, s.title)); b.appendChild(el('span', 'small', s.description));
      b.addEventListener('click', function () { pick(s); }); box.appendChild(b);
    });
  }).catch(function () { $('scenes').textContent = 'We could not load the scenes. Please refresh the page.'; });

  function pick(s) {
    state.scene = s; $('scene-title').textContent = s.title;
    var f = $('fields'); f.innerHTML = '';
    (s.fields || []).forEach(function (fd) {
      var l = el('label', null, fd.label || fd.key + (fd.required === false ? ' (optional)' : ''));
      var i = el('input'); i.dataset.key = fd.key; i.maxLength = Math.min(fd.max || 40, 120); l.appendChild(i); f.appendChild(l);
    });
    show(1);
  }
  $('words-back').addEventListener('click', function () { show(0); });
  function readWords() { var o = {}; Array.prototype.forEach.call($('fields').querySelectorAll('input'), function (i) { if (i.value.trim()) o[i.dataset.key] = i.value.trim(); }); return o; }
  $('words-next').addEventListener('click', function () {
    var w = readWords(), miss = (state.scene.fields || []).filter(function (fd) { return fd.required !== false && !w[fd.key]; });
    if (miss.length) return err('e-words', 'Fill in: ' + miss.map(function (m) { return m.label || m.key; }).join(', '));
    err('e-words'); show(2);
  });

  // ---- step 3: message
  var msg = $('message');
  msg.addEventListener('input', function () { $('msg-count').textContent = msg.value.length + ' / 400'; });
  $('msg-back').addEventListener('click', function () { show(1); });
  $('msg-next').addEventListener('click', function () { if (!msg.value.trim()) return err('e-msg', 'Write the message for the back of the card.'); err('e-msg'); show(3); });

  // ---- step 4: addresses (3 to 13 cards)
  function block(i) {
    var d = document.createElement('fieldset'); d.className = 'addr';
    d.innerHTML = '<legend>Card ' + (i + 1) + ' goes to</legend><label>Name<input data-f="name" maxlength="80"></label><label>Street address<input data-f="street" maxlength="100"></label><label>Apt / suite (optional)<input data-f="apt" maxlength="40"></label><div class="row3"><label>City<input data-f="city" maxlength="60"></label><label>State<input data-f="state" maxlength="2" placeholder="TX"></label><label>ZIP<input data-f="zip" inputmode="numeric" maxlength="10"></label></div>';
    return d;
  }
  function readAddrs() { return Array.prototype.map.call(document.querySelectorAll('.addr'), function (d) { var o = {}; Array.prototype.forEach.call(d.querySelectorAll('[data-f]'), function (i) { o[i.dataset.f] = i.value.trim(); }); return o; }); }
  function render() {
    var keep = readAddrs(), box = $('addrs'); box.innerHTML = '';
    for (var i = 0; i < state.qty; i++) { var b = block(i); box.appendChild(b); var k = keep[i]; if (k) Object.keys(k).forEach(function (f) { var inp = b.querySelector('[data-f=' + f + ']'); if (inp) inp.value = k[f]; }); }
    $('qty').textContent = state.qty; $('price-line').textContent = '$' + price(state.qty).toFixed(2); $('qty-price').textContent = '$' + price(state.qty).toFixed(2);
  }
  $('qty-minus').addEventListener('click', function () { if (state.qty > 1) { state.qty--; render(); } });
  $('qty-plus').addEventListener('click', function () { if (state.qty < 13) { state.qty++; render(); } });
  render();
  $('addr-back').addEventListener('click', function () { show(2); });
  $('addr-next').addEventListener('click', function () {
    var bad = readAddrs().some(function (a) { return !a.name || !a.street || !a.city || !/^[A-Za-z]{2}$/.test(a.state) || !/^\d{5}(-\d{4})?$/.test(a.zip); });
    if (bad) return err('e-addr', 'Please complete every address: name, street, city, 2-letter state and a 5-digit ZIP.');
    err('e-addr'); show(4);
  });

  // ---- step 5: pay
  $('pay-back').addEventListener('click', function () { show(3); });
  $('pay').addEventListener('click', function () {
    err('e-pay');
    var email = $('email').value.trim(), name = $('yourname').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err('e-pay', 'Enter a valid email address.');
    if (!name) return err('e-pay', 'Enter your name.');
    if (!$('c-rights').checked || !$('c-terms').checked) return err('e-pay', 'Please tick both boxes to continue.');
    var btn = $('pay'); btn.disabled = true; btn.textContent = 'Working...';
    var make = state.token ? Promise.resolve() : api('/orders', {
      product: 'premade', qty: state.qty, email: email, name: name, message: msg.value.trim(), sign_off: $('signoff').value.trim(),
      recipients: readAddrs(), consent: { rights: true, terms: true }, website: $('website').value, border: $('c-border').checked, source: 'premade-wizard',
      options: { scene: state.scene.key, variables: readWords() },
    }).then(function (o) { state.token = o.token; });
    make.then(function () { return api('/orders/' + state.token + '/checkout'); })
      .then(function (c) { window.location.href = c.url; })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Try again'; err('e-pay', e.message); });
  });
  show(0);
})();
