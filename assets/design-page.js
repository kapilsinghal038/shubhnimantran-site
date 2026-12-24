// The Play and section buttons on a design's page (copied to site/assets/ by scripts/build-portfolio.ts).
(function () {
  'use strict';
  var video = document.querySelector('.tour video');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.chapters button'));

  // One large Play button to start; after that the video's own bar takes over.
  var start = document.querySelector('.tour-play');
  start.hidden = false;
  start.addEventListener('click', function () {
    video.play().catch(function () {});
    video.focus();
  });
  video.addEventListener('play', function () {
    start.hidden = true;
  });

  // Names typed on the landing go into the WhatsApp message here too.
  var names = '';
  try {
    names = sessionStorage.getItem('names') || '';
  } catch {
    // Storage is blocked: the message goes without the names.
  }
  var order = document.querySelector('a[href^="https://wa.me/"]');
  if (order && names) order.href += encodeURIComponent('\n\nThe invitation is for ' + names + '.');

  function mark() {
    var now = null;
    buttons.forEach(function (b) {
      if (Number(b.dataset.at) <= video.currentTime + 0.05) now = b;
    });
    buttons.forEach(function (b) {
      if (b === now) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      video.currentTime = Number(b.dataset.at);
      video.play().catch(function () {});
      if (video.getBoundingClientRect().top < 0) video.scrollIntoView({ block: 'center' });
    });
  });
  video.addEventListener('timeupdate', mark);
  video.addEventListener('seeking', mark);
})();
