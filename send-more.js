// Cards That Play: "Send more cards". The finished video of an order, mailed to new addresses.
(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var MAX = 13, $ = function (id) { return document.getElementById(id); };
  var t = new URLSearchParams(location.search).get('t'), made = null;

  function say(html) { $('state').innerHTML = html; $('state').hidden = false; $('form').hidden = true; }
  function err(msg) { $('e-pay').textContent = msg || ''; $('e-pay').hidden = !msg; }
  function money(c) { return '$' + (c / 100).toFixed(2); }
  function blocks() { return Array.prototype.slice.call(document.querySelectorAll('.addr')); }
  function refresh() {
    var all = blocks();
    all.forEach(function (d, i) {
      d.querySelector('legend').textContent = 'Card ' + (i + 1) + ' goes to';
      d.querySelector('[data-remove]').hidden = all.length === 1;
    });
    $('add').hidden = all.length >= MAX;
    $('price-line').textContent = money(499 + (all.length - 1) * 399);
  }
  function addBlock() {
    var d = document.createElement('fieldset'); d.className = 'addr';
    d.innerHTML = '<legend></legend>' +
      '<label>Name<input data-f="name" autocomplete="off" maxlength="80"></label>' +
      '<label>Street address<input data-f="street" autocomplete="off" maxlength="100"></label>' +
      '<label>Apt / suite (optional)<input data-f="apt" autocomplete="off" maxlength="40"></label>' +
      '<div class="row3"><label>City<input data-f="city" autocomplete="off" maxlength="60"></label>' +
      '<label>State<input data-f="state" autocomplete="off" maxlength="2" placeholder="TX"></label>' +
      '<label>ZIP<input data-f="zip" inputmode="numeric" autocomplete="off" maxlength="10"></label></div>' +
      '<p><button type="button" class="btn alt" data-remove>Remove</button></p>';
    d.querySelector('[data-remove]').addEventListener('click', function () { d.remove(); made = null; refresh(); });
    $('addrs').appendChild(d); refresh();
  }
  function readAddrs() {
    return blocks().map(function (d) {
      var o = {}; Array.prototype.forEach.call(d.querySelectorAll('[data-f]'), function (i) { o[i.dataset.f] = i.value.trim(); }); return o;
    });
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error((j.errors && j.errors.join(' ')) || j.error || 'Ordering is not open just yet. Please write to hello@cardsthatplay.com.');
        return j;
      }); });
  }

  if (!t) { say('<p>Open this page from your order. <a href="my-orders.html">Find my orders</a></p>'); return; }
  $('back').href = 'order.html?t=' + encodeURIComponent(t);
  fetch(API + '/orders/' + encodeURIComponent(t)).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (o) {
    if (!o.can_send_more) { say('<p>More cards can be sent once this card is finished. <a href="order.html?t=' + encodeURIComponent(t) + '">Back to my order</a></p>'); return; }
    $('message').value = o.message || '';
    addBlock(); $('state').hidden = true; $('form').hidden = false;
  }).catch(function () { say('<p>We could not find that order. <a href="my-orders.html">Find my orders</a></p>'); });

  $('add').addEventListener('click', function () { made = null; addBlock(); });
  $('form').addEventListener('input', function (e) { if (e.target.id !== 'c-terms') made = null; });
  $('pay').addEventListener('click', function () {
    err();
    var list = readAddrs();
    var bad = list.some(function (a) { return !a.name || !a.street || !a.city || !/^[A-Za-z]{2}$/.test(a.state) || !/^\d{5}(-\d{4})?$/.test(a.zip); });
    if (bad) return err('Please complete every address: name, street, city, 2-letter state and a 5-digit ZIP.');
    if (!$('message').value.trim()) return err('Write the message for the back of the card.');
    if (!$('c-terms').checked) return err('Please tick the box to continue.');
    var btn = $('pay'); btn.disabled = true; btn.textContent = 'Working...';
    // Pressing the button again after a payment problem reuses the same draft, unless something was changed.
    var draft = made ? Promise.resolve(made) : post('/orders/' + encodeURIComponent(t) + '/more', { recipients: list, message: $('message').value.trim(), consent: { terms: true } });
    draft.then(function (d) { made = d; return post('/orders/' + encodeURIComponent(d.token) + '/checkout'); })
      .then(function (c) { window.location.href = c.url; })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Try again'; err(e instanceof TypeError ? 'We could not reach the order service. Please try again.' : e.message); });
  });
})();
