// Cards That Play: client holiday cards. Details, upload a client list, pay. Each client's name is spoken and shown.
(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var CLOSED = 'Client cards are not open just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var $ = function (id) { return document.getElementById(id); };
  var state = { token: null, file: null, clients: 0, amount: 0 };
  function err(id, m) { var e = $(id); e.textContent = m || ''; e.hidden = !m; }
  function api(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { if (r.status === 401 || r.status === 404 || r.status >= 502) throw new Error(CLOSED);
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error((j.errors && j.errors.join(' ')) || j.error || 'Something went wrong.'); e.list = j.errors; throw e; } return j; }); })
      .catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  var msg = $('message');
  msg.addEventListener('input', function () { $('msg-count').textContent = msg.value.length + ' / 400'; });
  $('sheet').addEventListener('change', function (e) {
    state.file = e.target.files[0] || null; err('e-sheet');
    $('sheet-name').textContent = state.file ? state.file.name + ' (' + Math.round(state.file.size / 1024) + ' KB)' : '';
    $('list-ok').hidden = true; state.clients = 0;
  });
  function money(c) { return '$' + (c / 100).toFixed(2); }
  function put(url, file, type) {
    return new Promise(function (res, rej) { var x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Type', type);
      x.upload.onprogress = function (e) { if (e.lengthComputable) $('prog-bar').style.width = Math.round(e.loaded / e.total * 100) + '%'; };
      x.onload = function () { x.status < 300 ? res() : rej(new Error('upload ' + x.status)); }; x.onerror = function () { rej(new Error(CLOSED)); }; x.send(file); });
  }
  var TYPES = { csv: 'text/csv', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
  $('check').addEventListener('click', function () {
    err('e-sheet'); err('e-form');
    var email = $('email').value.trim(), name = $('yourname').value.trim(), company = $('company').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err('e-form', 'Enter a valid email address.');
    if (!name || !company) return err('e-form', 'Enter your name and your company.');
    if (!msg.value.trim()) return err('e-form', 'Write the message for the back of the cards.');
    if (!state.file) return err('e-sheet', 'Choose your client list (.csv or .xlsx).');
    var ext = (/\.(csv|xlsx)$/i.exec(state.file.name) || [])[1];
    if (!ext) return err('e-sheet', 'The file must end in .csv or .xlsx.');
    ext = ext.toLowerCase();
    var btn = $('check'); btn.disabled = true; btn.textContent = 'Checking...'; $('prog').hidden = false;
    var make = state.token ? Promise.resolve() : api('/orders', { product: 'client', email: email, name: name, company: company, message: msg.value.trim(), sign_off: $('signoff').value.trim(),
      consent: { rights: $('c-rights').checked, terms: $('c-terms').checked }, website: $('website').value, border: $('c-border').checked, source: 'client-wizard' }).then(function (o) { state.token = o.token; });
    make.then(function () { return api('/orders/' + state.token + '/upload-url', { kind: 'sheet', content_type: TYPES[ext], size: state.file.size, filename: state.file.name }); })
      .then(function (u) { return put(u.upload_url, state.file, TYPES[ext]).then(function () { return api('/orders/' + state.token + '/uploaded', { kind: 'sheet', path: u.path }); }); })
      .then(function (r) { state.clients = r.clients; state.amount = r.amount_cents;
        $('list-ok').hidden = false; $('list-ok').textContent = r.clients + ' clients found. Total ' + money(r.amount_cents) + ' ($149 setup + $5.99 x ' + r.clients + ').';
        $('pay').hidden = false; btn.textContent = 'Check the list again'; btn.disabled = false; $('prog').hidden = true; })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Check my list'; $('prog').hidden = true; err('e-sheet', e.message); });
  });
  $('pay').addEventListener('click', function () {
    err('e-sheet'); var b = this; b.disabled = true; b.textContent = 'Working...';
    api('/orders/' + state.token + '/checkout').then(function (c) { window.location.href = c.url; })
      .catch(function (e) { b.disabled = false; b.textContent = 'Pay and make my cards'; err('e-sheet', e.message); });
  });
})();
