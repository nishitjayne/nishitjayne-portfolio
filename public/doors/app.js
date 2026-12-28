(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* body.is-locked pins the body via position:fixed (to stop background
     scroll under a modal); that collapses the page height, so we have to
     save/restore scrollY by hand or the page snaps back to the top. */
  function lockScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    document.body.dataset.scrollY = y;
    document.body.style.top = -y + 'px';
    document.body.classList.add('is-locked');
  }
  function unlockScroll() {
    var y = parseInt(document.body.dataset.scrollY || '0', 10);
    document.body.classList.remove('is-locked');
    document.body.style.top = '';
    document.documentElement.scrollTop = y;
    document.body.scrollTop = y;
  }

  function el(name, attrs) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) { n.setAttribute(k, attrs[k]); }
    return n;
  }

  /* ─────────────────────────────────────────────
     Generated ornaments
     ───────────────────────────────────────────── */
  function buildMandala(g) {
    if (!g) return;
    var cx = 200, cy = 200;
    // concentric rings
    [58, 92, 126, 160, 188].forEach(function (r, i) {
      g.appendChild(el('circle', {
        cx: cx, cy: cy, r: r, fill: 'none',
        stroke: 'currentColor', 'stroke-width': i % 2 ? 1 : 1.8, opacity: 0.85
      }));
    });
    // petal rings
    [{ n: 12, r0: 58, r1: 92, w: 16 }, { n: 20, r0: 92, r1: 126, w: 10 },
     { n: 28, r0: 126, r1: 160, w: 7 }, { n: 36, r0: 160, r1: 188, w: 5 }]
      .forEach(function (ring) {
        for (var i = 0; i < ring.n; i++) {
          var a = (i / ring.n) * Math.PI * 2;
          var p = el('path', {
            d: 'M' + cx + ' ' + (cy - ring.r0) +
               ' C' + (cx - ring.w) + ' ' + (cy - ring.r0 - (ring.r1 - ring.r0) * 0.45) +
               ' ' + (cx - ring.w) + ' ' + (cy - ring.r1 + (ring.r1 - ring.r0) * 0.2) +
               ' ' + cx + ' ' + (cy - ring.r1) +
               ' C' + (cx + ring.w) + ' ' + (cy - ring.r1 + (ring.r1 - ring.r0) * 0.2) +
               ' ' + (cx + ring.w) + ' ' + (cy - ring.r0 - (ring.r1 - ring.r0) * 0.45) +
               ' ' + cx + ' ' + (cy - ring.r0) + ' Z',
            fill: 'none', stroke: 'currentColor', 'stroke-width': 1.1, opacity: 0.7,
            transform: 'rotate(' + (a * 180 / Math.PI) + ' ' + cx + ' ' + cy + ')'
          });
          g.appendChild(p);
        }
      });
    // inner lotus
    for (var j = 0; j < 8; j++) {
      g.appendChild(el('path', {
        d: 'M200 200 C182 176 182 148 200 128 C218 148 218 176 200 200 Z',
        fill: 'currentColor', opacity: 0.16,
        transform: 'rotate(' + (j * 45) + ' 200 200)'
      }));
    }
    g.appendChild(el('circle', { cx: cx, cy: cy, r: 20, fill: 'currentColor', opacity: 0.3 }));
  }

  function buildRays(g) {
    if (!g) return;
    for (var i = 0; i < 32; i++) {
      var long = i % 2 === 0;
      g.appendChild(el('path', {
        d: long ? 'M200 34 L206 96 L194 96 Z' : 'M200 62 L204 100 L196 100 Z',
        fill: 'currentColor', opacity: long ? 0.55 : 0.3,
        transform: 'rotate(' + (i * 11.25) + ' 200 200)'
      }));
    }
  }

  /* The toran is drawn at true pixel scale (viewBox === element size) so the
     marigolds stay round instead of being stretched by the viewBox. */
  function buildToran() {
    var svg = $('.toran');
    var g = $('#toranFlowers');
    var path = $('#toranPath');
    if (!svg || !g || !path) return;

    var W = Math.round(svg.clientWidth) || 1200;
    var H = Math.round(svg.clientHeight) || 120;
    if (W < 10) return;

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'none');

    // a double swag hanging from the top corners
    var sag = H * 0.42;
    var d = 'M0 2 Q' + (W * 0.25) + ' ' + sag + ' ' + (W * 0.5) + ' ' + (sag * 0.62) +
            ' Q' + (W * 0.75) + ' ' + (sag * 0.12) + ' ' + W + ' ' + (sag * 0.8);
    path.setAttribute('d', d);
    g.textContent = '';

    var len = path.getTotalLength();
    var step = 26;                       // px between hangings
    var count = Math.max(8, Math.round(len / step));
    var r = Math.max(5, Math.min(9, H * 0.075));

    // every seventh hanging sways together: a hundred that move on their own keep the graphics card busy
    var sway = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
      return g.appendChild(el('g', { 'class': 'toran-flower', style: 'animation-delay:' + (-i * 0.42).toFixed(2) + 's' }));
    });

    for (var i = 0; i <= count; i++) {
      var pt = path.getPointAtLength((i / count) * len);
      var wrap = sway[i % 7].appendChild(el('g', {
        transform: 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')'
      }));
      if (i % 3 === 2) {
        // mango leaf
        wrap.appendChild(el('line', { x1: 0, y1: 0, x2: 0, y2: r, stroke: '#3F6B2B', 'stroke-width': 1.5 }));
        wrap.appendChild(el('path', {
          d: 'M0 ' + r + ' C' + (-r) + ' ' + (r * 2) + ' ' + (-r * 0.85) + ' ' + (r * 4) + ' 0 ' + (r * 5) +
             ' C' + (r * 0.85) + ' ' + (r * 4) + ' ' + r + ' ' + (r * 2) + ' 0 ' + r + ' Z',
          fill: 'url(#gradLeaf)'
        }));
      } else {
        // marigold on a short stem
        var drop = r * (i % 2 ? 2.6 : 1.7);
        wrap.appendChild(el('line', { x1: 0, y1: 0, x2: 0, y2: drop, stroke: '#3F6B2B', 'stroke-width': 1.6 }));
        wrap.appendChild(el('circle', { cx: 0, cy: drop + r, r: r, fill: 'url(#gradMarigold)' }));
        wrap.appendChild(el('circle', { cx: 0, cy: drop + r, r: r * 0.55, fill: '#FFD36A', opacity: 0.8 }));
        wrap.appendChild(el('circle', { cx: 0, cy: drop + r, r: r * 0.22, fill: '#C8551A' }));
      }
    }
  }

  function buildDust(layer) {
    if (!layer || reduced) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 46; i++) {
      var d = document.createElement('span');
      var size = 1.5 + Math.random() * 3.5;
      d.className = 'dust';
      d.style.cssText =
        'left:' + (Math.random() * 100).toFixed(2) + '%;' +
        'top:' + (55 + Math.random() * 50).toFixed(2) + '%;' +
        'width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;' +
        '--dx:' + ((Math.random() - 0.5) * 90).toFixed(0) + 'px;' +
        'animation-duration:' + (7 + Math.random() * 11).toFixed(1) + 's;' +
        'animation-delay:-' + (Math.random() * 14).toFixed(1) + 's';
      frag.appendChild(d);
    }
    layer.appendChild(frag);
  }

  buildMandala($('#mandalaL'));
  buildMandala($('#mandalaR'));
  buildRays($('#rays'));
  buildDust($('#dustLayer'));
  requestAnimationFrame(buildToran);

  var toranTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(toranTimer);
    toranTimer = setTimeout(buildToran, 180);
  });

  // a small bell
  function ding() {
    try {
      var c = new AudioContext(), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.13, c.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.6);
      o.connect(g).connect(c.destination);
      o.start(); o.stop(c.currentTime + 1.7);
      o.onended = function () { c.close(); };
    } catch (e) {}
  }

  /* ─────────────────────────────────────────────
     Curtain
     ───────────────────────────────────────────── */
  var curtain = $('#curtain');
  var opened = false;
  var gone;

  function openCurtain(pressed) {
    if (opened) return;
    opened = true;
    if (pressed) ding();
    curtain.classList.add('is-open');
    unlockScroll();
    document.body.classList.add('is-open');
    $$('.reveal-h').forEach(function (n) { n.style.setProperty('--step', n.dataset.step || 1); });
    showersPetals(26);
    gone = setTimeout(function () { curtain.classList.add('is-gone'); }, 2200);
  }

  function shutCurtain() {
    if (!opened) return;
    opened = false;
    clearTimeout(gone);
    lockScroll();
    curtain.classList.remove('is-gone');
    void curtain.offsetWidth; // it has to be there again before it can move
    curtain.classList.remove('is-open');
    document.body.classList.remove('is-open');
  }

  $('#sealBtn').addEventListener('click', openCurtain);

  // on the ride of the portfolio the doors open by scrolling, then the page scrolls along, and at the top they shut again
  if (parent !== window) {
    document.documentElement.style.scrollbarWidth = 'none';
    addEventListener('message', function (e) {
      if (e.source !== parent || typeof e.data?.ride !== 'number') return;
      if (e.data.ride > 0.06) openCurtain(); else shutCurtain();
      if (opened) scrollTo({ top: Math.max(0, e.data.ride - 0.3) / 0.7 * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' });
    });
    addEventListener('load', function () { parent.postMessage('ride', '*'); });
    // whoever stepped inside opens them that way too, and scrolls on once they are open. A shut page has nothing to scroll, and to the ride that looks like its end, which leads outside again
    ['wheel', 'touchmove', 'keydown'].forEach(function (kind) {
      addEventListener(kind, function (e) {
        if (curtain.classList.contains('is-gone') || e.deltaY < 0 || (e.key && !/^( |End|PageDown|ArrowDown)$/.test(e.key))) return;
        e.preventDefault();
        openCurtain();
      }, { passive: false });
    });
  }

  /* ─────────────────────────────────────────────
     Scroll reveals
     ───────────────────────────────────────────── */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

  $$('.reveal').forEach(function (n, i) {
    n.style.transitionDelay = (Math.min(i % 5, 4) * 0.09).toFixed(2) + 's';
    io.observe(n);
  });

  /* ─────────────────────────────────────────────
     Petals / pushpanjali
     ───────────────────────────────────────────── */
  var petalLayer = $('#petalLayer');
  var KINDS = ['', 'p-rose', 'p-white'];

  function showersPetals(count) {
    if (reduced || !petalLayer) return;
    for (var i = 0; i < count; i++) {
      (function (i) {
        setTimeout(function () {
          var p = document.createElement('span');
          var size = 9 + Math.random() * 12;
          var dur = 5 + Math.random() * 5;
          p.className = 'petal ' + KINDS[(Math.random() * KINDS.length) | 0];
          p.style.cssText =
            'left:' + (Math.random() * 100).toFixed(2) + '%;' +
            'width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;' +
            '--dx:' + ((Math.random() - 0.5) * 260).toFixed(0) + 'px;' +
            '--rot:' + ((Math.random() * 900 - 300) | 0) + 'deg;' +
            'animation-duration:' + dur.toFixed(1) + 's';
          petalLayer.appendChild(p);
          setTimeout(function () { p.remove(); }, dur * 1000 + 200);
        }, i * 90);
      })(i);
    }
  }

  var countEl = $('#pushpCount');
  var count = 0;
  try { count = parseInt(localStorage.getItem('gu26-pushpanjali') || '0', 10) || 0; } catch (e) {}
  countEl.textContent = count;

  $('#pushpBtn').addEventListener('click', function () {
    count += 1;
    countEl.textContent = count;
    try { localStorage.setItem('gu26-pushpanjali', String(count)); } catch (e) {}
    showersPetals(18);
    ding();
    if (count === 1) toast('🌸 पुष्पांजली अर्पण — Bappa bless you');
    else if (count % 11 === 0) toast('🙏 ' + count + ' pushpanjali offered · गणपती बाप्पा मोरया');
  });

  /* ─────────────────────────────────────────────
     Share
     ───────────────────────────────────────────── */
  $('#shareBtn').addEventListener('click', function () {
    var data = {
      title: 'Ganesh Utsav 2026',
      text: '🙏 गणपती बाप्पा मोरया 🙏\nYou are warmly invited for Bappa’s Darshan on 14th, 15th & 16th September.',
      url: location.href
    };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href)
        .then(function () { toast('Invitation link copied 🙏'); })
        .catch(function () { toast(location.href); });
    } else {
      toast(location.href);
    }
  });

  /* ─────────────────────────────────────────────
     Toast
     ───────────────────────────────────────────── */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ─────────────────────────────────────────────
     Gentle parallax on the shrine
     ───────────────────────────────────────────── */
  if (!reduced) {
    var shrine = $('.shrine');
    var heroCopy = $('.hero-copy');
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          shrine.style.transform = 'translateY(' + (y * 0.16).toFixed(1) + 'px)';
          heroCopy.style.transform = 'translateY(' + (y * -0.05).toFixed(1) + 'px)';
          heroCopy.style.opacity = Math.max(0, 1 - y / (window.innerHeight * 0.75)).toFixed(2);
        }
        ticking = false;
      });
    }, { passive: true });
  }
})();
