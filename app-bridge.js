// Shows the order app inside cardsthatplay.com, so the address stays cardsthatplay.com.
(function () {
  var wrap = document.getElementById('app'), path = location.pathname.replace(/\/index\.html$/, '/'), clean = path.length > 1 ? path.replace(/\/$/, '') : path;
  var frame, shown = false;
  function msg(t) { wrap.innerHTML = '<p style="font:17px/1.6 -apple-system,Segoe UI,sans-serif;max-width:560px;margin:18vh auto;padding:0 20px;color:#1D2A24;text-align:center">' + t + '</p>'; }
  msg('Loading&hellip;');
  fetch('/tunnel.json?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (c) {
    if (!c || !c.url) throw new Error('no url');
    frame = document.createElement('iframe');
    frame.src = c.url + clean + location.search; frame.title = 'Cards That Play';
    frame.setAttribute('allow', 'autoplay; fullscreen; camera; microphone');
    frame.style.cssText = 'width:100%;border:0;display:block;min-height:100vh;background:#FBF5EA';
    window.addEventListener('message', function (e) {
      if (!e.data || !e.data.ctp || e.source !== frame.contentWindow) return;
      shown = true; if (e.data.path && e.data.path !== location.pathname + location.search) { try { history.replaceState(null, '', e.data.path); } catch (_) {} } if (e.data.h) frame.style.height = Math.max(e.data.h, 300) + 'px'; if (e.data.top) window.scrollTo(0, 0);
    });
    wrap.innerHTML = ''; wrap.appendChild(frame);
    setTimeout(function () { if (!shown) msg('We are updating this page. Please try again in a minute.<br><a href="/index.html">Back to the home page</a>'); }, 15000);
  }).catch(function () { msg('We are updating this page. Please try again in a minute.<br><a href="/index.html">Back to the home page</a>'); });
})();
