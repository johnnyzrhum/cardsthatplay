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
    var vhtml = videos.length ? '<h2>Your videos</h2><ul>' + videos.map(function (v) { return '<li><a href="trial.html?t=' + encodeURIComponent(v.public_token) + '">Watch: ' + esc(String(v.theme || 'Your video').slice(0, 60)) + '</a> (' + esc(new Date(v.created_at).toLocaleDateString()) + ')' + (v.status && v.status !== 'ready' ? ', still being made' : '') + '</li>'; }).join('') + '</ul>' : '';
    if (!orders.length) { box.innerHTML = vhtml || '<p>Nothing found for this email.</p>'; return; }
    box.innerHTML = vhtml + '<table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Ordered</th><th align="left">Card</th><th align="left">Status</th><th></th></tr></thead><tbody>' +
      orders.map(function (o) {
        return '<tr><td>' + esc(new Date(o.created_at).toLocaleDateString()) + '</td><td>' + esc(NAME[o.product] || o.product) + ' x ' + esc(o.qty) + '</td><td>' + esc(STATUS[o.status] || o.status) +
          '</td><td><a href="order.html?t=' + encodeURIComponent(o.public_token) + '">Open</a></td></tr>';
      }).join('') + '</tbody></table>';
  }
  // Signing in leaves a key in this browser, so the page opens straight to your things next time.
  function session() { try { var x = JSON.parse(localStorage.getItem('ctp_session') || 'null'); return x && x.s ? x : null; } catch (e) { return null; } }
  function keep(r) { try { if (r.session) localStorage.setItem('ctp_session', JSON.stringify({ s: r.session, email: r.email })); } catch (e) {} }
  function forget() { try { localStorage.removeItem('ctp_session'); sessionStorage.removeItem('ctp_orders'); } catch (e) {} }
  function signedIn(r) {
    var x = session(); list(r.orders, r.videos);
    if (!x) return;
    var top = document.createElement('p');
    top.innerHTML = 'Signed in as <b>' + esc(x.email) + '</b>. <a class="btn" href="trial.html">Make a video</a> <button type="button" class="btn alt" id="signout">Sign out</button>';
    box.insertBefore(top, box.firstChild);
    document.getElementById('signout').onclick = function () { forget(); post('/signout', { session: x.s }).catch(function () {}).then(function () { form(); }); };
  }
  function form(note) {
    box.innerHTML = (note ? '<p class="err">' + esc(note) + '</p>' : '') + '<p>Enter your email and we will send you a link to sign in. No password needed.</p><label>Email<input type="email" id="em" autocomplete="email" maxlength="200"></label><p><button class="btn" id="go" type="button">Email me a link</button></p><div id="msg" class="small" role="status"></div><p class="small">You do not need to sign in to make a video: <a href="trial.html">continue as a guest</a>.</p>';
    document.getElementById('go').onclick = function () {
      var b = this, email = document.getElementById('em').value.trim(), say = function (m) { document.getElementById('msg').textContent = m; b.disabled = false; };
      b.disabled = true;
      fetch(API + '/signin/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email }) })
        .then(function (r) {
          // Until the server has sign-in, the older link (for people who already have a video or order) still works.
          if (r.status === 404 || r.status === 401) return post('/my-orders/link', { email: email }).then(function (j) { say(j.message); });
          return r.json().then(function (j) { say(j.message || j.error || 'Something went wrong.'); });
        })
        .catch(function (e) { say(e instanceof TypeError ? CLOSED : e.message); });
    };
  }
  function mySession(note) {
    var x = session();
    if (!x) return form(note);
    post('/me', { session: x.s }).then(signedIn).catch(function (e) {
      if (e.message === 'Please sign in again.') { forget(); return form(e.message); }
      box.innerHTML = '<p class="err">' + esc(e.message) + '</p>';
    });
  }
  box.textContent = 'Loading...';
  if (k) {
    history.replaceState(null, '', 'my-orders.html');
    post('/my-orders', { token: k }).then(function (r) { keep(r); signedIn(r); })
      .catch(function (e) { mySession(e.message); });
    return;
  }
  mySession();
})();
