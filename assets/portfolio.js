// Portfolio page behaviour (copied to portfolio/assets/ by scripts/build-portfolio.ts).
// Without this script every card still works as a plain link to its website.
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 900px)');

  // Hero loop: respect reduced motion.
  var heroVideo = document.querySelector('.hero-visual video');
  if (heroVideo && reduceMotion.matches) {
    heroVideo.removeAttribute('autoplay');
    heroVideo.pause();
  }

  // Top bar: mark the tier in view.
  var links = Array.prototype.slice.call(document.querySelectorAll('.bar-nav a'));
  if ('IntersectionObserver' in window && links.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (a) {
            if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    document.querySelectorAll('.tier').forEach(function (s) {
      io.observe(s);
    });
  }

  // Card previews (public site): play each loop only while it is on screen.
  var loops = document.querySelectorAll('.card-media video');
  if (loops.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    var lo = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) e.target.play().catch(function () {});
          else e.target.pause();
        });
      },
      { threshold: 0.35 },
    );
    loops.forEach(function (v) {
      lo.observe(v);
    });
  }

  // Viewer: the invitation in a phone frame. Internal portfolio: the live website, its video and PDF.
  // Public site: the recorded preview loop and the film, with a WhatsApp enquiry for that design.
  var dialog = document.querySelector('.viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var frame = dialog.querySelector('iframe');
  var video = dialog.querySelector('.viewer video');
  var modeButtons = Array.prototype.slice.call(dialog.querySelectorAll('[data-mode]'));
  var q = function (sel) {
    return dialog.querySelector(sel);
  };
  var current = -1;

  var source = { site: 'site', loop: 'loop', video: 'video' };

  function setMode(mode) {
    var d = cards[current].dataset;
    if (frame) frame.hidden = mode !== 'site';
    video.hidden = mode === 'site';
    if (mode === 'site') {
      video.pause();
    } else {
      var src = d[source[mode]];
      var loop = mode === 'loop';
      video.muted = loop;
      video.loop = loop;
      video.controls = !loop;
      video.poster = (loop ? d.loopPoster : d.poster) || '';
      if (video.getAttribute('src') !== src) video.src = src;
      if (!(loop && reduceMotion.matches)) video.play().catch(function () {});
    }
    modeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });
  }

  function show(i) {
    current = (i + cards.length) % cards.length;
    var d = cards[current].dataset;
    q('.viewer-tier-n').textContent = d.tier;
    q('.viewer-tier-name').textContent = 'Tier ' + d.tier + ' · ' + d.tierName;
    q('.viewer-name').textContent = d.name;
    q('.viewer-formats').textContent = d.formats;
    q('.viewer-desc').textContent = d.desc;
    q('.viewer-pos').textContent = current + 1 + ' of ' + cards.length;
    var openSite = q('[data-open]');
    if (openSite) openSite.href = d.site;
    var pdf = q('[data-pdf]');
    if (pdf) {
      pdf.hidden = !d.pdf;
      if (d.pdf) pdf.href = d.pdf;
    }
    var wa = q('[data-wa]');
    if (wa) wa.href = d.wa;
    var available = modeButtons.filter(function (b) {
      var has = Boolean(d[source[b.dataset.mode]]);
      b.hidden = !has;
      return has;
    });
    q('.viewer-switch').hidden = available.length < 2;
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (frame) {
      frame.title = d.name + ' invitation website';
      frame.src = d.site || 'about:blank';
    }
    setMode(d.site ? 'site' : 'loop');
  }

  function open(i) {
    show(i);
    if (!dialog.open) dialog.showModal();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-preview]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var i = cards.findIndex(function (c) {
      return c.id === a.dataset.preview;
    });
    // On phones a live website opens as a normal page; recorded previews open in the viewer.
    if (i < 0 || (!wide.matches && cards[i].dataset.site)) return;
    e.preventDefault();
    open(i);
  });

  modeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      setMode(b.dataset.mode);
    });
  });
  dialog.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      show(current + Number(b.dataset.step));
    });
  });
  q('.viewer-close').addEventListener('click', function () {
    dialog.close();
  });
  // A click on the backdrop closes the viewer.
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', function (e) {
    if (e.target.closest('iframe')) return;
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
  });
  dialog.addEventListener('close', function () {
    // Stop the site's music and the video when the viewer closes.
    if (frame) frame.src = 'about:blank';
    video.pause();
    video.removeAttribute('src');
    video.load();
    var card = cards[current];
    if (card) card.querySelector('[data-preview]').focus({ preventScroll: true });
  });
})();
