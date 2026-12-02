// Under construction: pages that take payment ask for a test login. Remove the gate.js line from those pages (and this file) when ordering is live.
// This keeps visitors out of the pages; it is not server security.
(function () {
  'use strict';
  var KEY = 'ctp-gate', HASH = '127f0bbc4e403e985acbb98c333e422cc4d56d399712750c783d4531d86c13f9';
  try { if (localStorage.getItem(KEY) === HASH) return; } catch (e) {}
  var root = document.documentElement; root.classList.add('ctp-locked');
  var css = document.createElement('style');
  css.textContent = 'html.ctp-locked body>*:not(#ctp-gate){display:none!important}#ctp-gate{max-width:420px;margin:0 auto;padding:48px 20px;text-align:center}'
    + '#ctp-gate input{display:block;width:100%;padding:12px;margin:8px 0 0;border:1px solid var(--line);border-radius:10px;font:inherit;background:var(--card);color:var(--ink)}'
    + '#ctp-gate button{border:0;cursor:pointer;font-family:inherit;width:100%;margin:14px 0 0}#ctp-gate details{margin-top:28px;text-align:left}#ctp-gate summary{cursor:pointer;text-align:center;color:var(--mute)}#ctp-gate .bad{color:var(--red);font-weight:700}';
  document.head.appendChild(css);
  function build() {
    var d = document.createElement('main'); d.id = 'ctp-gate';
    d.innerHTML = '<h1>Under construction</h1><p>Card ordering is not open yet. Please check back soon, or write to <a href="mailto:hello@cardsthatplay.com">hello@cardsthatplay.com</a>.</p>'
      + '<p><a class="btn" href="/trial.html">Make a free AI video</a></p><p><a href="/index.html">Back to the home page</a></p>'
      + '<details><summary>Test login</summary><form><input name="u" autocomplete="username" placeholder="Username" aria-label="Username" autocapitalize="none">'
      + '<input name="p" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password"><button class="btn" type="submit">Log in</button><p class="bad" hidden>That did not match.</p></form></details>';
    document.body.insertBefore(d, document.body.firstChild);
    var f = d.querySelector('form');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = f.u.value.trim().toLowerCase() + ':' + f.p.value.trim();
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (b) {
        var h = Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        if (h !== HASH) { d.querySelector('.bad').hidden = false; return; }
        try { localStorage.setItem(KEY, h); } catch (err) {}
        d.remove(); root.classList.remove('ctp-locked');
      });
    });
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
