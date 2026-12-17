/* =====================================================================
   ACCENT trainee portfolio: MOTION – "PIXELS & CODE"
   (GSAP 3.15.1 + ScrollTrigger + ScrambleText, local copies in js/vendor/; the particle name is js/particles.js)
   =====================================================================
   Everything feels assembled from tiny squares and typed in a terminal. The page works without this file:
   - No GSAP: everything simply shows; the CSS reveal classes (main.js) are the fallback.
   - Start states are set from here (after GSAP has loaded), never in plain CSS.
   - prefers-reduced-motion: no particles, scramble, decode, photo fades, typing, terminal typing,
     odometer or bursts; everything shows in its final state at once (switching it on mid-way puts every
     half-finished effect back to plain content).
   - Keyboard focus inside content still waiting to be revealed finishes its entrance at once.
   - Content already on screen when the page loads, or reached through a link, shows in its final state at once.
   - Every canvas (particles, cursor trail, contact burst) is created when needed, caps
     DPR at 2 and does no work while idle or off screen.

   HOW TO USE THE REVEALS (no JavaScript needed)
     data-reveal="up"       fade in + rise 30px
     data-reveal="stagger"  the element's children fade up one after another
     data-reveal="decode"   headings: scrambled characters (same width) resolve left to right in 0.8s
     data-reveal="type"     section labels: typed letter by letter with a block cursor
     data-reveal="fade"     photos: a simple 0.4s fade-in
     Optional data-reveal-delay="0.2". Every reveal starts at "top 85%" and plays once.

   SECTIONS IN THIS FILE: SETUP · LEAVING THE PAGE · PIXEL TOOLS (decode, type-in, settle) · GLOBAL (pixel cursor,
   text scramble) · REVEALS · HERO (particle intro, cross-fade slideshow, dot grid) · SECTIONS (skill squares,
   odometer, skill cards, terminal, feedback, contact, footer; project parallax; contact burst) · API · START
   ===================================================================== */

(function () {
  var root = document.documentElement;
  var gsap = window.gsap;

  /* ---------- No GSAP: the page simply shows everything ---------- */
  if (!gsap) return;

  /* =====================================================================
     SETUP
     ===================================================================== */
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin.apply(gsap, [ScrollTrigger, window.ScrambleTextPlugin].filter(Boolean));
  root.classList.add('has-gsap');
  gsap.defaults({ ease: 'power3.out', duration: 0.8 });

  var DATA = window.ACCENT_DATA || {};
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  var MOTION_Q = '(prefers-reduced-motion: no-preference)';
  // Mouse effects (pixel cursor, dot-grid spotlight): a real mouse, 992px and wider, motion allowed
  var POINTER_Q = '(min-width: 992px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
  var PARALLAX_Q = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
  // Phones (under 768px): no particles, cursor or rail; scroll animations created lazily
  var PHONE = window.matchMedia('(max-width: 767.98px)').matches;
  var mm = gsap.matchMedia();
  var motionOK = function () { return !REDUCED.matches; };
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-IN'); };
  /* =====================================================================
     LEAVING THE PAGE
     safeRefresh() only refreshes a visible page that has triggers and is not being left.
     pagehide (page destroyed): kill every ScrollTrigger and the GSAP contexts. A page kept in the
     back/forward cache (pagehide with persisted) is only paused and resumes when shown again.
     ===================================================================== */
  var leaving = false;
  var safeRefresh = function () {
    if (leaving || document.visibilityState !== 'visible' || !ScrollTrigger || !ScrollTrigger.getAll().length) return;
    ScrollTrigger.refresh();
  };
  window.addEventListener('pageswap', function () { leaving = true; });
  window.addEventListener('pagehide', function (e) {
    leaving = true;
    if (e.persisted) return;                       // back/forward cache: pause only
    try { ScrollTrigger.getAll().forEach(function (st) { st.kill(); }); } catch (err) {}
    try { mm.kill(); } catch (err) {}
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) leaving = false; });

  // Fonts first (decode, type-in and the particles measure real letters), never wait more than 3s
  var fontsLoaded = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(3000)]);

  // The hero intro waits for the fonts (at most 3s) and for the particle headline's decision (js/particles.js)
  var introReady = fontsLoaded;
  var FIRST_VISIT = root.hasAttribute('data-first-visit');   // set by the <head> script (first page view of the session)

  /* =====================================================================
     PIXEL TOOLS (shared by the effects below)
     ===================================================================== */
  var GLYPHS = '01<>/{}_';
  var glyph = function () { return GLYPHS.charAt((Math.random() * GLYPHS.length) | 0); };
  var escHTML = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  // Effects that change the DOM until they finish register how to put it back (reduced motion switched on mid-way)
  var pending = [];
  var hold = function (restore) { pending.push(restore); return function () { var i = pending.indexOf(restore); if (i >= 0) pending.splice(i, 1); restore(); }; };
  var restoreAll = function () { pending.splice(0).forEach(function (fn) { try { fn(); } catch (e) {} }); };

  // Any CSS colour expression (e.g. 'var(--accent)') -> the browser's computed colour string
  var probeEl = null;
  var cssColor = function (expr) {
    if (!probeEl) {
      probeEl = document.createElement('i');
      probeEl.setAttribute('aria-hidden', 'true');
      probeEl.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
      document.body.appendChild(probeEl);
    }
    probeEl.style.color = expr;
    return getComputedStyle(probeEl).color;
  };
  // ... as [r, g, b] (canvas colour fades)
  var rgbCanvas = null;
  var rgbOf = function (expr) {
    if (!rgbCanvas) { rgbCanvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); }
    if (!rgbCanvas) return [0, 102, 255];
    rgbCanvas.clearRect(0, 0, 1, 1);
    rgbCanvas.fillStyle = '#0066ff';
    rgbCanvas.fillStyle = cssColor(expr);
    rgbCanvas.fillRect(0, 0, 1, 1);
    var d = rgbCanvas.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  };

  /* Settling: content that has already been reached (on screen at load, scrolled past, or the target of a link jump) shows
     in its final state at once. settleAt(y) finishes every one-off reveal whose start is at or above scroll position y.
     Effects that are not ScrollTrigger tweens (the terminal) register here as { el, finish }. */
  var settlers = [];
  var settleAt = function (y) {
    if (ScrollTrigger) ScrollTrigger.getAll().slice().forEach(function (st) {
      if (st.vars.scrub || !st.animation || st.animation.progress() >= 1 || st.start > y + 1) return;
      var anim = st.animation;
      st.kill(false, true);                          // keep the animation, jump it to its end state
      anim.progress(1);
    });
    var bottom = y + window.innerHeight;
    settlers.slice().forEach(function (s) { if (s.el.getBoundingClientRect().top + window.scrollY < bottom) s.finish(); });
  };
  // Settle in the next frame (after phone setup chunks): reading positions there costs no extra layout
  var settleQueued = false;
  var queueSettle = function () {
    if (settleQueued) return;
    settleQueued = true;
    requestAnimationFrame(function () { settleQueued = false; settleAt(window.scrollY); });
  };
  // A fast scroll can jump right over a section: anything already entirely above the screen jumps to its end state
  // (checked once a frame while scrolling; normal scrolling never reaches this, the reveals end long before)
  var passedQueued = false;
  window.addEventListener('scroll', function () {
    if (passedQueued) return;
    passedQueued = true;
    requestAnimationFrame(function () {
      passedQueued = false;
      var y = window.scrollY;
      if (ScrollTrigger) ScrollTrigger.getAll().slice().forEach(function (st) {
        if (st.vars.scrub || !st.animation || st.animation.progress() >= 1 || !(st.end < y)) return;
        var anim = st.animation;
        st.kill(false, true);
        anim.progress(1);
      });
      settlers.slice().forEach(function (s) { if (s.el.getBoundingClientRect().bottom < 0) s.finish(); });
    });
  }, { passive: true });

  /* Decode: the text starts as scrambled characters, each in a box as wide as its real letter (no layout shift; the
     element's height is held too), and resolves left to right. Screen readers get the real text throughout.
     Returns the tween; the original markup is put back when it ends. */
  var decode = function (el, o) {
    o = o || {};
    var html = el.innerHTML, text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return null;
    var h = el.getBoundingClientRect().height;
    el.innerHTML = '<span class="sr-only">' + escHTML(text) + '</span><span aria-hidden="true">' +
      text.split(' ').map(function (w) {
        return '<span class="dw">' + Array.prototype.map.call(w, function (c) { return '<span class="dc">' + escHTML(c) + '</span>'; }).join('') + '</span>';
      }).join(' ') + '</span>';
    var cells = $$('.dc', el), finals = cells.map(function (c) { return c.textContent; }), n = cells.length;
    var widths = cells.map(function (c) { return c.getBoundingClientRect().width; });
    cells.forEach(function (c, i) { c.style.width = widths[i] + 'px'; c.textContent = glyph(); });
    el.style.height = h + 'px';
    var st = { p: 0 }, last = 0;
    var done = hold(function () { el.innerHTML = html; el.style.height = ''; });
    return gsap.to(st, {
      p: 1, duration: o.duration || 0.8, delay: o.delay || 0, ease: 'none', scrollTrigger: o.scrollTrigger,
      onUpdate: function () {
        var now = performance.now(), shuffle = now - last > 60;
        if (shuffle) last = now;
        for (var i = 0; i < n; i++) {
          if (st.p >= 0.15 + 0.85 * i / n) { if (!cells[i]._ok) { cells[i].textContent = finals[i]; cells[i]._ok = 1; } }
          else if (shuffle) cells[i].textContent = glyph();
        }
      },
      onComplete: done
    });
  };

  // Type-in (section labels): letter by letter in JetBrains Mono with a block cursor that goes away afterwards
  var typeIn = function (el, o) {
    o = o || {};
    var html = el.innerHTML, text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return null;
    el.innerHTML = '<span class="sr-only">' + escHTML(text) + '</span><span aria-hidden="true">' +
      Array.prototype.map.call(text, function (c) { return '<span class="tc">' + escHTML(c) + '</span>'; }).join('') + '</span>';
    var chars = $$('.tc', el), n = chars.length, cursor = document.createElement('span'), shown = 0;
    cursor.className = 'type-cursor';
    cursor.textContent = '█';
    chars[0].parentNode.insertBefore(cursor, chars[0]);
    var st = { k: 0 };
    var done = hold(function () { el.innerHTML = html; });
    return gsap.to(st, {
      k: n, duration: n * 0.045, delay: o.delay || 0, ease: 'none', scrollTrigger: o.scrollTrigger,
      onUpdate: function () {
        var k = Math.floor(st.k);
        if (k === shown) return;
        for (var i = shown; i < k; i++) chars[i].classList.add('on');
        shown = k;
        chars[k - 1].after(cursor);                // the cursor is absolutely placed: moving it shifts nothing
      },
      onComplete: function () { setTimeout(done, 500); }
    });
  };

  /* =====================================================================
     GLOBAL: pixel cursor (desktop with a mouse) and text scramble on hover / keyboard focus
     ===================================================================== */

  /* ---------- Pixel cursor: a 6px accent square on the pointer with a trail of 8 fading squares (canvas).
     Over links and buttons it becomes an outlined bracket [ ]; over project images a "[ open ]" label appears.
     The normal cursor stays visible. Sleeps as soon as the mouse is still. ---------- */
  mm.add(POINTER_Q, function () {
    var cv = document.createElement('canvas'), ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    cv.className = 'pixel-cursor';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var dpr = 1, W = 0, H = 0;
    var size = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.width = Math.round(innerWidth * dpr);
      H = cv.height = Math.round(innerHeight * dpr);
    };
    size();
    var x = -100, y = -100, mode = '', on = false, running = false, trail = [];
    var color = rgbOf('var(--accent)');
    var fade = null;
    var rgba = function (a) { return 'rgba(' + Math.round(color[0]) + ',' + Math.round(color[1]) + ',' + Math.round(color[2]) + ',' + a + ')'; };
    var draw = function () {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (!on) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var i = 1; i < trail.length; i++) {               // the trail: older = fainter and smaller
        var t = trail[i], a = 0.5 * (1 - i / 9), s = 6 - i * 0.4;
        ctx.fillStyle = rgba(a.toFixed(3));
        ctx.fillRect(Math.round(t[0] - s / 2), Math.round(t[1] - s / 2), s, s);
      }
      ctx.fillStyle = rgba(1);
      ctx.strokeStyle = rgba(1);
      if (mode === 'link') {                                  // [ ] around the pointer, 2px thick
        var bx = 13, by = 11, tick = 5;
        ctx.fillRect(x - bx, y - by, 2, by * 2);
        ctx.fillRect(x - bx, y - by, tick, 2);
        ctx.fillRect(x - bx, y + by - 2, tick, 2);
        ctx.fillRect(x + bx - 2, y - by, 2, by * 2);
        ctx.fillRect(x + bx - tick, y - by, tick, 2);
        ctx.fillRect(x + bx - tick, y + by - 2, tick, 2);
      } else {
        ctx.fillRect(Math.round(x - 3), Math.round(y - 3), 6, 6);
      }
      if (mode === 'open') {                                  // "[ open ]" in a small dark box next to it
        ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
        var label = '[ open ]', lw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(13,17,23,.9)';
        ctx.fillRect(x + 12, y + 10, lw + 14, 24);
        ctx.fillStyle = '#fff';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + 19, y + 22);
      }
    };
    var frame = function (now) {
      trail.unshift([x, y]);
      if (trail.length > 9) trail.length = 9;
      if (fade) {
        var k = Math.min(1, (now - fade.t0) / 300);
        color = fade.from.map(function (v, j) { return v + (fade.to[j] - v) * k; });
        if (k >= 1) fade = null;
      }
      draw();
      var settled = trail.every(function (t) { return t[0] === x && t[1] === y; });
      if (settled && !fade) { running = false; return; }      // still: no work until it moves
      requestAnimationFrame(frame);
    };
    var wake = function () { if (!running) { running = true; requestAnimationFrame(frame); } };
    var modeAt = function (t) {
      return t && t.closest && t.closest('.work-frame') ? 'open'
        : t && t.closest && t.closest('a, button, summary, label, select, input, textarea, [role="button"]') ? 'link' : '';
    };
    var move = function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!on) trail = [];
      on = true;
      x = e.clientX; y = e.clientY;
      mode = modeAt(e.target);
      wake();
    };
    // Scrolling moves the page under a still mouse: check what is under it again (once a frame at most)
    var scrollQueued = false;
    var onScroll = function () {
      if (!on || scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(function () {
        scrollQueued = false;
        var m = modeAt(document.elementFromPoint(x, y));
        if (m !== mode) { mode = m; draw(); }
      });
    };
    var leave = function () { on = false; trail = []; draw(); };
    var resize = function () { size(); draw(); };
    // The accent colour changed (demo colour picker): fade to it in 0.3s
    var mo = new MutationObserver(function () {
      var to = rgbOf('var(--accent)');
      if (to.join() === color.map(Math.round).join()) return;
      fade = { from: color.slice(), to: to, t0: performance.now() };
      wake();
    });
    mo.observe(root, { attributes: true, attributeFilter: ['style', 'data-theme'] });
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    root.addEventListener('mouseleave', leave);
    window.addEventListener('resize', resize);
    return function () {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', onScroll);
      root.removeEventListener('mouseleave', leave);
      window.removeEventListener('resize', resize);
      mo.disconnect();
      cv.remove();
    };
  });

  /* ---------- Text scramble (GSAP ScrambleText): nav links, drawer links, buttons and the "View …" links scramble through
     "01<>/{}_" for 0.4s and resolve left to right on mouse hover or keyboard focus (once per hover). The element keeps its
     width while scrambling and keeps its real name for screen readers (aria-label for the 0.4s). ---------- */
  mm.add(MOTION_Q, function () {
    if (!window.ScrambleTextPlugin) return;
    var offs = $$('.drawer-nav a, .footer-nav a, .btn-primary, .service-link, .project-extra-link').map(function (el) {
      var holder = el.querySelector('.btn-label') || el.querySelector('.scr');
      if (!holder) {
        var tn = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })[0];
        if (!tn) return null;
        holder = document.createElement('span');
        holder.className = 'scr';
        el.insertBefore(holder, tn);
        holder.appendChild(tn);
      }
      var hovering = false, tween = null;
      var run = function () {
        if (hovering || (tween && tween.isActive())) return;
        hovering = true;
        var text = holder.textContent, named = el.hasAttribute('aria-label');
        if (!named) el.setAttribute('aria-label', text.trim());
        holder.style.width = holder.getBoundingClientRect().width + 'px';
        holder.classList.add('is-scrambling');
        tween = gsap.to(holder, {
          duration: 0.4, ease: 'none', scrambleText: { text: text, chars: GLYPHS, revealDelay: 0, speed: 1, tweenLength: false },
          onComplete: function () { holder.style.width = ''; holder.classList.remove('is-scrambling'); if (!named) el.removeAttribute('aria-label'); }
        });
      };
      var enter = function (e) { if (e.pointerType === 'mouse') run(); };
      var focus = function () { if (el.matches(':focus-visible')) run(); };
      var done = function () { hovering = false; };
      el.addEventListener('pointerenter', enter);
      el.addEventListener('pointerleave', done);
      el.addEventListener('focus', focus);
      el.addEventListener('blur', done);
      return function () {
        el.removeEventListener('pointerenter', enter);
        el.removeEventListener('pointerleave', done);
        el.removeEventListener('focus', focus);
        el.removeEventListener('blur', done);
        if (tween) tween.progress(1).kill();
      };
    });
    return function () { offs.forEach(function (fn) { if (fn) fn(); }); };
  });

  /* =====================================================================
     REVEALS: [data-reveal="up|stagger|decode|type|fade"]
     ===================================================================== */
  // Every reveal plays once and stays. (Not "once: true": a once-trigger that kills itself while ScrollTrigger is still
  // creating the others, as on a page opened at #contact, breaks ScrollTrigger's refresh loop.)
  var ST = function (el, extra) { return Object.assign({ trigger: el, start: 'top 85%', toggleActions: 'play none none none' }, extra || {}); };
  var delayOf = function (el) { return parseFloat(el.getAttribute('data-reveal-delay')) || 0; };

  var revealers = {
    up: function (el) {
      gsap.from(el, { y: 30, opacity: 0, duration: 0.9, delay: delayOf(el), scrollTrigger: ST(el), clearProps: 'transform,opacity' });
    },
    stagger: function (el) {
      gsap.from(el.children, { y: 24, opacity: 0, duration: 0.8, stagger: 0.08, delay: delayOf(el), scrollTrigger: ST(el), clearProps: 'transform,opacity' });
    },
    decode: function (el) { decode(el, { delay: delayOf(el), scrollTrigger: ST(el) }); },
    type: function (el) { typeIn(el, { delay: delayOf(el), scrollTrigger: ST(el) }); },
    fade: function (el) {
      gsap.from(el, { opacity: 0, duration: 0.4, ease: 'power1.out', scrollTrigger: ST(el, { start: 'top 90%' }), clearProps: 'opacity' });
    }
  };

  var reveal = function (scope, skip) {
    $$('[data-reveal]', scope).forEach(function (el) {
      if (skip && el.closest(skip)) return;
      if (el.hasAttribute('data-revealed') || el.closest('.hero')) return;
      el.setAttribute('data-revealed', '');
      var fn = revealers[el.getAttribute('data-reveal')];
      if (fn) fn(el);
    });
  };

  /* =====================================================================
     HERO
     ===================================================================== */
  var hero = $('.hero');
  var heroIntroDone;
  var heroIntroFinished = new Promise(function (resolve) { heroIntroDone = resolve; });
  var TYPING = window.ACCENT_TYPING;
  var particles = null;          // the particle headline controller (js/particles.js); null = the real h1 shows
  var introProgress = null;      // called with the particle intro's progress (0..1)

  // Start states, set at once (no flash): dark overlay, name, typing line, paragraph, buttons
  var prepareIntro = function () {
    if (!hero) return;
    var shade = $('.hero-shade', hero);
    if (!shade) {
      shade = document.createElement('div');
      shade.className = 'hero-shade';
      shade.setAttribute('aria-hidden', 'true');
      $('.hero-slides', hero).after(shade);
    }
    gsap.set(shade, { opacity: 1 });
    gsap.set(['.hero-content .availability', '.hero-title', '.hero-typing', '.hero-text', '.hero-actions .btn-primary'], { opacity: 0 });
  };

  // The name assembles from particles (first visit: from all over the hero in 1.6s; later: 0.5s); the badge, typing line,
  // text and buttons follow when it is about 70% assembled. Without particles: the real h1 fades up first.
  var heroIntro = function () {
    if (!hero) return;
    var title = $('.hero-title', hero);
    var rest = gsap.timeline({ paused: true, onComplete: heroIntroDone });
    rest.fromTo('.hero-content .availability', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, clearProps: 'transform' }, 0)
      .to('.hero-typing', { opacity: 1, duration: 0.6, onStart: function () { if (TYPING) TYPING.start(); } }, 0.05)
      .fromTo('.hero-text', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, clearProps: 'transform' }, 0.2)
      .fromTo('.hero-actions .btn-primary', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1, clearProps: 'transform' }, 0.35);
    var started = false;
    var playRest = function () { if (started) return; started = true; introProgress = null; rest.play(); };
    gsap.to('.hero-shade', { opacity: 0, duration: 1.2, ease: 'power2.out' });    // the overlay fades from dark
    if (particles) {
      var secs = FIRST_VISIT ? 1.6 : 0.5;
      gsap.set(title, { opacity: 1 });
      introProgress = function (p) { if (p >= 0.7) playRest(); };
      particles.play(secs, FIRST_VISIT);
      gsap.delayedCall(secs + 2, playRest);                                        // safety net
    } else {
      gsap.fromTo(title, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, clearProps: 'transform' });
      gsap.delayedCall(0.55, playRest);
    }
  };

  /* ---------- Hero photos: cross-fade slideshow (photos: js/data.js hero.slides; loading: js/main.js) ----------
     Every "interval" seconds (6s) the next photo fades in over the last ("fade", 0.8s). Controls bottom-right: one small
     square per photo ("Show photo N") and PAUSE / PLAY (it also pauses the typing and the particles). Arrow keys on the
     controls, swipe on touch. Nothing runs while the tab is hidden or the hero is off screen.
     Reduced motion: no autoplay, and a quicker 0.4s fade when the visitor changes photo. */
  (function () {
    var holder = hero && $('.hero-slides', hero);
    var slides = holder ? $$('.hero-slide', holder) : [];
    var cfg = DATA.hero || {};
    var LIFE = cfg.interval || 6, FADE = cfg.fade || 0.8;
    var HERO = window.ACCENT_HERO || { ready: function () { return Promise.resolve(true); } };
    if (!slides.length) return;
    var total = slides.length;

    // ---- Controls: a square per photo + PAUSE / PLAY ----
    var ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>';
    var ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3l8 5-8 5z"/></svg>';
    var controls = document.createElement('div');
    controls.className = 'hero-controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Hero photo slideshow');
    var dotsHtml = '';
    for (var d = 0; d < total; d++) dotsHtml += '<button type="button" class="hero-dot" aria-label="Show photo ' + (d + 1) + '"' + (d ? '' : ' aria-current="true"') + '></button>';
    controls.innerHTML = '<div class="hero-dots">' + dotsHtml + '</div>' +
      '<button type="button" class="hero-toggle"><span class="hero-toggle-box"></span><span class="hero-toggle-label" aria-hidden="true"></span></button>';
    hero.appendChild(controls);
    var dots = $$('.hero-dot', controls), toggle = $('.hero-toggle', controls);

    var current = 0, busy = false, inView = true, introDone = false;
    var userPaused = REDUCED.matches;            // reduced motion: no autoplay until the visitor presses play
    var life = null;

    var renderToggle = function () {
      $('.hero-toggle-box', toggle).innerHTML = userPaused ? ICON_PLAY : ICON_PAUSE;
      $('.hero-toggle-label', toggle).textContent = userPaused ? 'PLAY' : 'PAUSE';
      toggle.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    };
    var running = function () { return introDone && !userPaused && inView && !document.hidden; };
    // The photo timer: a plain timeout that keeps its remaining time while paused (no animation frames between photos)
    var left = 0, since = 0;
    var sync = function () {
      if (!life) return;
      if (running() && !life.id) { since = Date.now(); life.id = setTimeout(function () { life = null; go(current + 1); }, left); }
      else if (!running() && life.id) { clearTimeout(life.id); life.id = 0; left = Math.max(0, left - (Date.now() - since)); }
    };
    var startLife = function () {
      if (life && life.id) clearTimeout(life.id);
      life = { id: 0 };
      left = LIFE * 1000;
      sync();
    };
    var setDots = function (i) { dots.forEach(function (b, j) { if (i === j) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); };
    var go = function (index, tries) {
      if (busy) return;
      var next = ((index % total) + total) % total;
      if (next === current) return;
      busy = true;
      var dir = index < current && !(current === total - 1 && next === 0) ? -1 : 1;
      HERO.ready(next).then(function (ok) {
        if (!ok) {                                    // the photo and its fallback both failed: skip it
          busy = false;
          if ((tries || 0) < total) go(next + dir, (tries || 0) + 1);
          return;
        }
        var inEl = slides[next], outEl = slides[current];
        var done = function () {
          outEl.classList.remove('is-active');
          gsap.set(outEl, { clearProps: 'zIndex,opacity' });
          inEl.classList.add('is-active');
          gsap.set(inEl, { clearProps: 'zIndex,opacity' });
          busy = false;
        };
        current = next;
        setDots(next);
        startLife();
        gsap.set(inEl, { zIndex: 2 });                // the next photo fades in over the last
        gsap.fromTo(inEl, { opacity: 0 }, { opacity: 1, duration: motionOK() ? FADE : 0.4, ease: 'power1.inOut', onComplete: done });
      });
    };

    dots.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
    toggle.addEventListener('click', function () {
      userPaused = !userPaused;
      renderToggle();
      sync();
      if (TYPING && motionOK()) { if (userPaused) TYPING.pause(); else TYPING.resume(); }   // pauses the typing too
      if (particles) particles.freeze(userPaused);                                          // and the particles (they ease home)
    });
    controls.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        go(current + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
    var sx = null, sy = null;
    hero.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = sy = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; sync(); }).observe(hero);
    }

    renderToggle();
    var begin = function () { introDone = true; startLife(); };
    if (motionOK()) {
      gsap.set(controls, { opacity: 0 });
      controls.inert = true;                       // can't take focus while it is still invisible
      Promise.race([heroIntroFinished, wait(9000)]).then(function () {
        controls.inert = false;
        gsap.to(controls, { opacity: 1, duration: 0.6, clearProps: 'opacity' });
        begin();
      });
    } else {
      begin();
    }
  })();

  /* ---------- Hero dot grid: the dots near the pointer brighten (desktop with a mouse; CSS mask follows --mx / --my) ---------- */
  if (hero) {
    mm.add(POINTER_Q, function () {
      var grid = $('.hero-grid', hero), queued = false, mx = 0, my = 0;
      if (!grid) return;
      var paint = function () { queued = false; grid.style.setProperty('--mx', mx + 'px'); grid.style.setProperty('--my', my + 'px'); };
      var move = function (e) {
        var r = hero.getBoundingClientRect();
        mx = Math.round(e.clientX - r.left); my = Math.round(e.clientY - r.top);
        grid.classList.add('is-lit');
        if (!queued) { queued = true; requestAnimationFrame(paint); }   // at most once a frame, only while the pointer moves
      };
      var leave = function () { grid.classList.remove('is-lit'); };
      hero.addEventListener('pointermove', move, { passive: true });
      hero.addEventListener('pointerleave', leave);
      return function () { hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); leave(); };
    });
  }

  /* =====================================================================
     SECTIONS (scroll-driven; created after the fonts, lazily on phones)
     The setup is split into small chunks, one section at a time, in page order (sectionChunks()).
     Desktop runs them all at once; phones run one per task, giving the browser a turn in between.
     ===================================================================== */
  // The [data-reveal] elements inside one section
  var revealIn = function (scope, skip) { if (scope) reveal(scope, skip); };
  var sectionScroll = {};

  /* ---------- Hero: scrolling past it, the content fades to 0.4 (scrub) ---------- */
  sectionScroll.hero = function () {
    if (hero) {
      var st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero-content', { opacity: 0.4, ease: 'none', scrollTrigger: st });
    }
  };

  /* ---------- About: segmented skill bars (10 squares, one = 10%) light up one after another; the % counts up ---------- */
  sectionScroll.skills = function () {
    var skills = $('.skills');
    if (!skills) return;
    $$('.skill', skills).forEach(function (el, i) {
      var value = Math.max(0, Math.min(100, parseInt(el.getAttribute('data-value'), 10) || 0));
      var fills = $$('.seg i', el), pct = $('.skill-pct', el), o = { v: 0 };
      var lit = fills.filter(function (f) { return parseFloat(f.style.getPropertyValue('--f')) > 0; });
      var dur = Math.max(0.12, lit.length * 0.05);
      pct.textContent = '0%';
      gsap.set(fills, { scaleX: 0 });
      hold(function () { gsap.set(fills, { clearProps: 'transform' }); pct.textContent = value + '%'; });
      var tl = gsap.timeline({ delay: i * 0.08, scrollTrigger: ST(skills, { start: 'top 80%' }) });
      lit.forEach(function (f, j) { tl.to(f, { scaleX: parseFloat(f.style.getPropertyValue('--f')), duration: 0.08, ease: 'none' }, j * 0.05); });
      tl.to(o, { v: value, duration: dur, ease: 'none', onUpdate: function () { pct.textContent = Math.round(o.v) + '%'; },
        onComplete: function () { pct.textContent = value + '%'; gsap.set(fills, { clearProps: 'transform' }); } }, 0);
    });
  };

  /* ---------- About: stats roll like an odometer (each digit is a 0–9 strip sliding to its value), staggered ---------- */
  sectionScroll.stats = function () {
    var box = $('.stats');
    if (!box) return;
    var strips = [];
    $$('.stat-value[data-count]', box).forEach(function (num) {
      var text = num.textContent.trim(), html = num.innerHTML;
      num.innerHTML = '<span class="sr-only">' + escHTML(text) + '</span><span class="odo" aria-hidden="true">' +
        Array.prototype.map.call(text, function (ch) {
          return /\d/.test(ch) ? '<span class="odo-d"><span class="odo-s" data-d="' + ch + '">0 1 2 3 4 5 6 7 8 9</span></span>' : '<span class="odo-x">' + escHTML(ch) + '</span>';
        }).join('') + '</span>';
      num._restore = html;
      strips = strips.concat($$('.odo-s', num));
    });
    var done = hold(function () { $$('.stat-value[data-count]', box).forEach(function (num) { if (num._restore != null) { num.innerHTML = num._restore; num._restore = null; } }); });
    if (!strips.length) return done();
    var tl = gsap.timeline({ scrollTrigger: ST(box, { start: 'top 90%' }), onComplete: done });
    strips.forEach(function (el, i) { tl.to(el, { yPercent: -10 * (+el.getAttribute('data-d')), duration: 1.4, ease: 'power3.out' }, i * 0.08); });
  };

  /* ---------- My Skills: each card's icon scales from 0.85 and fades in (0.4s), then the card text decodes ---------- */
  sectionScroll.services = function (only) {
    $$('.services-grid .service-card').forEach(function (card, i) {
      if (only && only !== card) return;
      var icon = $('.service-icon', card), trig = ST(card, { start: 'top 88%' });
      if (icon) gsap.from(icon, { scale: 0.85, opacity: 0, duration: 0.4, delay: (i % 3) * 0.08, ease: 'power2.out', scrollTrigger: trig, clearProps: 'transform,opacity' });
      $$('.service-title, .service-text', card).forEach(function (el, j) { decode(el, { delay: 0.45 + (i % 3) * 0.08 + j * 0.1, duration: j ? 0.9 : 0.6, scrollTrigger: trig }); });
    });
  };

  /* ---------- Terminal: types the script (js/data.js terminal) once it is on screen: commands at ~45ms a character,
     output at once, 500ms between commands, then a blinking block cursor. Replay + pause / play in the title bar.
     Pauses while scrolled away or the tab is hidden. The full transcript stays in the page for screen readers (the
     typed copy is aria-hidden); when typing ends, the real transcript (with its project links) takes over. ---------- */
  sectionScroll.terminal = function () {
    var term = $('.terminal'), code = term && $('.terminal-code', term), actions = term && $('.terminal-actions', term);
    if (!code || !actions) return;
    var lines = $$('.t-line', code), steps = [];
    lines.forEach(function (ln) {
      var cmd = $('.t-cmd', ln);
      if (cmd) steps.push({ cmd: cmd.textContent, out: '' });
      else if (steps.length) steps[steps.length - 1].out = ln.innerHTML;
    });
    if (!steps.length) return;
    // The last line: a prompt with a blinking block cursor (in the real transcript too, so the height never changes)
    code.insertAdjacentHTML('beforeend', '\n<span class="t-line t-end" aria-hidden="true"><span class="t-prompt">$</span> <span class="t-cursor">█</span></span>');
    var live = document.createElement('code');
    live.className = 'terminal-live';
    live.setAttribute('aria-hidden', 'true');
    code.after(live);
    var links = $$('a', code);
    actions.innerHTML = '<button type="button" class="terminal-btn terminal-replay">Replay</button>' +
      '<button type="button" class="terminal-btn terminal-pause"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"></svg></button>';
    var replay = $('.terminal-replay', actions), pauseBtn = $('.terminal-pause', actions);
    var paused = false, inView = false, timer = null, state = null, started = false;
    var renderPause = function () {
      $('svg', pauseBtn).innerHTML = paused ? '<path d="M5 3l8 5-8 5z"/>' : '<path d="M4 3h3v10H4zM9 3h3v10H9z"/>';
      pauseBtn.setAttribute('aria-label', paused ? 'Play terminal' : 'Pause terminal');
      term.classList.toggle('is-paused', paused);           // the cursor stops blinking too
    };
    var typing = function (on) {                            // while typing: the real transcript is invisible and its links can't be tabbed to
      term.classList.toggle('is-typing', on);
      links.forEach(function (a) { if (on) a.setAttribute('tabindex', '-1'); else a.removeAttribute('tabindex'); });
    };
    var running = function () { return inView && !paused && !document.hidden; };
    var finish = function () { clearTimeout(timer); state = null; live.innerHTML = ''; typing(false); };
    var tick = function () {
      timer = null;
      if (!state || !running()) return;
      var s = steps[state.i];
      if (!s) { finish(); return; }
      if (state.c === 0 && !state.line) {
        state.line = document.createElement('span');
        state.line.className = 't-line';
        state.line.innerHTML = '<span class="t-prompt">$</span> <span class="t-cmd"></span><span class="t-cursor">█</span>';
        if (live.childNodes.length) live.appendChild(document.createTextNode('\n'));
        live.appendChild(state.line);
      }
      var cmdEl = $('.t-cmd', state.line);
      if (state.c < s.cmd.length) {                         // the next character of the command
        state.c++;
        cmdEl.textContent = s.cmd.slice(0, state.c);
        timer = setTimeout(tick, 45);
        return;
      }
      $('.t-cursor', state.line).remove();                  // the output appears at once
      var out = document.createElement('span');
      out.className = 't-line t-out';
      out.innerHTML = s.out;
      live.appendChild(document.createTextNode('\n'));
      live.appendChild(out);
      state = { i: state.i + 1, c: 0, line: null };
      timer = setTimeout(tick, steps[state.i] ? 500 : 300);
    };
    var resume = function () { if (state && !timer && running()) timer = setTimeout(tick, 120); };
    var start = function () {
      clearTimeout(timer);
      timer = null;
      started = true;
      live.innerHTML = '';
      typing(true);
      state = { i: 0, c: 0, line: null };
      resume();
    };
    replay.addEventListener('click', start);
    pauseBtn.addEventListener('click', function () { paused = !paused; renderPause(); if (paused) { clearTimeout(timer); timer = null; } else resume(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(timer); timer = null; } else resume(); });
    term.addEventListener('focusin', function (e) { if (state && !actions.contains(e.target)) finish(); });   // keyboard users get the full transcript at once
    var io = new IntersectionObserver(function (en) {
      inView = en[0].isIntersecting;
      if (inView && !started) start();
      else if (inView) resume();
      else if (state && en[0].boundingClientRect.top < 0) finish();   // scrolled past it mid-typing: the full transcript (never left half-typed)
      else { clearTimeout(timer); timer = null; }                     // scrolled back above it: pause
    }, { threshold: 0.35 });
    io.observe(term);
    renderPause();
    typing(true);                                           // nothing shows before it starts typing
    var termSettler = { el: term, finish: function () {   // already reached (load / link jump): the full transcript, no typing
      var i = settlers.indexOf(termSettler);
      if (i >= 0) settlers.splice(i, 1);
      if (!started || state) { started = true; finish(); }
    } };
    settlers.push(termSettler);
    var startTyping = start;
    start = function () { var i = settlers.indexOf(termSettler); if (i >= 0) settlers.splice(i, 1); startTyping(); };
    hold(function () {                                      // reduced motion: the plain transcript, no buttons
      io.disconnect();
      finish();
      live.parentNode.removeChild(live);
      actions.innerHTML = '';
      var end = $('.t-end', code);
      if (end) { if (end.previousSibling) code.removeChild(end.previousSibling); code.removeChild(end); }
    });
  };

  /* ---------- Feedback: the cards fade up (20px, 0.5s, 0.08s apart); each author's name decodes ---------- */
  sectionScroll.testimonials = function () {
    var cards = $$('.testimonials-grid .testimonial');
    if (cards.length) gsap.from(cards, { y: 20, opacity: 0, duration: 0.5, stagger: 0.08, scrollTrigger: ST('.testimonials-grid'), clearProps: 'transform,opacity' });
    cards.forEach(function (card, i) {
      var name = $('.author-name', card);
      if (name) decode(name, { delay: 0.5 + i * 0.05, duration: 0.6, scrollTrigger: ST(card) });
    });
  };

  /* ---------- Contact: the card rises, the fields stagger in ---------- */
  sectionScroll.contact = function () {
    var card = $('.contact-card');
    if (card) {
      gsap.from(card, { y: 40, opacity: 0, duration: 0.9, scrollTrigger: ST(card, { start: 'top 90%' }), clearProps: 'transform,opacity' });
      gsap.from($$('.contact-form > *', card), { y: 20, opacity: 0, duration: 0.7, stagger: 0.06, delay: 0.2, scrollTrigger: ST(card, { start: 'top 90%' }), clearProps: 'transform,opacity' });
    }
  };

  /* ---------- Footer: the columns stagger up, the social icons pop in ---------- */
  sectionScroll.footer = function () {
    var footerGrid = $('.footer-grid');
    if (footerGrid) {
      gsap.from($$('.footer-col', footerGrid), { y: 30, opacity: 0, duration: 0.8, stagger: 0.1, scrollTrigger: ST(footerGrid, { start: 'top 92%' }), clearProps: 'transform,opacity' });
      gsap.from($$('.footer-social a'), { scale: 0.6, opacity: 0, duration: 0.6, stagger: 0.07, scrollTrigger: ST('.footer-social', { start: 'top 98%' }), clearProps: 'transform,opacity' });
    }
  };

  // The setup in page order, one small chunk per section ("el": set it up before this reaches the screen)
  var sectionChunks = function () {
    var work = $('#work');
    var list = [
      { el: hero, run: sectionScroll.hero },
      { el: $('#about'), run: function () { revealIn($('#about .about-content')); } },
      { el: $('#about'), run: function () { revealIn($('#about')); } },
      { el: $('.skills'), run: sectionScroll.skills },
      { el: $('.stats'), run: sectionScroll.stats },
      { el: $('#team'), run: function () { revealIn($('#team')); } },
      { el: $('#services'), run: function () { revealIn($('#services')); } }
    ];
    // My Skills: one card per chunk (decoding measures every letter box, which costs a layout)
    $$('.services-grid .service-card').forEach(function (card) { list.push({ el: card, run: function () { sectionScroll.services(card); } }); });
    list.push(
      { el: $('#terminal'), run: sectionScroll.terminal },
      { el: work, run: function () { revealIn(work, '.work-project'); } }
    );
    $$('.work-project').forEach(function (project) { list.push({ el: project, run: function () { revealIn(project); } }); });
    list.push(
      { el: $('#testimonials'), run: function () { revealIn($('#testimonials')); sectionScroll.testimonials(); } },
      { el: $('#contact'), run: function () { revealIn($('#contact')); sectionScroll.contact(); } },
      { el: $('#footer'), run: function () { revealIn($('#footer')); sectionScroll.footer(); } },
      { el: null, run: function () { reveal(document); } }   // anything left (content added later)
    );
    return list;
  };
  // Everything at once (desktop, or a phone opened further down the page): same order as before
  var sectionsScroll = function () {
    reveal(document);
    ['hero', 'skills', 'stats', 'services', 'terminal', 'testimonials', 'contact', 'footer'].forEach(function (k) { sectionScroll[k](); });
  };

  /* ---------- My Projects: image parallax (ScrollTrigger scrub; tablets and desktops, motion allowed) ----------
     The image is 12% taller than its frame (html.parallax-on) and moves from -12% to 0 while the frame
     crosses the screen: the same look as the old scroll script. */
  mm.add(PARALLAX_Q, function () {
    root.classList.add('parallax-on');
    var tweens = $$('.work-frame img').map(function (img) {
      return gsap.fromTo(img, { yPercent: -10.7 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    safeRefresh();
    return function () {
      root.classList.remove('parallax-on');
      tweens.forEach(function (t) { t.kill(); });
      gsap.set($$('.work-frame img'), { clearProps: 'yPercent' });
    };
  });

  /* ---------- Contact: "sent": the button bursts into ~40 small accent squares that fly out and fade (0.6s, canvas).
     The label change ("Message sent ✓" for 3s) is js/main.js, so it also happens with reduced motion. ---------- */
  var sendForm = $('#contactForm');
  if (sendForm) {
    sendForm.addEventListener('accent:sent', function () {
      var btn = $('.btn-send', sendForm);
      if (!btn || !motionOK()) return;
      var r = btn.getBoundingClientRect(), pad = 120, dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cv = document.createElement('canvas'), ctx = cv.getContext && cv.getContext('2d');
      if (!ctx) return;
      var w = r.width + pad * 2, h = r.height + pad * 2;
      cv.className = 'burst';
      cv.setAttribute('aria-hidden', 'true');
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.cssText = 'left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + w + 'px;height:' + h + 'px';
      document.body.appendChild(cv);
      var color = cssColor('var(--accent)'), bits = [];
      for (var i = 0; i < 40; i++) {
        var ang = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 90;
        bits.push({ x: pad + Math.random() * r.width, y: pad + Math.random() * r.height, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, s: 3 + Math.random() * 4 });
      }
      var st = { t: 0 };
      gsap.to(st, { t: 1, duration: 0.6, ease: 'none',
        onUpdate: function () {
          var e = 1 - Math.pow(1 - st.t, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = color;
          ctx.globalAlpha = 1 - st.t;
          bits.forEach(function (b) { ctx.fillRect(Math.round(b.x + b.vx * e), Math.round(b.y + b.vy * e), b.s, b.s); });
        },
        onComplete: function () { cv.remove(); } });
    });
  }

  /* =====================================================================
     API for js/features.js (content added later, e.g. the GitHub block)
     ===================================================================== */
  // In-page links: everything up to the target shows finished before the jump (main.js scrollToHash calls settleAt too)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'), t = a && a.getAttribute('href').length > 1 && document.querySelector(a.getAttribute('href'));
    if (t) settleAt(t.getBoundingClientRect().top + window.scrollY);
  }, true);
  window.ACCENT_MOTION = {
    settleAt: settleAt,
    get enabled() { return motionOK(); },
    reveal: function (scope) { if (motionOK()) { reveal(scope); safeRefresh(); } },
    refresh: safeRefresh
  };

  /* =====================================================================
     START
     ===================================================================== */
  mm.add(MOTION_Q, function (context) {
    var reverted = false;
    prepareIntro();
    var particlesReady = window.ACCENT_PARTICLES && hero
      ? window.ACCENT_PARTICLES.hero({ hero: hero, title: $('.hero-title', hero), settings: DATA.particles, onProgress: function (p) { if (introProgress) introProgress(p); } })
      : Promise.resolve(null);
    // Intro after the fonts and the particle decision. context.add(fn) runs fn at once inside this matchMedia context,
    // so it is called from the .then() callback: what it creates still belongs to the context.
    Promise.all([introReady, particlesReady]).then(function (r) {
      if (reverted || leaving) { if (r[1]) r[1].destroy(); return; }
      particles = r[1];
      context.add(function () { heroIntro(); });
    });
    var setUpScroll = function () {
      context.add(function () {
        reveal(document);
        sectionsScroll();
        safeRefresh();
      });
      settleAt(window.scrollY);                     // anything already on screen (reload mid-page, a #link) shows finished
    };
    // Opened at a #link: the browser may jump to it after this setup; settle again on its scroll (first 2s only)
    if (location.hash.length > 1) {
      var hashT0 = Date.now();
      var onHashScroll = function () {
        if (Date.now() - hashT0 > 2000) { window.removeEventListener('scroll', onHashScroll); return; }
        settleAt(window.scrollY);
      };
      window.addEventListener('scroll', onHashScroll, { passive: true });
    }
    // Phones: one section per task, a turn for the browser in between (scheduler.yield(), else setTimeout 0).
    // Scrolling pauses the work (it carries on at the next idle moment), but a section within 1.5 screens
    // of the viewport is always set up at once, so nothing reaches the screen unprepared.
    var setUpInChunks = function () {
      var chunks = sectionChunks(), running = false, scrolled = false, finished = false;
      var yieldToBrowser = function () {
        return window.scheduler && typeof window.scheduler.yield === 'function' ? window.scheduler.yield() : new Promise(function (r) { setTimeout(r, 0); });
      };
      var idle = function (fn) { if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2000 }); else setTimeout(fn, 200); };
      var runChunk = function (c) {
        if (c.done || reverted || leaving) return;
        c.done = true;
        var t0 = performance.now();
        context.add(c.run);
        queueSettle();                              // a section that is already on screen shows finished (next frame: no forced layout here)
        try { performance.measure('accent-setup-chunk', { start: t0, end: performance.now(), detail: chunks.indexOf(c) }); } catch (e) {}
      };
      var finish = function () {
        if (finished) return;
        finished = true;
        window.removeEventListener('scroll', guard);
        idle(safeRefresh);
      };
      var nearby = function (screens) {   // every section above that line (or already scrolled past)
        var limit = window.innerHeight * screens;
        chunks.forEach(function (c) { if (!c.done && c.el && c.el.getBoundingClientRect().top < limit) runChunk(c); });
      };
      var lastY = window.scrollY;
      var guard = function () {
        if (window.scrollY === lastY) return;          // ScrollTrigger's own refreshes fire scroll events without moving the page
        lastY = window.scrollY;
        scrolled = true;
        nearby(1.5);                                  // while scrolling: 1.5 screens ahead
        if (chunks.every(function (c) { return c.done; })) finish();
      };
      window.addEventListener('scroll', guard, { passive: true });
      nearby(1);   // what is on screen now (the visitor may already have jumped down); the rest follows chunk by chunk
      var pump = function () {
        if (running || finished) return;
        running = true;
        scrolled = false;
        var i = 0;
        var step = function () {
          while (i < chunks.length && chunks[i].done) i++;
          if (i >= chunks.length) { running = false; finish(); return; }
          if (scrolled) { running = false; idle(pump); return; }   // the visitor is scrolling: carry on when idle
          runChunk(chunks[i]);
          yieldToBrowser().then(step);
        };
        step();
      };
      pump();
    };
    // Phones opened at the top: everything below the hero waits for the first interaction or an idle moment
    if (!PHONE || window.scrollY > 10 || location.hash.length > 1) {
      introReady.then(function () { if (!reverted && !leaving) setUpScroll(); });   // after the fonts: decode / type measure the real letters
    } else {
      var done = false, events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
      var go = function () {
        if (done) return;
        done = true;
        events.forEach(function (ev) { window.removeEventListener(ev, go, { capture: true }); });
        setUpInChunks();
      };
      // ...and not before the hero intro has started
      introReady.then(function () {
        events.forEach(function (ev) { window.addEventListener(ev, go, { capture: true, passive: true }); });
        if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1500);
      });
    }
    return function () {                          // reduced motion turned on: everything above is reverted
      reverted = true;
      if (particles) { particles.destroy(); particles = null; }
      restoreAll();                               // scrambled headings, odometers, the terminal: back to plain content
    };
  });
  // Reduced motion: nothing to set up; the typing shows its first word (main.js), counters show final values

  // Keyboard: if focus lands inside content still waiting to be revealed, finish its entrance at once
  document.addEventListener('focusin', function (e) {
    if (!ScrollTrigger) return;
    ScrollTrigger.getAll().forEach(function (st) {
      if (!st.vars.scrub && st.animation && st.trigger && st.trigger.contains && st.trigger.contains(e.target) && st.animation.progress() < 1) {
        var anim = st.animation;
        st.kill(false, true);                        // stop the once-only trigger but keep its animation (focus scrolling can't restart it)
        anim.progress(1);
      }
    });
  });

  // Fonts and images change sizes: refresh once they are in
  fontsLoaded.then(safeRefresh);
  window.addEventListener('load', safeRefresh);
})();
