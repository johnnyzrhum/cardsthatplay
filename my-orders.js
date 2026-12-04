(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var box = document.getElementById('box'), $ = function (id) { return document.getElementById(id); }, k = new URLSearchParams(location.search).get('k');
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
  var HELP = '<p>Need help with an order? Write to <a href="mailto:hello@cardsthatplay.com">hello@cardsthatplay.com</a>.</p>';
  function field(id, label, type, auto) { return '<label for="' + id + '">' + label + '</label><input type="' + type + '" id="' + id + '" autocomplete="' + auto + '" maxlength="' + (type === 'password' ? 72 : 200) + '">'; }
  function soon() {
    box.innerHTML = '<p><b>Sign-in with your email and a password is opening soon.</b></p><p>Until then, keep the private link to each video. Videos made on this device are listed on the <a href="trial.html">free video page</a>.</p>' + HELP;
  }
  function signinForm(note) {
    box.innerHTML = (note ? '<p class="err">' + esc(note) + '</p>' : '') +
      '<form id="in" novalidate><h2>Sign in</h2>' + field('in-email', 'Your email', 'email', 'username') + field('in-pass', 'Password', 'password', 'current-password') +
      '<p><button class="btn">Sign in</button></p><p class="err" id="in-msg" hidden></p></form>' +
      '<form id="new" novalidate><h2>Create an account, or set a new password</h2><p>We email you a link, and you choose your password there. This shows the email is yours.</p>' + field('new-email', 'Your email', 'email', 'email') +
      '<p><button class="btn alt">Email me the link</button></p><p class="small" id="new-msg" role="status"></p></form>' + HELP;
    var msg = function (m) { $('in-msg').textContent = m; $('in-msg').hidden = !m; };
    var good = function (i) { return i.value.trim() && i.checkValidity(); };
    $('in').onsubmit = function (e) {
      e.preventDefault();
      if (!good($('in-email')) || !$('in-pass').value) return msg('Enter your email and password.');
      msg('');
      post('/signin', { email: $('in-email').value.trim(), password: $('in-pass').value }).then(function (r) { keep(r); signedIn(r); }).catch(function (x) { msg(x.message); });
    };
    $('new').onsubmit = function (e) {
      e.preventDefault();
      var say = function (m) { $('new-msg').textContent = m; };
      if (!good($('new-email'))) return say('Enter your email.');
      say('Sending...');
      post('/signin/link', { email: $('new-email').value.trim() }).then(function (r) { say(r.message); }).catch(function (x) { say(x.message); });
    };
  }
  // Opened from the emailed link: choose the password.
  function passwordForm(token) {
    box.innerHTML = '<form id="set" novalidate><h2>Choose your password</h2><p>At least 10 characters.</p>' + field('set-pass', 'Password', 'password', 'new-password') + field('set-again', 'Type it again', 'password', 'new-password') +
      '<p><button class="btn">Save and sign in</button></p><p class="err" id="set-msg" hidden></p></form><p class="small"><a href="my-orders.html">The link has already been used or has run out? Ask for a new one.</a></p>';
    var msg = function (m) { $('set-msg').textContent = m; $('set-msg').hidden = !m; };
    $('set').onsubmit = function (e) {
      e.preventDefault();
      var p = $('set-pass').value;
      if (p.length < 10) return msg('Use at least 10 characters.');
      if (p !== $('set-again').value) return msg('The two passwords are not the same.');
      msg('');
      post('/password', { token: token, password: p }).then(function (r) { keep(r); signedIn(r); }).catch(function (x) { msg(x.message); });
    };
  }
  // Sign-in is shown only where the server has accounts; an older server answers differently.
  function form(note) {
    fetch(API + '/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.error === 'Please sign in again.') signinForm(note); else soon(); }).catch(soon);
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
    history.replaceState(null, '', 'my-orders.html');   // keep the key out of history
    passwordForm(k);
    return;
  }
  mySession();
})();
