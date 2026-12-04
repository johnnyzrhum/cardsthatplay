(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var p = new URLSearchParams(location.search), t = p.get('t');
  var box = document.getElementById('status');
  var MSG = {
    draft: ['Not paid yet', 'Your order was started but not paid. <a href="index.html#options">Start again</a>.'],
    awaiting_payment: ['Waiting for payment', 'We have not received your payment yet. If you just paid, this page updates in a moment.'],
    buyer_review: ['Check your card', 'Watch your video and look at the card. Nothing is printed until you approve it.'],
    paid: ['Payment received', 'Thank you. We are preparing your card and will email you a preview.'],
    processing: ['Making your card', 'We are preparing your video and card.'],
    preview_ready: ['Approved, thank you', 'We are doing a final check and then printing your card.'],
    approved: ['Approved', 'Your card is queued for printing and mailing.'],
    sent: ['Mailed', 'Your card is in the mail.'],
    failed: ['We hit a problem', 'Please write to hello@cardsthatplay.com with this page link and we will fix it.'],
    refunded: ['Refunded', 'This order was refunded.'], cancelled: ['Cancelled', 'This order was cancelled.'],
  };
  if (!t) { box.innerHTML = '<p>We could not find that order. Check the link in your email.</p>'; return; }
  var n = 0;
  var MSGBACK = 'Back of card: ';
  function post(path, body) {
    return fetch(API + '/orders/' + encodeURIComponent(t) + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j; }); });
  }
  function esc(x) { var d = document.createElement('div'); d.textContent = x || ''; return d.innerHTML; }
  function review(pv) {
    var h = '';
    if (pv.video_url) h += '<video controls playsinline src="' + esc(pv.video_url) + '" style="max-width:100%;border-radius:12px;background:#000"></video>';
    if (pv.front_url) h += '<p class="small">Front of your card (the QR code opens your video):</p><img src="' + esc(pv.front_url) + '" alt="Front of your card" style="max-width:100%;border-radius:10px">';
    if (pv.message) h += '<p class="small">' + MSGBACK + esc(pv.message) + '</p>';
    h += '<p><button class="btn" id="approve" type="button">Approve and print</button></p>';
    if (pv.can_redo) h += '<p class="small">Not right? You can ask for one change, free.</p><textarea id="note" maxlength="300" placeholder="What should change?" style="width:100%;min-height:70px"></textarea><p><button class="btn alt" id="redo" type="button">Make a change</button></p>';
    else h += '<p class="small">Something not right? Do not approve it: write to <a href="mailto:hello@cardsthatplay.com">hello@cardsthatplay.com</a> with this page link.</p>';
    h += '<div class="err" id="rv-err" hidden></div>';
    box.insertAdjacentHTML('beforeend', h);
    var vid = box.querySelector('video'); if (vid && pv.download_url) vid.insertAdjacentElement('afterend', window.ctpDownload(pv.download_url));
    var fail = function (e) { var x = document.getElementById('rv-err'); x.textContent = e.message; x.hidden = false; };
    document.getElementById('approve').onclick = function () { this.disabled = true; post('/approve').then(function () { location.reload(); }).catch(fail); };
    var r = document.getElementById('redo');
    if (r) r.onclick = function () { this.disabled = true; post('/redo', { note: document.getElementById('note').value }).then(function () { location.reload(); }).catch(function (e) { r.disabled = false; fail(e); }); };
  }
  function load() {
    fetch(API + '/orders/' + encodeURIComponent(t)).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (o) {
      var m = MSG[o.status] || [o.status, ''];
      var extra = p.get('cancelled') && o.status !== 'paid' ? '<p>Payment was cancelled. Nothing was charged. <a href="index.html#options">Try again</a>.</p>' : '';
      box.innerHTML = '<h2>' + m[0] + '</h2><p>' + m[1] + '</p>' + extra + '<p class="small">Order total $' + (o.amount_cents / 100).toFixed(2) + ' &middot; ' + o.qty + ' card' + (o.qty > 1 ? 's' : '') + '. Keep this page link: it is how you check on your order.</p>';
      if (o.status === 'buyer_review' && o.preview) review(o.preview);
      if (o.can_send_more) box.insertAdjacentHTML('beforeend', '<p><a class="btn" href="send-more.html?t=' + encodeURIComponent(t) + '">Send more cards</a></p><p class="small">The same video, mailed to someone new. $4.99 for one card, $3.99 for each one after it.</p>');
      if (p.get('paid') && ['draft', 'awaiting_payment'].indexOf(o.status) > -1 && n++ < 20) setTimeout(load, 3000);
    }).catch(function () { box.innerHTML = '<p>We could not find that order. Check the link in your email.</p>'; });
  }
  load();
})();
