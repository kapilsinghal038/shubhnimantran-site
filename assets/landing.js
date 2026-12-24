// Public landing behaviour: the letter, the visitor's names and the palace windows.
// The names never leave the page, except inside a WhatsApp message the visitor sends.
(function () {
  var q = function (s) {
    return document.querySelector(s);
  };
  var all = function (s) {
    return Array.prototype.slice.call(document.querySelectorAll(s));
  };
  var gsap = window.gsap;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var a = q('#name-a');
  var b = q('#name-b');
  var viewer = q('.viewer');
  document.documentElement.classList.add('js');

  // The letter: the seal cracks, the flap lifts and the card slides out over the pocket.
  var opened = false;
  q('.seal').addEventListener('click', function () {
    if (opened) return;
    opened = true;
    a.disabled = b.disabled = false;
    var touch = window.matchMedia('(pointer: coarse)').matches;
    var drop = Math.max(0, q('.under').getBoundingClientRect().top - q('.env').getBoundingClientRect().bottom - 12);
    var tl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: function () {
        // On touch screens focus would throw the keyboard over the card.
        if (!touch) a.focus({ preventScroll: true });
      },
    });
    tl.to('.seal', { scale: 0.93, duration: 0.12 })
      .to('.seal', { scale: 1, duration: 0.1 })
      .to('.half.a', { x: -9, rotation: -7, duration: 0.22, ease: 'power4.out' }, '<')
      .to('.half.b', { x: 9, rotation: 6, duration: 0.22, ease: 'power4.out' }, '<')
      .to('.half.a', { x: -70, y: 330, rotation: -64, autoAlpha: 0, duration: 0.85, ease: 'power2.in' }, '+=.18')
      .to('.half.b', { x: 84, y: 350, rotation: 52, autoAlpha: 0, duration: 0.9, ease: 'power2.in' }, '<.06')
      .set('.seal', { display: 'none' })
      .to('.env-flap', { rotationX: 180, duration: 1 }, '<-.35')
      .set('.env-flap', { zIndex: 1 }, '<.5')
      .to('.env', { y: drop, duration: 1 }, '<')
      .to('.env-card', { yPercent: -62, duration: 1.05 }, '<.3')
      .set('.env-card', { zIndex: 8 })
      .to('.env-card', { yPercent: -20, scale: 1.16, duration: 0.9 })
      .to(['.under-hint', '#letter-h', '.letter-lede', '.letter-sample'], { autoAlpha: 0, duration: 0.3 }, '<-.6')
      .add(function () {
        q('#letter-h').textContent = 'Who is it for?';
      })
      .to('#letter-h', { autoAlpha: 1, duration: 0.4 })
      .to('#to-palace', { autoAlpha: 1, duration: 0.4 }, '<');
    if (calm) tl.progress(1);
  });

  // Names: on the card, the palace, four doors, and in every WhatsApp message.
  var chats = all('a[href^="https://wa.me/"]').map(function (el) {
    return { el: el, attr: 'href', url: el.href };
  });
  all('.win[data-wa]').forEach(function (el) {
    if (el.dataset.wa) chats.push({ el: el, attr: 'data-wa', url: el.dataset.wa });
  });
  var brand = q('.cartouche span').textContent;
  var fit = function (el, length, room) {
    el.style.setProperty('--fit', Math.min(1, room / Math.max(1, length)).toFixed(3));
  };
  var named = false;
  // The screen over the viewer's phone that carries the names while the doors are closed.
  var screen = document.createElement('div');
  screen.className = 'screen';
  screen.innerHTML = '<div class="pic" hidden><img alt=""><span class="plate"></span></div>';
  q('.viewer .phone').append(screen);
  var sample = document.createElement('p');
  sample.className = 'viewer-sample';
  sample.textContent = 'The names and photos inside are samples. We put in yours, add more photos if you wish, and customise the design to your liking.';
  q('.viewer-desc').after(sample);

  function writePlate(plate, one, two) {
    if (plate.dataset.plate === 'royal-durbar') {
      plate.textContent = [one, two]
        .filter(Boolean)
        .map(function (n) {
          return Array.from(n)[0].toUpperCase();
        })
        .join(' & ');
      return;
    }
    plate.replaceChildren(one);
    if (two) plate.append(document.createElement('br'), '& ' + two);
    fit(plate, Math.max(one.length, two ? two.length + 2 : 0), 12);
  }

  function writeNames() {
    var one = a.value.trim();
    var two = b.value.trim();
    if (!one) {
      one = two;
      two = '';
    }
    named = Boolean(one);
    var both = two ? one + ' & ' + two : one;
    // Each line grows with its name; the type shrinks once both no longer fit the card.
    var widths = [a, b].map(function (el) {
      var em = Math.max(3.7, el.value.length * 0.64);
      el.style.width = em + 'em';
      return em;
    });
    fit(q('.names'), widths[0] + widths[1], 9);
    q('#card-line').textContent = one && !two ? 'invites you to celebrate' : 'invite you to celebrate';
    q('.cartouche span').textContent = both || brand;
    fit(q('.cartouche'), both.length, 18);
    q('#welcome-line').hidden = named;
    q('#welcome-named').hidden = !named;
    all('.win .plate').forEach(function (p) {
      p.hidden = !named;
      if (named) writePlate(p, one, two);
    });
    chats.forEach(function (c) {
      c.el.setAttribute(c.attr, named ? c.url + encodeURIComponent('\n\nThe invitation is for ' + both + '.') : c.url);
    });
  }
  a.addEventListener('input', writeNames);
  b.addEventListener('input', writeNames);

  function toPalace() {
    document.activeElement.blur();
    q('#palace').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }
  q('#to-palace').addEventListener('click', toPalace);
  a.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') b.focus();
  });
  b.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') toPalace();
  });

  // The palace wakes: shutters open from the centre of each floor as it comes into view.
  var io = new IntersectionObserver(
    function (entries) {
      var seen = entries.filter(function (e) {
        return e.isIntersecting;
      });
      seen.forEach(function (e, i) {
        io.unobserve(e.target);
        var row = e.target.parentNode.children;
        var middle = (row.length - 1) / 2;
        var place = Array.prototype.indexOf.call(row, e.target);
        setTimeout(
          function () {
            e.target.classList.add('open');
          },
          calm ? 0 : 250 + (row.length > 1 ? Math.abs(place - middle) * 170 : i * 170),
        );
      });
    },
    { threshold: 0.35 },
  );
  all('.win').forEach(function (w) {
    io.observe(w);
  });

  // With a mouse, the window under the pointer plays. One shared video moves between windows.
  if (window.matchMedia('(hover: hover)').matches && !calm) {
    var film = document.createElement('video');
    film.muted = film.loop = film.playsInline = true;
    film.setAttribute('aria-hidden', 'true');
    all('.win').forEach(function (w) {
      w.addEventListener('mouseenter', function () {
        if (named && w.querySelector('.plate')) return;
        // Starts past the fade-in, on the frame the window already shows.
        film.src = w.dataset.loop + '#t=0.7';
        film.style.opacity = 0;
        w.querySelector('.pic').append(film);
        film.play().catch(function () {});
      });
      w.addEventListener('mouseleave', function () {
        film.pause();
        film.remove();
      });
    });
    film.addEventListener('playing', function () {
      film.style.opacity = 1;
    });
  }

  // Viewer: the closed doors, with the visitor's names, cover the film until its doors begin to open (1.05 s in).
  var cover = screen.firstChild;
  var plate = cover.querySelector('.plate');
  var video = q('.viewer video');
  function follow() {
    if (!viewer.open) return;
    var match = /^([\w-]+)\/loop\.mp4$/.exec(video.getAttribute('src') || '');
    var door = named && match ? q('.win .plate[data-plate="' + match[1] + '"]') : null;
    cover.hidden = !door;
    if (door) {
      if (plate.dataset.plate !== match[1]) {
        plate.dataset.plate = match[1];
        cover.querySelector('img').src = match[1] + '/loop.jpg';
      }
      plate.innerHTML = door.innerHTML;
      plate.style.cssText = door.style.cssText;
      cover.style.opacity = video.currentTime < 1.05 ? 1 : 0;
    }
    requestAnimationFrame(follow);
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-preview]')) requestAnimationFrame(follow);
  });
  video.addEventListener('loadeddata', function () {
    if (cover.hidden || calm) return;
    // A moment to read the names before the doors open.
    var src = video.src;
    video.pause();
    setTimeout(function () {
      if (viewer.open && video.src === src) video.play().catch(function () {});
    }, 900);
  });
})();
