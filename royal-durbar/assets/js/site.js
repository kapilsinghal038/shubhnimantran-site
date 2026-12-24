/* shared:invite-runtime.js */
/*
 * Shared website runtime. Progressive enhancement only: every section is readable with
 * JavaScript disabled. No network requests, no analytics, no third-party code.
 *
 * Hooks (data attributes rendered by shared components):
 *   [data-reveal]              fade/rise into view (respects prefers-reduced-motion)
 *   [data-countdown]           data-target="<ISO instant>"
 *   [data-music]               <audio> + [data-music-toggle] button
 *   [data-gallery]             links opening [data-lightbox] <dialog>
 *   [data-share]               Web Share API with link fallback
 *   [data-nav-toggle]          mobile navigation
 *   [data-loader]              optional loading screen
 */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  if (reduceMotion) root.classList.add('reduced-motion');

  function $all(sel, ctx) {
    return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel));
  }

  // Animated pictures ([data-clip], muted looping <video>) -----------------
  // Reduced motion: never autoplay; the poster / first frame stays. Otherwise make sure playback
  // actually starts (some browsers ignore the autoplay attribute until the element is ready).
  $all('video[data-clip]').forEach(function (v) {
    v.muted = true;
    if (reduceMotion) {
      v.removeAttribute('autoplay');
      v.pause();
      return;
    }
    var p = v.play && v.play();
    if (p && p.catch) p.catch(function () {});
  });

  // Loader -----------------------------------------------------------------
  function hideLoader() {
    $all('[data-loader]').forEach(function (el) {
      el.classList.add('is-hidden');
      setTimeout(function () {
        el.hidden = true;
      }, 700);
    });
  }
  if (doc.readyState === 'complete') hideLoader();
  else window.addEventListener('load', hideLoader);
  setTimeout(hideLoader, 4000);

  // Reveal on scroll ------------------------------------------------------
  var revealEls = $all('[data-reveal]');
  if (reduceMotion || root.getAttribute('data-motion') === 'none' || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  }

  // Countdown -------------------------------------------------------------
  $all('[data-countdown]').forEach(function (el) {
    var target = Date.parse(el.getAttribute('data-target') || '');
    if (isNaN(target)) return;
    var parts = {
      days: el.querySelector('[data-unit="days"]'),
      hours: el.querySelector('[data-unit="hours"]'),
      minutes: el.querySelector('[data-unit="minutes"]'),
      seconds: el.querySelector('[data-unit="seconds"]'),
    };
    var done = el.querySelector('[data-countdown-done]');
    function pad(n) {
      return n < 10 ? '0' + n : String(n);
    }
    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        el.classList.add('is-complete');
        if (done) done.hidden = false;
        clearInterval(timer);
        diff = 0;
      }
      var s = Math.floor(diff / 1000);
      if (parts.days) parts.days.textContent = String(Math.floor(s / 86400));
      if (parts.hours) parts.hours.textContent = pad(Math.floor((s % 86400) / 3600));
      if (parts.minutes) parts.minutes.textContent = pad(Math.floor((s % 3600) / 60));
      if (parts.seconds) parts.seconds.textContent = pad(s % 60);
    }
    el.hidden = false;
    var timer = setInterval(tick, 1000);
    tick();
  });

  // Music -----------------------------------------------------------------
  // Browsers block autoplay with sound; "after-interaction" starts on the first user gesture,
  // and the toggle is always available. State is reflected via aria-pressed.
  $all('[data-music]').forEach(function (wrap) {
    var audio = wrap.querySelector('audio');
    var btn = wrap.querySelector('[data-music-toggle]');
    if (!audio || !btn) return;
    var vol = parseFloat(wrap.getAttribute('data-volume') || '0.7');
    audio.volume = isNaN(vol) ? 0.7 : Math.min(1, Math.max(0, vol));
    wrap.hidden = false;
    function sync() {
      var playing = !audio.paused;
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      wrap.classList.toggle('is-playing', playing);
      var label = btn.querySelector('[data-music-label]');
      if (label) label.textContent = playing ? btn.getAttribute('data-label-pause') : btn.getAttribute('data-label-play');
    }
    var userChose = false;
    btn.addEventListener('click', function () {
      userChose = true;
      if (audio.paused) audio.play().catch(function () {});
      else audio.pause();
    });
    audio.addEventListener('play', sync);
    audio.addEventListener('pause', sync);
    if (wrap.getAttribute('data-autoplay') === 'after-interaction') {
      var start = function () {
        if (!userChose && audio.paused) audio.play().catch(function () {});
        ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
          window.removeEventListener(ev, start, true);
        });
      };
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
        window.addEventListener(ev, start, { capture: true, passive: true });
      });
    }
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden && !audio.paused) audio.pause();
    });
    sync();
  });

  // Gallery lightbox ------------------------------------------------------
  $all('[data-gallery]').forEach(function (gallery) {
    var dialog = doc.querySelector('[data-lightbox]');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var img = dialog.querySelector('img');
    var caption = dialog.querySelector('figcaption');
    var links = $all('a[data-gallery-item]', gallery);
    var index = 0;
    function show(i) {
      index = (i + links.length) % links.length;
      var a = links[index];
      var thumb = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      if (caption) caption.textContent = a.getAttribute('data-caption') || '';
    }
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        show(i);
        dialog.showModal();
      });
    });
    function on(sel, fn) {
      var el = dialog.querySelector(sel);
      if (el) el.addEventListener('click', fn);
    }
    on('[data-lightbox-close]', function () {
      dialog.close();
    });
    on('[data-lightbox-prev]', function () {
      show(index - 1);
    });
    on('[data-lightbox-next]', function () {
      show(index + 1);
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
  });

  // Share -----------------------------------------------------------------
  $all('[data-share]').forEach(function (btn) {
    if (!navigator.share) return;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      navigator.share({ title: doc.title, url: location.href }).catch(function () {});
    });
  });

  // Navigation ------------------------------------------------------------
  $all('[data-nav-toggle]').forEach(function (btn) {
    var nav = doc.getElementById(btn.getAttribute('aria-controls') || '');
    if (!nav) return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      nav.classList.toggle('is-open', !open);
    });
    $all('a', nav).forEach(function (a) {
      a.addEventListener('click', function () {
        btn.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      });
    });
  });
})();

;
/* website/script.js */
/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars, no-empty -- original design code kept close to source (see README.md). */
/* Royal Durbar · script.js, ported from the owner-supplied design (see README.md). */
(function () {
/* ==========================================================================
   Royal Heritage — Wedding Invitation Interactive Logic & Configuration
   Edit WEDDING_DATA below to personalize names, dates, venues & RSVP.
   ========================================================================== */

const WEDDING_DATA = JSON.parse(document.getElementById('wedding-data').textContent);
WEDDING_DATA.whatsappNumber = ((WEDDING_DATA.whatsappHref || '').match(/wa\.me\/(\d+)/) || [])[1] || '';

function pad2(n) { return String(Math.max(0, Math.floor(n))).padStart(2, '0'); }
function toICSDate(iso) {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth()+1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;
}
function gcalUrl(ev) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${ev.title} — ${WEDDING_DATA.brideFirst} & ${WEDDING_DATA.groomFirst}'s Wedding`,
    dates: `${toICSDate(ev.startISO)}/${toICSDate(ev.endISO)}`,
    details: ev.description,
    location: `${ev.venue}, ${ev.address}`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
function mapsUrl(q) { return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`; }
function downloadICS(ev) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Royal Heritage//Wedding//EN', 'BEGIN:VEVENT',
    `UID:${ev.id}-${Date.now()}@royal-heritage`, `DTSTAMP:${toICSDate(new Date().toISOString())}`,
    `DTSTART:${toICSDate(ev.startISO)}`, `DTEND:${toICSDate(ev.endISO)}`,
    `SUMMARY:${ev.title} (${WEDDING_DATA.brideFirst} & ${WEDDING_DATA.groomFirst})`,
    `LOCATION:${ev.venue}, ${ev.address}`, `DESCRIPTION:${ev.description}`, 'END:VEVENT', 'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `${ev.id}.ics`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('wi-toast');
  if (!el) return;
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

/* Royal Ambient Santoor / Tanpura Synthesizer */
const WeddingAudio = (() => {
  let isPlaying = false, audioEl = null, ctx = null, masterGain = null, timer = null, idx = 0;
  const notes = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66, 261.63, 329.63, 440.0, 523.25];
  function sync() {
    document.getElementById('music-toggle')?.setAttribute('aria-pressed', String(isPlaying));
    document.getElementById('music-eq')?.setAttribute('data-playing', String(isPlaying));
    document.getElementById('dock-music-btn')?.setAttribute('aria-pressed', String(isPlaying));
    const lbl = document.getElementById('dock-music-label');
    if (lbl) lbl.textContent = isPlaying ? 'PAUSE' : 'MUSIC';
  }
  function pluck(hz) {
    if (!ctx || !masterGain || !isPlaying) return;
    const now = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(hz, now);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.09, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(g); g.connect(masterGain); osc.start(now); osc.stop(now + 2.3);
  }
  function play() {
    if (isPlaying) return;
    isPlaying = true;
    if (WEDDING_DATA.musicUrl) {
      if (!audioEl) { audioEl = new Audio(WEDDING_DATA.musicUrl); audioEl.loop = true; audioEl.volume = 0.45; }
      audioEl.play().catch(() => { isPlaying = false; sync(); });
    } else {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!ctx) {
          ctx = new AC(); masterGain = ctx.createGain(); masterGain.gain.value = 0.001; masterGain.connect(ctx.destination);
          [130.81, 196.0].forEach((d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = d; g.gain.value = 0.03; o.connect(g); g.connect(masterGain); o.start(); });
        }
        if (ctx.state === 'suspended') ctx.resume();
        masterGain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.7);
        clearInterval(timer); pluck(notes[idx++ % notes.length]);
        timer = setInterval(() => pluck(notes[idx++ % notes.length]), 1200);
      } catch (_) { isPlaying = false; }
    }
    sync();
  }
  function pause() {
    if (!isPlaying) return;
    isPlaying = false;
    if (audioEl) audioEl.pause();
    clearInterval(timer);
    if (ctx && masterGain) masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    sync();
  }
  return { play, pause, toggle() { isPlaying ? (pause(), showToast('Music paused')) : (play(), showToast('Playing royal melody')); }, chime() { if (isPlaying && !WEDDING_DATA.musicUrl) pluck(659.25); } };
})();

document.addEventListener('DOMContentLoaded', () => {
  const coupleFullLine = `${WEDDING_DATA.brideName} & ${WEDDING_DATA.groomName}`;
  document.title = `${coupleFullLine} — Royal Heritage Wedding Invitation`;

  const binds = { ...WEDDING_DATA, coupleFullLine, venueName: WEDDING_DATA.venue.name, venueAddress: WEDDING_DATA.venue.address };
  document.querySelectorAll('[data-bind]').forEach((el) => { const k = el.getAttribute('data-bind'); if (k in binds) el.textContent = binds[k]; });

  const phone = document.getElementById('hospitality-phone');
  if (phone) phone.href = `tel:${WEDDING_DATA.hospitalityTel}`;
  const vMap = mapsUrl(WEDDING_DATA.venue.mapQuery);
  ['venue-map-cta', 'venue-directions-cta', 'venue-route-cta'].forEach((id) => { const el = document.getElementById(id); if (el) el.href = vMap; });
  const waDirect = document.getElementById('rsvp-whatsapp-direct');
  if (waDirect) waDirect.href = `https://wa.me/${WEDDING_DATA.whatsappNumber}?text=${encodeURIComponent(`Hello! I would like to RSVP for ${coupleFullLine}'s wedding (${WEDDING_DATA.shortDateLocation}).`)}`;

  /* Palace Doors Opening */
  const gate = document.getElementById('palace-gate');
  function openDoors(startMusic = true) {
    if (!gate || gate.classList.contains('is-opening')) return;
    gate.classList.add('is-opening');
    document.documentElement.removeAttribute('data-invite');
    if (startMusic) WeddingAudio.play();
    setTimeout(() => { gate.hidden = true; }, 1150);
  }
  document.querySelectorAll('[data-open-doors]').forEach((btn) => btn.addEventListener('click', () => openDoors(true)));
  document.getElementById('replay-cover-btn')?.addEventListener('click', () => {
    if (!gate) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    gate.hidden = false;
    requestAnimationFrame(() => { gate.classList.remove('is-opening'); document.documentElement.setAttribute('data-invite', 'sealed'); });
  });
  if (new URLSearchParams(window.location.search).get('open') === '1') openDoors(false);

  /* Countdown */
  const target = new Date(WEDDING_DATA.weddingDateISO).getTime();
  function tick() {
    const diff = Math.max(0, target - Date.now());
    document.getElementById('cd-days').textContent = String(Math.floor(diff / 86400000));
    document.getElementById('cd-hours').textContent = pad2((diff / 3600000) % 24);
    document.getElementById('cd-minutes').textContent = pad2((diff / 60000) % 60);
    document.getElementById('cd-seconds').textContent = pad2((diff / 1000) % 60);
  }
  tick(); setInterval(tick, 1000);

  /* Events Static DOM Wiring */
  WEDDING_DATA.events.forEach((ev) => {
    const gc = document.querySelector(`[data-gcal="${ev.id}"]`); if (gc) gc.href = gcalUrl(ev);
    const mp = document.querySelector(`[data-map="${ev.id}"]`); if (mp) mp.href = mapsUrl(`${ev.venue}, ${ev.address}`);
  });
  document.querySelectorAll('[data-save-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ev = WEDDING_DATA.events.find((e) => e.id === btn.getAttribute('data-save-ics'));
      if (!ev) return;
      downloadICS(ev); btn.textContent = '✓ SAVED'; showToast(`Saved ${ev.title}`);
    });
  });

  /* Gallery Lightbox Static DOM Wiring */
  const cards = Array.from(document.querySelectorAll('#gallery-grid [data-gallery-idx]'));
  const items = cards.map((c) => { const img = c.querySelector('img'); return { img, title: c.getAttribute('data-gallery-title') || '', alt: img?.alt || '' }; });
  let lbIdx = 0, slideTimer = null;
  const modal = document.getElementById('lightbox');
  function renderLb() {
    const it = items[lbIdx]; if (!it) return;
    const img = document.getElementById('lightbox-img');
    img.src = it.img.currentSrc || it.img.getAttribute('src'); img.alt = it.alt;
    document.getElementById('lightbox-caption').textContent = it.title;
    document.getElementById('lightbox-counter').textContent = `FRAME ${pad2(lbIdx + 1)} / ${pad2(items.length)}`;
  }
  function stopSlides() { clearInterval(slideTimer); slideTimer = null; const b = document.getElementById('lightbox-slides-btn'); if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '▶ SLIDES'; } }
  function closeLb() { stopSlides(); modal.hidden = true; document.documentElement.removeAttribute('data-lightbox'); }
  cards.forEach((c, i) => c.addEventListener('click', () => { lbIdx = i; renderLb(); modal.hidden = false; document.documentElement.setAttribute('data-lightbox', 'open'); }));
  document.getElementById('lightbox-close-btn')?.addEventListener('click', closeLb);
  document.getElementById('lightbox-prev')?.addEventListener('click', () => { lbIdx = (lbIdx - 1 + items.length) % items.length; renderLb(); });
  document.getElementById('lightbox-next')?.addEventListener('click', () => { lbIdx = (lbIdx + 1) % items.length; renderLb(); });
  document.getElementById('lightbox-slides-btn')?.addEventListener('click', () => {
    if (slideTimer) { stopSlides(); } else {
      const b = document.getElementById('lightbox-slides-btn'); b.setAttribute('aria-pressed', 'true'); b.textContent = '❚❚ PAUSE';
      slideTimer = setInterval(() => { lbIdx = (lbIdx + 1) % items.length; renderLb(); }, 3400);
    }
  });
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeLb(); });
  document.addEventListener('keydown', (e) => { if (!modal || modal.hidden) return; if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') { lbIdx = (lbIdx - 1 + items.length) % items.length; renderLb(); } if (e.key === 'ArrowRight') { lbIdx = (lbIdx + 1) % items.length; renderLb(); } });

  /* Blessings */
  const bBtns = document.querySelectorAll('.wi-blessing-btn');
  const bOut = document.getElementById('blessing-output');
  bBtns.forEach((btn) => btn.addEventListener('click', () => {
    const q = WEDDING_DATA.blessings[btn.getAttribute('data-blessing')]; if (!q || !bOut) return;
    bBtns.forEach((b) => b.setAttribute('aria-expanded', String(b === btn)));
    bOut.innerHTML = `<p class="wi-blessing-quote">${q}</p>`;
    WeddingAudio.chime();
  }));

  /* RSVP Form */
  const form = document.getElementById('rsvp-form');
  const conf = document.getElementById('rsvp-confirmed');
  const errEl = document.getElementById('rsvp-error');
  form?.querySelectorAll('input[name="presence"]').forEach((r) => r.addEventListener('change', () => {
    const dec = form.querySelector('input[name="presence"]:checked')?.value === 'Regretfully Declines';
    document.getElementById('rsvp-events-group').hidden = dec;
    document.getElementById('rsvp-details-row').hidden = dec;
  }));
  form?.addEventListener('submit', (e) => {
    e.preventDefault(); errEl.hidden = true;
    const guestName = form.guestName.value.trim();
    if (!guestName) { errEl.textContent = 'Please enter your full name or family name.'; errEl.hidden = false; form.guestName.focus(); return; }
    const presence = form.querySelector('input[name="presence"]:checked')?.value || 'Joyfully Accepts';
    const evs = Array.from(form.querySelectorAll('input[name="events"]:checked')).map((c) => c.value);
    const guests = form.guests.value || '2';
    const attending = presence === 'Joyfully Accepts';
    document.getElementById('rsvp-confirmed-summary').textContent = attending
      ? `Dear ${guestName}, we are honoured to welcome you (${guests} ${Number(guests) === 1 ? 'guest' : 'guests'}) to ${evs.join(', ') || 'our celebrations'}!`
      : `Dear ${guestName}, thank you for letting us know. We will miss you and hold your warm blessings close.`;
    const waText = `Wedding RSVP — ${coupleFullLine} (${WEDDING_DATA.shortDateLocation})\nName: ${guestName}\nStatus: ${presence}${attending ? `\nEvents: ${evs.join(', ')}\nGuests: ${guests}` : ''}${form.note.value.trim() ? `\nNote: ${form.note.value.trim()}` : ''}`;
    document.getElementById('rsvp-confirmed-wa').href = `https://wa.me/${WEDDING_DATA.whatsappNumber}?text=${encodeURIComponent(waText)}`;
    form.hidden = true; conf.hidden = false; showToast('RSVP confirmed ✦');
  });
  document.getElementById('rsvp-edit-btn')?.addEventListener('click', () => { conf.hidden = true; form.hidden = false; });

  /* Share & Audio */
  const shareText = `You are cordially invited to the royal wedding of ${coupleFullLine} (${WEDDING_DATA.shortDateLocation}) ${WEDDING_DATA.hashtagDisplay}`;
  const openWA = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${window.location.href}`)}`, '_blank', 'noopener,noreferrer');
  document.getElementById('share-whatsapp-btn')?.addEventListener('click', openWA);
  document.getElementById('dock-share-btn')?.addEventListener('click', async () => { if (navigator.share) { try { await navigator.share({ title: document.title, text: shareText, url: window.location.href }); return; } catch (_) { return; } } openWA(); });
  document.getElementById('copy-link-btn')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(window.location.href); } catch (_) {}
    const l = document.getElementById('copy-link-label'); if (l) { l.textContent = '✓ LINK COPIED'; setTimeout(() => { l.textContent = 'COPY INVITATION LINK'; }, 2400); }
    showToast('Invitation link copied!');
  });
  document.getElementById('music-toggle')?.addEventListener('click', WeddingAudio.toggle);
  document.getElementById('dock-music-btn')?.addEventListener('click', WeddingAudio.toggle);

  /* Scroll Progress, Journey Vehicle & Reveals */
  const bar = document.getElementById('scroll-progress');
  const jCard = document.getElementById('journey-card');
  const jVeh = document.getElementById('journey-vehicle');
  const navs = Array.from(document.querySelectorAll('.wi-float-nav__pill'));
  const secs = navs.map((n) => document.getElementById(n.getAttribute('data-nav-target'))).filter(Boolean);
  let raf = false;
  function onScroll() {
    raf = false;
    const y = window.scrollY || 0, max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (bar) bar.style.transform = `scaleX(${Math.min(1, y / max)})`;
    if (jCard && jVeh) {
      const r = jCard.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
      jVeh.style.left = `${(10 + p * 80).toFixed(1)}%`;
    }
    let act = ''; secs.forEach((s) => { if (s.getBoundingClientRect().top <= window.innerHeight * 0.45) act = s.id; });
    navs.forEach((n) => n.classList.toggle('is-active', n.getAttribute('data-nav-target') === act));
  }
  window.addEventListener('scroll', () => { if (!raf) { raf = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('js-reveal-ready');
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } }), { threshold: 0.01, rootMargin: '0px 0px 100px 0px' });
    document.querySelectorAll('.wi-reveal').forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight + 80) el.classList.add('is-visible'); else io.observe(el); });
  }
});

})();

