// Cards That Play: share buttons in the footer. Always shares the home page, never the current address,
// so an order or sign-in link can't be passed on by accident. No third-party scripts or tracking.
(function () {
  var wrap = document.querySelector('footer .wrap');
  if (!wrap) return;
  var url = 'https://cardsthatplay.com/';
  var text = 'Cards That Play: a real card that plays a video.';
  var u = encodeURIComponent(url), t = encodeURIComponent(text);
  var icon = {
    share: '<path d="M18 16a3 3 0 0 0-2.2 1l-6.9-3.5a3 3 0 0 0 0-3L15.8 7A3 3 0 1 0 15 5l.1.9-6.9 3.5a3 3 0 1 0 0 5.2l6.9 3.5-.1.9a3 3 0 1 0 3-3z"/>',
    facebook: '<path d="M14 8.5V7c0-.8.3-1.2 1.3-1.2H17V3h-2.6C11.7 3 10.5 4.4 10.5 6.8v1.7H8.5v3h2V21H14v-9.500h2.600l.4-3z"/>',
    x: '<path d="M3 3h5.2l4.2 5.8L17.500 3H20l-6.4 7.3L21 21h-5.200l-4.600-6.3L5.700 21H3.200l6.8-7.8z"/>',
    linkedin: '<path d="M4 9h3.5v12H4zM5.8 3a2.1 2.1 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200zM10 9h3.3v1.700c.5-.9 1.700-2 3.600-2 3.600 0 4.100 2.300 4.100 5.300v7h-3.500v-6.200c0-1.500 0-3.300-2-3.300s-2.300 1.500-2.300 3.200V21H10z"/>',
    link: '<path d="M10.600 13.400a1 1 0 0 1 0-1.400l2.600-2.600a1 1 0 1 1 1.400 1.400L12 13.400a1 1 0 0 1-1.400 0zM7 21a4 4 0 0 1-2.800-6.8L7 11.400 8.400 12.800 5.600 15.600a2 2 0 0 0 2.800 2.800l2.800-2.800 1.400 1.400-2.800 2.800A4 4 0 0 1 7 21zm10-8.400-1.400-1.400 2.8-2.800a2 2 0 0 0-2.800-2.800l-2.800 2.800L11.400 7l2.8-2.8a4 4 0 0 1 5.6 5.6z"/>'
  };
  function svg(name) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">' + icon[name] + '</svg>';
  }
  var row = document.createElement('div');
  row.className = 'share';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Share Cards That Play');
  var html = '<span>Share:</span>';
  if (navigator.share) html += '<button type="button" data-act="native">' + svg('share') + 'Share</button>';
  [['facebook', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
   ['x', 'X', 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t],
   ['linkedin', 'LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u]
  ].forEach(function (s) {
    html += '<a href="' + s[2] + '" target="_blank" rel="noopener noreferrer">' + svg(s[0]) + s[1] + '</a>';
  });
  html += '<button type="button" data-act="copy">' + svg('link') + '<b aria-live="polite">Copy link</b></button>';
  row.innerHTML = html;
  wrap.insertBefore(row, wrap.querySelector('details'));
  row.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'native') {
      navigator.share({ title: 'Cards That Play', text: text, url: url }).catch(function () {});
      return;
    }
    var label = b.querySelector('b');
    function done(msg) {
      label.textContent = msg;
      setTimeout(function () { label.textContent = 'Copy link'; }, 2500);
    }
    if (!navigator.clipboard) { done(url); return; }
    navigator.clipboard.writeText(url).then(function () { done('Link copied'); }, function () { done(url); });
  });
})();
