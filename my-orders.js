(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var box = document.getElementById('box'), k = new URLSearchParams(location.search).get('k');
  var CLOSED = 'Orders are not available just yet. Please try again soon, or write to hello@cardsthatplay.com.';
  var STATUS = { awaiting_payment: 'Waiting for payment', paid: 'Paid', processing: 'Making your card', buyer_review: 'Waiting for your approval',
    preview_ready: 'Approved, final check', approved: 'Queued to print', sent: 'Mailed', failed: 'We hit a problem', refunded: 'Refunded', cancelled: 'Cancelled' };
  var NAME = { upload: 'Upload card', premade: 'Premade scene card', generate: 'AI card', client: 'Client cards' };
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (r.status === 404 || r.status >= 502) throw new Error(CLOSED); return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j; }); })
      .catch(function (e) { throw (e instanceof TypeError ? new Error(CLOSED) : e); });
  }
  function esc(x) { var d = document.createElement('div'); d.textContent = x == null ? '' : x; return d.innerHTML; }
  function list(orders, videos) {
    videos = videos || [];
    var vhtml = videos.length ? '<h2>Your free videos</h2><ul>' + videos.map(function (v) { return '<li><a href="trial.html?t=' + encodeURIComponent(v.public_token) + '">Watch: ' + esc(String(v.theme || 'Your video').slice(0, 60)) + '</a> (' + esc(new Date(v.created_at).toLocaleDateString()) + ')</li>'; }).join('') + '</ul>' : '';
    if (!orders.length) { box.innerHTML = vhtml || '<p>Nothing found for this email.</p>'; return; }
    box.innerHTML = vhtml + '<table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Ordered</th><th align="left">Card</th><th align="left">Status</th><th></th></tr></thead><tbody>' +
      orders.map(function (o) {
        return '<tr><td>' + esc(new Date(o.created_at).toLocaleDateString()) + '</td><td>' + esc(NAME[o.product] || o.product) + ' x ' + esc(o.qty) + '</td><td>' + esc(STATUS[o.status] || o.status) +
          '</td><td><a href="order.html?t=' + encodeURIComponent(o.public_token) + '">Open</a></td></tr>';
      }).join('') + '</tbody></table>';
  }
  if (k) {
    box.textContent = 'Loading...';
    var saved = null; try { saved = JSON.parse(sessionStorage.getItem('ctp_orders') || 'null'); } catch (e) {}
    post('/my-orders', { token: k }).then(function (r) { try { sessionStorage.setItem('ctp_orders', JSON.stringify({ o: r.orders, v: r.videos || [] })); } catch (e) {} history.replaceState(null, '', 'my-orders.html'); list(r.orders, r.videos); })
      .catch(function (e) { if (saved) list(saved.o || saved, saved.v); else box.innerHTML = '<p class="err">' + esc(e.message) + '</p><p><a href="my-orders.html">Get a new link</a></p>'; });
    return;
  }
  var saved2 = null; try { saved2 = JSON.parse(sessionStorage.getItem('ctp_orders') || 'null'); } catch (e) {}
  if (saved2) { list(saved2.o || saved2, saved2.v); return; }
  box.innerHTML = '<p>Enter the email you used for your card order or free video. We will send you a link, no password needed.</p><label>Email<input type="email" id="em" autocomplete="email" maxlength="200"></label><p><button class="btn" id="go" type="button">Email me a link</button></p><div id="msg" class="small"></div>';
  document.getElementById('go').onclick = function () {
    var b = this; b.disabled = true;
    post('/my-orders/link', { email: document.getElementById('em').value.trim() })
      .then(function (r) { document.getElementById('msg').textContent = r.message; b.disabled = false; })
      .catch(function (e) { document.getElementById('msg').textContent = e.message; b.disabled = false; });
  };
})();
