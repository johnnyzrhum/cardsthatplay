// Client postcard campaigns. Runs entirely in the browser: lists, logos and campaigns are not uploaded.
(function () {
  'use strict';
  var KEY = 'ctp_india_campaigns', MAX = 1000;
  var $ = function (id) { return document.getElementById(id); };
  var all = [], c = null;
  try { all = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}

  var HEAD = ['Name', 'Company', 'Address', 'City', 'State', 'PIN'];
  var SAMPLE = HEAD.join(',') + '\nPriya Sharma,Sample Textiles,12 Example Road,Pune,Maharashtra,411001\nArjun Nair,Example Foods,4 Demo Street,Kochi,Kerala,682001\nMeera Iyer,Test Learning,88 Sample Lane,Chennai,Tamil Nadu,600001';
  var EXAMPLE = { name: 'Priya Sharma', company: 'Sample Textiles', address: '12 Example Road', city: 'Pune', state: 'Maharashtra', pin: '411001', ok: true };

  function save() {
    var ok = true;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { ok = false; }
    $('saveerr').hidden = ok;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function blank() {
    return { id: String(Date.now()) + Math.floor(Math.random() * 1000), client: '', name: '', type: 'Product launch', color: '#14432f', logo: '', rows: [], video: '',
      headline: '{name}, we made this for you.', message: 'Hello {name},\nWe have something new that could help {company}. Scan the code on the front to see it.', next: '', from: '', approved: false };
  }

  function home() {
    c = null;
    $('editor').hidden = true; $('home').hidden = false;
    var box = $('campaigns'); box.textContent = '';
    all.forEach(function (x) {
      var row = el('div', 'camp'), text = el('div'), btns = el('div');
      text.appendChild(el('b', '', (x.client || 'No client yet') + ': ' + (x.name || 'Untitled campaign')));
      text.appendChild(el('span', '', x.type + ' · ' + x.rows.length + ' people · ' + (x.approved ? 'Approved' : 'Draft')));
      var open = el('button', 'btn', 'Open'), del = el('button', 'link', 'Delete');
      open.type = del.type = 'button';
      open.onclick = function () { edit(x); };
      del.onclick = function () {
        if (!confirm('Delete this campaign and its list from this browser?')) return;
        all.splice(all.indexOf(x), 1); save(); home();
      };
      btns.appendChild(open); btns.appendChild(document.createTextNode(' ')); btns.appendChild(del);
      row.appendChild(text); row.appendChild(btns); box.appendChild(row);
    });
  }

  function edit(x) {
    c = x;
    $('home').hidden = true; $('editor').hidden = false;
    document.querySelectorAll('[data-f]').forEach(function (i) { i.value = c[i.getAttribute('data-f')]; });
    $('logo').value = ''; $('csv').value = '';
    $('logomsg').textContent = c.logo ? 'A logo is saved for this campaign.' : '';
    $('approved').checked = c.approved;
    list(); video(); title(); go(0);
  }
  function title() { $('title').textContent = (c.client || 'New campaign') + (c.name ? ': ' + c.name : ''); }

  // Any change to the card, list or video means the proof must be approved again.
  function changed() { c.approved = false; $('approved').checked = false; save(); }

  function parse(text) {
    var out = [], row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell.trim()); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell.trim()); cell = ''; out.push(row); row = [];
      } else cell += ch;
    }
    row.push(cell.trim()); out.push(row);
    return out.filter(function (r) { return r.some(Boolean); });
  }

  function load(text) {
    var data = parse(text), head = (data.shift() || []).map(function (h) { return h.toLowerCase(); });
    if (head.indexOf('name') < 0 || head.indexOf('address') < 0) { $('listmsg').textContent = 'That file needs a Name column and an Address column.'; return; }
    var rows = [], seen = Object.create(null), dup = 0, skipped = 0;
    data.forEach(function (r) {
      var o = {};
      HEAD.forEach(function (h) { var k = h.toLowerCase(), i = head.indexOf(k); o[k] = i < 0 ? '' : (r[i] || '').slice(0, 120); });
      if (!o.name || !o.address) { skipped++; return; }
      var key = (o.name + '|' + o.address + '|' + o.pin).toLowerCase();
      if (seen[key]) { dup++; return; }
      seen[key] = 1;
      o.pin = o.pin.replace(/\s/g, '');
      o.ok = /^[1-9]\d{5}$/.test(o.pin);
      rows.push(o);
    });
    var cut = Math.max(0, rows.length - MAX);
    c.rows = rows.slice(0, MAX); changed();
    list([dup && dup + ' duplicates removed', skipped && 'skipped for no name or address: ' + skipped, cut && cut + ' over the ' + MAX + ' limit left out'].filter(Boolean));
  }

  function list(notes) {
    var bad = c.rows.filter(function (o) { return !o.ok; }).length, box = $('listbox');
    box.textContent = '';
    $('listmsg').textContent = c.rows.length ? [c.rows.length + ' people'].concat(notes || [], bad ? [bad + ' with a PIN to check'] : []).join(' · ') : 'No list yet.';
    if (!c.rows.length) return;
    var t = el('table'), tr = el('tr');
    ['Name', 'Company', 'City', 'PIN'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
    t.appendChild(tr);
    c.rows.slice().sort(function (a, b) { return a.ok - b.ok; }).slice(0, 10).forEach(function (o) {
      var line = el('tr');
      [o.name, o.company, o.city, o.ok ? o.pin : (o.pin || 'missing') + ' (check)'].forEach(function (v) { line.appendChild(el('td', '', v)); });
      t.appendChild(line);
    });
    box.appendChild(t);
    if (c.rows.length > 10) box.appendChild(el('p', 'small', 'Showing 10, any with a PIN to check first.'));
  }

  function link() {
    try { var u = new URL(c.video.trim()); return u.protocol === 'https:' && u.hostname.indexOf('.') > 0 ? u.href : ''; } catch (e) { return ''; }
  }
  function video() {
    var u = link(), a = $('videotest');
    a.hidden = !u; if (u) a.href = u; else a.removeAttribute('href');
    $('videomsg').textContent = u ? 'Link ready. Open it once to check it plays.' : (c.video ? 'That is not a complete https link.' : '');
  }

  function merge(text, o) {
    return text.replace(/\{name\}/gi, function () { return o.name.split(' ')[0]; })
      .replace(/\{company\}/gi, function () { return o.company || 'your business'; })
      .replace(/\{client\}/gi, function () { return c.client || 'our company'; });
  }
  function qrNode() {
    var u = link();
    if (!u) return el('div', 'qr none', 'QR appears when a video link is added');
    var box = el('div', 'qr'), q = qrcode(0, 'M');
    q.addData(u); q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    return box;
  }
  function cards(o) {
    var front = el('div', 'pc front'), back = el('div', 'pc back'), f = el('div'), b = el('div');
    front.style.setProperty('--client', c.color); back.style.setProperty('--client', c.color);
    if (c.logo) { var img = el('img'); img.src = c.logo; img.alt = c.client; f.appendChild(img); }
    else f.appendChild(el('div', 'brandname', c.client || 'Client name'));
    f.appendChild(el('div', 'head', merge(c.headline, o)));
    var row = el('div', 'row'); row.appendChild(el('div', 'scanword', 'Scan to watch')); row.appendChild(qrNode()); f.appendChild(row);
    var left = el('div', 'left'), right = el('div', 'right');
    left.appendChild(el('div', 'msg', merge(c.message, o)));
    left.appendChild(el('div', 'do', merge(c.next, o)));
    left.appendChild(el('div', 'from', c.from ? 'From: ' + (c.client ? c.client + '\n' : '') + c.from : ''));
    right.appendChild(el('div', 'stampbox', 'Postage'));
    right.appendChild(el('div', 'to', [o.name, o.company, o.address, o.city, [o.state, o.pin].filter(Boolean).join(' ')].filter(Boolean).join('\n')));
    b.appendChild(left); b.appendChild(right);
    front.appendChild(f); back.appendChild(b);
    return [front, back];
  }
  function show(box, o) { box.textContent = ''; cards(o).forEach(function (n) { box.appendChild(n); }); }
  function person() { return c.rows[$('who').value] || c.rows[0] || EXAMPLE; }

  function proof() {
    var who = $('who'), keep = who.value;
    who.textContent = '';
    (c.rows.length ? c.rows : [EXAMPLE]).forEach(function (o, i) {
      var op = el('option', '', o.name + (c.rows.length ? '' : ' (example)')); op.value = i; who.appendChild(op);
    });
    if (keep && who.options[keep]) who.value = keep;
    show($('proof'), person());
    checks();
  }
  function checks() {
    var bad = c.rows.filter(function (o) { return !o.ok; }).length;
    var items = [
      [!!c.client, 'Client named'],
      [c.rows.length > 0, c.rows.length ? c.rows.length + ' people on the list' : 'Add a mailing list'],
      [c.rows.length > 0 && !bad, bad ? bad + ' PIN codes need fixing in the list' : 'PIN codes look complete'],
      [!!link(), 'Video link added'],
      [!!c.from, 'Return address added']
    ];
    var ul = $('checks'); ul.textContent = '';
    items.forEach(function (i) { ul.appendChild(el('li', i[0] ? '' : 'no', i[1])); });
    var ready = items.every(function (i) { return i[0]; });
    $('approved').disabled = !ready;
    $('printall').disabled = $('export').disabled = !(ready && c.approved);
  }

  function go(n) {
    document.querySelectorAll('[data-step]').forEach(function (p) { p.hidden = p.getAttribute('data-step') !== String(n); });
    document.querySelectorAll('.tabs button').forEach(function (b, i) { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (n === 3) show($('cardpv'), c.rows[0] || EXAMPLE);
    if (n === 4) proof();
  }

  function print(people) {
    var sheet = $('sheet'); sheet.textContent = '';
    people.forEach(function (o) { cards(o).forEach(function (n) { sheet.appendChild(n); }); });
    var wait = Array.prototype.map.call(sheet.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; });
    Promise.all(wait).then(function () { window.print(); });
  }
  function download(name, rows) {
    var text = '﻿' + rows.map(function (r) {
      return r.map(function (v) {
        v = String(v);
        if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
        return '"' + v.replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');
    var a = el('a'), url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  $('new').onclick = function () { var x = blank(); all.unshift(x); save(); edit(x); };
  $('demo').onclick = function () {
    var x = blank();
    x.client = 'Sample Client'; x.name = 'Sample launch'; x.next = 'WhatsApp us on +91 00000 00000'; x.from = '1 Example Street\nHyderabad 500001'; x.video = 'https://cardsthatplay.com/assets/play.mp4';
    all.unshift(x); edit(x); load(SAMPLE);
  };
  $('back').onclick = home;
  $('editor').addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]');
    if (b) { go(Number(b.getAttribute('data-go'))); window.scrollTo(0, 0); }
  });
  document.querySelectorAll('[data-f]').forEach(function (i) {
    i.addEventListener('input', function () {
      c[i.getAttribute('data-f')] = i.value; changed(); title(); video();
      if (!document.querySelector('[data-step="3"]').hidden) show($('cardpv'), c.rows[0] || EXAMPLE);
    });
  });
  $('logo').addEventListener('change', function () {
    var f = this.files[0], target = c;
    if (!f) return;
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      var k = Math.min(1, 500 / img.width, 250 / img.height), cv = el('canvas');
      cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      target.logo = cv.toDataURL('image/png'); target.approved = false; save();
      if (c === target) { $('approved').checked = false; $('logomsg').textContent = 'Logo added.'; }
    };
    img.onerror = function () { URL.revokeObjectURL(url); $('logomsg').textContent = 'That image could not be read.'; };
    img.src = url;
  });
  $('csv').addEventListener('change', function () {
    var f = this.files[0], target = c;
    if (!f) return;
    if (f.size > 2000000) { $('listmsg').textContent = 'That file is over 2 MB. Try a smaller one.'; return; }
    var r = new FileReader();
    r.onload = function () { if (c === target) load(String(r.result)); };
    r.readAsText(f);
  });
  $('samplelist').onclick = function () { load(SAMPLE); };
  $('template').onclick = function () { download('mailing-list-template.csv', [HEAD]); };
  $('who').onchange = function () { show($('proof'), person()); };
  $('approved').onchange = function () { c.approved = this.checked; save(); checks(); };
  $('print1').onclick = function () { print([person()]); };
  $('printall').onclick = function () { print(c.rows); };
  $('export').onclick = function () {
    var u = link();
    download('mailing-list.csv', [HEAD.concat(['Headline', 'Video link'])].concat(c.rows.map(function (o) {
      return [o.name, o.company, o.address, o.city, o.state, o.pin, merge(c.headline, o), u];
    })));
  };

  home();
})();
