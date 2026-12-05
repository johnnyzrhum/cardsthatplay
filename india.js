// India campaign walk-through. Everything stays in the browser: no upload, no storage, no network calls.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var panels = document.querySelectorAll('[data-step]');
  var tabs = document.querySelectorAll('.tabs button');
  var rows = [];
  var SAMPLE = 'Name,Company,Address,City,PIN\nPriya Sharma,Sample Textiles,12 Example Road,Pune,411001\nArjun Nair,Example Foods,4 Demo Street,Kochi,682001\nMeera Iyer,Test Learning,88 Sample Lane,Chennai,600001';
  var EXAMPLE = { name: 'Priya Sharma', company: 'Sample Textiles', address: '12 Example Road', city: 'Pune', pin: '411001' };

  function parse(text) {
    var out = [], row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell.trim()); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell.trim()); cell = ''; out.push(row); row = [];
      } else cell += c;
    }
    row.push(cell.trim()); out.push(row);
    return out.filter(function (r) { return r.some(Boolean); });
  }

  function el(tag, text) { var e = document.createElement(tag); e.textContent = text; return e; }

  function load(text) {
    var data = parse(text), head = (data.shift() || []).map(function (h) { return h.toLowerCase(); });
    var keys = ['name', 'company', 'address', 'city', 'pin'];
    var box = $('listbox'); box.textContent = ''; rows = [];
    if (head.indexOf('name') < 0) { $('listmsg').textContent = 'That file has no Name column.'; fill(); return; }
    var seen = {}, badPin = 0, dup = 0;
    data.forEach(function (r) {
      var o = {};
      keys.forEach(function (k) { var i = head.indexOf(k); o[k] = i < 0 ? '' : (r[i] || ''); });
      if (!o.name) return;
      var key = (o.name + '|' + o.address + '|' + o.pin).toLowerCase();
      if (seen[key]) { dup++; return; }
      seen[key] = 1;
      o.ok = /^[1-9]\d{5}$/.test(o.pin.replace(/\s/g, ''));
      if (!o.ok) badPin++;
      rows.push(o);
    });
    $('listmsg').textContent = rows.length + ' people. ' + dup + ' duplicates removed. ' + badPin + ' with a PIN to check.';
    var t = document.createElement('table'), tr = document.createElement('tr');
    ['Name', 'Company', 'City', 'PIN'].forEach(function (h) { tr.appendChild(el('th', h)); });
    t.appendChild(tr);
    rows.slice(0, 8).forEach(function (o) {
      var line = document.createElement('tr');
      [o.name, o.company, o.city, o.ok ? o.pin : (o.pin || 'missing') + ' (check)'].forEach(function (v) { line.appendChild(el('td', v)); });
      t.appendChild(line);
    });
    if (rows.length) box.appendChild(t);
    if (rows.length > 8) box.appendChild(el('p', 'Showing the first 8.'));
    fill();
  }

  function fill() {
    var who = $('who'); who.textContent = '';
    (rows.length ? rows.slice(0, 200) : [EXAMPLE]).forEach(function (o, i) {
      var op = el('option', o.name + (rows.length ? '' : ' (example)')); op.value = i; who.appendChild(op);
    });
    preview();
  }

  function picked(name) { return document.querySelector('input[name=' + name + ']:checked').value; }
  function merge(text, o) {
    return text.replace(/\{name\}/gi, function () { return o.name.split(' ')[0]; })
      .replace(/\{company\}/gi, function () { return o.company || 'your business'; });
  }

  function preview() {
    var o = rows[$('who').value] || EXAMPLE;
    $('pvco').textContent = $('co').value || 'Your company';
    $('pvfront').textContent = merge($('front').value, o);
    $('pvto').textContent = [o.name, o.company, o.address, [o.city, o.pin].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    $('pvscript').textContent = '“' + merge($('script').value, o) + '”';
    $('pvcta').textContent = picked('cta');
  }

  function review() {
    var lines = [
      ['Campaign', $('cname').value || 'Not named'],
      ['Type', picked('type')],
      ['Company', $('co').value || 'Not given'],
      ['People', rows.length ? String(rows.length) : 'No list yet'],
      ['Language', $('lang').value],
      ['Card front', $('front').value],
      ['Video words', $('script').value],
      ['Button', picked('cta')]
    ];
    var t = $('sum'); t.textContent = '';
    lines.forEach(function (l) {
      var tr = document.createElement('tr'); tr.appendChild(el('th', l[0])); tr.appendChild(el('td', l[1])); t.appendChild(tr);
    });
    $('send').href = 'mailto:hello@cardsthatplay.com?subject=' + encodeURIComponent('India campaign outline') +
      '&body=' + encodeURIComponent(lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n'));
  }

  function go(n) {
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-step') !== String(n); });
    tabs.forEach(function (b, i) { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (n === 3) preview();
    if (n === 4) review();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]');
    if (!b) return;
    go(Number(b.getAttribute('data-go')));
    var top = $('build').getBoundingClientRect().top;
    if (top < 0) $('build').scrollIntoView();
  });
  $('build').addEventListener('input', preview);
  $('sample').addEventListener('click', function () { load(SAMPLE); });
  $('csv').addEventListener('change', function () {
    var f = this.files[0];
    if (!f) return;
    if (f.size > 2000000) { $('listmsg').textContent = 'That file is over 2 MB. Try a smaller one.'; return; }
    var r = new FileReader();
    r.onload = function () { load(String(r.result)); };
    r.readAsText(f);
  });
  $('logo').addEventListener('change', function () {
    var f = this.files[0], img = $('pvlogo');
    if (!f) { img.hidden = true; return; }
    var r = new FileReader();
    r.onload = function () { img.src = r.result; img.hidden = false; };
    r.readAsDataURL(f);
  });

  fill();
  go(0);
})();
