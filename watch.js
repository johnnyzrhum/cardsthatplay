// Watch-only page for a shared video: the video and nothing else.
(function () {
  'use strict';
  var API = (window.CTP_API || 'https://cinematic-1.onrender.com/api/v1/public/cards');
  var t = new URLSearchParams(location.search).get('t'), msg = document.getElementById('msg'), tries = 0;
  var GONE = 'We could not find this video. Please check the link.';
  if (!t) { msg.textContent = GONE; return; }
  (function load() {
    fetch(API + '/trials/' + encodeURIComponent(t)).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (s) {
      if (s.status === 'ready' && s.video_url) {
        var v = document.createElement('video');
        v.controls = true; v.playsInline = true; v.preload = 'auto'; v.src = s.video_url + '#t=0.1';
        document.body.replaceChild(v, msg);
      } else if (s.status === 'failed') msg.textContent = 'This video could not be made.';
      else { msg.textContent = 'This video is still being made. It will appear here.'; if (tries++ < 360) setTimeout(load, 5000); }
    }).catch(function () { msg.textContent = GONE; });
  })();
})();
