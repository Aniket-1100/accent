/* =====================================================================
   ACCENT trainee portfolio: PARTICLE HEADLINE (no library)
   =====================================================================
   The hero name drawn as thousands of tiny squares that scatter away from the pointer and ease back home.
   Settings live in js/data.js (ACCENT_DATA.particles). The real <h1> always stays in the page: while the
   particles are on, its text is only made transparent (same box, so nothing moves) and the canvas is
   aria-hidden. The real styled h1 shows instead on touch devices, with reduced motion, when canvas is not
   supported, when the font has not loaded within 3s, or if anything goes wrong while building.

   PARTS
   - PixelHeadline (engine): text -> offscreen canvas -> grid samples -> one square per sample, stored in
     typed arrays. Pointer push (home pushed out by R·(1 - d/R)²), exponential ease (no overshoot), seeded accent
     share, analytic intro (scattered -> home, staggered left to right, power3.out), sleeps when settled.
   - ACCENT_PARTICLES.hero(): mounts the engine over the hero <h1> (js/animations.js calls it).
   ===================================================================== */

/* ===== ENGINE (also copied into demo/particle-headline.html) ===== */
(function (global) {
  'use strict';
  var DPR_CAP = 2;

  // Small seeded random generator: the same layout always gives the same scatter and accent squares
  var seeded = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Any CSS colour (hex, rgb(), oklch(), color-mix() results...) -> [r, g, b]
  var probe = null;
  var toRGB = function (color) {
    if (!probe) {
      var c = document.createElement('canvas');
      c.width = c.height = 1;
      probe = c.getContext('2d', { willReadFrequently: true });
    }
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#ffffff';
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    var d = probe.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  var css = function (rgb) { return 'rgb(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ')'; };

  /* o: canvas, stage (the element the canvas covers), pointerTarget (where the pointer is followed),
        layout() -> { lines: [{ text, x, y (baseline), font, letterSpacing }] } in stage pixels,
        scale() -> factor for particle size and gap (narrow stages use smaller squares),
        settings { scatterRadius, returnSpeed, size, gap, accentShare }, baseColor, accentColor,
        maxParticles (8000), seed, onIntroProgress(p 0..1) */
  function PixelHeadline(o) {
    var self = this;
    this.canvas = o.canvas;
    this.ctx = o.canvas.getContext('2d');
    if (!this.ctx) throw new Error('2D canvas is not supported');
    this.stage = o.stage;
    this.target = o.pointerTarget || o.stage;
    this.layout = o.layout;
    this.scale = o.scale || function () { return 1; };
    this.settings = Object.assign({ scatterRadius: 90, returnSpeed: 0.08, size: 2, gap: 3, accentShare: 0.08 }, o.settings || {});
    this.max = o.maxParticles || 8000;
    this.seed = o.seed || 20260101;
    this.onProgress = o.onIntroProgress || null;
    this.colors = { base: toRGB(o.baseColor || '#ffffff'), accent: toRGB(o.accentColor || '#0066ff') };
    this.fade = null;                              // colour transition in progress
    this.n = 0;
    this.pointer = { x: 0, y: 0, active: false, moved: false };
    this.visible = true;
    this.frozen = false;
    this.running = false;
    this.intro = null;
    this.frame = function (now) { self._frame(now); };
    this._move = function (e) {
      if (e.pointerType === 'touch') return;
      var r = self.stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (self.pointer.active && x === self.pointer.x && y === self.pointer.y) return;   // the browser's synthetic moves: nothing changed
      self.pointer.x = x;
      self.pointer.y = y;
      self.pointer.active = true;
      self.pointer.moved = true;
      self.start();
    };
    this._leave = function () { self.pointer.active = false; self.pointer.moved = true; self.start(); };
    this.target.addEventListener('pointermove', this._move, { passive: true });
    this.target.addEventListener('pointerleave', this._leave);
    this.resize();
  }
  var P = PixelHeadline.prototype;

  P.resize = function () {
    this.dpr = Math.min(global.devicePixelRatio || 1, DPR_CAP);
    this.w = this.stage.clientWidth;
    this.h = this.stage.clientHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
  };

  // Text -> particles. Only the text's own box is rasterised (the same pixels as a full-stage canvas, far less memory).
  P.build = function () {
    var L = this.layout(), dpr = this.dpr, k = this.scale();
    var lines = L.lines || [];
    var m = this.ctx, bx = Infinity, by = Infinity, bx2 = -Infinity, by2 = -Infinity;
    m.save();
    lines.forEach(function (ln) {
      m.font = ln.font;
      if ('letterSpacing' in m) m.letterSpacing = ln.letterSpacing || '0px';
      var mt = m.measureText(ln.text);
      bx = Math.min(bx, ln.x - mt.actualBoundingBoxLeft - 2);
      bx2 = Math.max(bx2, ln.x + mt.actualBoundingBoxRight + 2);
      by = Math.min(by, ln.y - mt.actualBoundingBoxAscent - 2);
      by2 = Math.max(by2, ln.y + mt.actualBoundingBoxDescent + 2);
    });
    m.restore();
    if (!lines.length || !isFinite(bx)) throw new Error('nothing to draw');
    var W = Math.max(1, Math.ceil((bx2 - bx) * dpr)), H = Math.max(1, Math.ceil((by2 - by) * dpr));
    var off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    var oc = off.getContext('2d', { willReadFrequently: true });
    oc.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
    oc.fillStyle = '#fff';
    oc.textBaseline = 'alphabetic';
    lines.forEach(function (ln) {
      oc.font = ln.font;
      if ('letterSpacing' in oc) oc.letterSpacing = ln.letterSpacing || '0px';
      oc.fillText(ln.text, ln.x, ln.y);
    });
    var data = oc.getImageData(0, 0, W, H).data;

    // Sample the filled pixels on a grid; widen the grid until there are at most this.max particles
    var gap = Math.max(1.5, this.settings.gap * k), count = 0, tries = 0, step, sx, sy;
    var countAt = function (g) {
      var c = 0, st = g * dpr;
      for (sy = st / 2; sy < H; sy += st) for (sx = st / 2; sx < W; sx += st) if (data[((sy | 0) * W + (sx | 0)) * 4 + 3] > 127) c++;
      return c;
    };
    count = countAt(gap);
    while (count > this.max && tries++ < 8) { gap *= Math.sqrt(count / this.max) * 1.03; count = countAt(gap); }
    this.gapUsed = gap;
    var n = count;
    this.n = n;
    this.X = new Float32Array(n); this.Y = new Float32Array(n);
    this.HX = new Float32Array(n); this.HY = new Float32Array(n);
    this.SX = new Float32Array(n); this.SY = new Float32Array(n);
    this.D = new Float32Array(n); this.R = new Float32Array(n);
    this.A = new Uint8Array(n);
    var rnd = seeded(this.seed), i = 0;
    step = gap * dpr;
    for (sy = step / 2; sy < H; sy += step) {
      for (sx = step / 2; sx < W; sx += step) {
        if (data[((sy | 0) * W + (sx | 0)) * 4 + 3] > 127 && i < n) {
          this.HX[i] = this.X[i] = bx + sx / dpr;
          this.HY[i] = this.Y[i] = by + sy / dpr;
          this.R[i] = rnd();
          i++;
        }
      }
    }
    this.minX = bx; this.spanX = Math.max(1, bx2 - bx);
    if (this.intro) this._scatter(this.intro.opts);        // rebuilt mid-intro (a font arrived, a resize): the intro carries on
    this.applyShare();
    this.draw();
    return n;
  };

  // Accent squares: a fixed, seeded share (the same squares every frame)
  P.applyShare = function () {
    var s = this.settings.accentShare;
    for (var i = 0; i < this.n; i++) this.A[i] = this.R[i] < s ? 1 : 0;
  };

  P.set = function (s) {
    var rebuild = s.gap != null && s.gap !== this.settings.gap;
    Object.assign(this.settings, s);
    if (rebuild) this.build();
    else { if (s.accentShare != null) this.applyShare(); this.draw(); }
    this.start();
  };

  // New colours, faded over ms (0 = at once)
  P.setColors = function (base, accent, ms) {
    var to = { base: base ? toRGB(base) : this.colors.base, accent: accent ? toRGB(accent) : this.colors.accent };
    if (!ms) { this.colors = to; this.fade = null; this.draw(); return; }
    this.fade = { from: { base: this.colors.base.slice(), accent: this.colors.accent.slice() }, to: to, t0: performance.now(), ms: ms };
    this.start();
  };

  /* Intro: every square starts scattered and flies home, left to right.
     opts: duration (s), scatter: 'stage' (anywhere on the stage) or a distance in px around home, stagger (share of the duration) */
  P.playIntro = function (opts) {
    opts = opts || {};
    var dur = opts.duration || 1.6, stagger = opts.stagger == null ? 0.45 : opts.stagger;
    this.intro = { t0: null, dur: dur, each: dur * (1 - stagger), stagger: stagger, opts: opts };   // the clock starts on the first drawn frame (a hidden tab waits)
    this._scatter(opts);
    this.draw();
    this.start();
  };
  P._scatter = function (opts) {
    var it = this.intro, rnd = seeded(this.seed + 1), W = this.w, H = this.h, spread = opts.scatter;
    for (var i = 0; i < this.n; i++) {
      if (spread === 'stage' || spread == null) { this.SX[i] = rnd() * W; this.SY[i] = rnd() * H; }
      else { this.SX[i] = this.HX[i] + (rnd() - 0.5) * 2 * spread; this.SY[i] = this.HY[i] + (rnd() - 0.5) * 2 * spread; }
      this.D[i] = (this.HX[i] - this.minX) / this.spanX * it.stagger * it.dur;
      this.X[i] = this.SX[i]; this.Y[i] = this.SY[i];
    }
  };
  P.skipIntro = function () {
    if (!this.intro) return;
    this.intro = null;
    this.X.set(this.HX); this.Y.set(this.HY);
    if (this.onProgress) this.onProgress(1);
    this.draw();
  };

  P._stepIntro = function (now) {
    var it = this.intro;
    if (it.t0 === null) it.t0 = now;
    var t = (now - it.t0) / 1000, each = it.each;
    for (var i = 0; i < this.n; i++) {
      var p = (t - this.D[i]) / each;
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      var q = 1 - p, e = 1 - q * q * q;                   // power3.out
      this.X[i] = this.SX[i] + (this.HX[i] - this.SX[i]) * e;
      this.Y[i] = this.SY[i] + (this.HY[i] - this.SY[i]) * e;
    }
    var prog = Math.min(1, t / it.dur);
    if (this.onProgress) this.onProgress(prog);
    if (prog >= 1) this.intro = null;
    return true;
  };

  // Pointer push + ease toward the target on a fixed 60 steps a second (uneven frame times can't stop it settling).
  // Returns true while anything still moves.
  P._stepPhysics = function (dt) {
    var steps = 0, moving = this.wasMoving;
    this.acc += dt;
    while (this.acc >= 16.667 && steps < 4) { moving = this._step(); this.acc -= 16.667; steps++; }
    if (steps === 4) this.acc = 0;
    this.wasMoving = moving;
    return moving;
  };
  P._step = function () {
    var s = this.settings, R = s.scatterRadius, R2 = R * R;
    var back = s.returnSpeed, out = Math.max(back, 0.25);
    var push = this.pointer.active && !this.frozen, px = this.pointer.x, py = this.pointer.y;
    var X = this.X, Y = this.Y, HX = this.HX, HY = this.HY, moving = false;
    for (var i = 0; i < this.n; i++) {
      var hx = HX[i], hy = HY[i], tx = hx, ty = hy;
      if (push) {
        // Target: home pushed straight out from the pointer by R·(1 − d/R)² (d measured from home: outside R nothing moves)
        var dx = hx - px, dy = hy - py, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          var d = Math.sqrt(d2) || 0.001, f = 1 - d / R;
          f = f * f * R / d;
          tx = hx + dx * f; ty = hy + dy * f;
        }
      }
      var x = X[i], y = Y[i];
      if (x === tx && y === ty) continue;
      var e = tx !== hx || ty !== hy ? out : back;       // out quickly, home at the return speed (an ease: never overshoots)
      var nx = x + (tx - x) * e, ny = y + (ty - y) * e;
      if (tx - nx < 0.05 && tx - nx > -0.05) nx = tx;
      if (ty - ny < 0.05 && ty - ny > -0.05) ny = ty;
      if (nx - x > 0.01 || nx - x < -0.01 || ny - y > 0.01 || ny - y < -0.01) moving = true;
      X[i] = nx; Y[i] = ny;
    }
    return moving;
  };

  P._stepFade = function (now) {
    var f = this.fade, t = Math.min(1, (now - f.t0) / f.ms), e = t * (2 - t);
    ['base', 'accent'].forEach(function (key) {
      this.colors[key] = f.from[key].map(function (v, j) { return v + (f.to[key][j] - v) * e; });
    }, this);
    if (t >= 1) this.fade = null;
    return t < 1;
  };

  P.draw = function () {
    var ctx = this.ctx, dpr = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    var s = Math.max(1, Math.round(this.settings.size * this.scale() * dpr)), half = s / 2;
    var X = this.X, Y = this.Y, A = this.A, n = this.n;
    for (var pass = 0; pass < 2; pass++) {
      ctx.fillStyle = css(pass ? this.colors.accent : this.colors.base);
      for (var i = 0; i < n; i++) {
        if (A[i] !== pass) continue;
        ctx.fillRect((X[i] * dpr - half + 0.5) | 0, (Y[i] * dpr - half + 0.5) | 0, s, s);
      }
    }
  };

  P.start = function () {
    if (this.running || !this.visible || !this.n) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    this.wasMoving = true;                          // at least one physics step before it may sleep again
    requestAnimationFrame(this.frame);
  };
  P._frame = function (now) {
    if (!this.running) return;
    var dt = Math.min(50, Math.max(0, now - this.last));
    this.last = now;
    var busy = this.intro ? this._stepIntro(now) : this._stepPhysics(dt);
    if (this.fade) busy = this._stepFade(now) || busy;
    this.draw();
    if (busy || this.pointer.moved) {
      this.pointer.moved = false;
      requestAnimationFrame(this.frame);
    } else {
      this.running = false;                         // settled and the pointer is still: no work at all until it moves
    }
  };

  // Off screen / tab hidden: stop drawing (the intro clock keeps time and finishes when shown again)
  P.setVisible = function (on) {
    this.visible = on;
    if (on) this.start(); else this.running = false;
  };
  // Paused (the hero pause button): the pointer is ignored and every square eases home, then everything sleeps
  P.freeze = function (on) {
    this.frozen = on;
    this.start();
  };
  P.destroy = function () {
    this.running = false;
    this.target.removeEventListener('pointermove', this._move);
    this.target.removeEventListener('pointerleave', this._leave);
  };

  PixelHeadline.toRGB = toRGB;
  global.PixelHeadline = PixelHeadline;
})(window);
/* ===== END ENGINE ===== */

/* ===== HERO: the particle name over the real <h1> =====
   ACCENT_PARTICLES.hero(o) -> Promise of a controller, or null when the real h1 should show instead.
   o: hero (section), title (the h1), settings (data.js particles), onProgress(p) during the intro.
   Controller: play(seconds, scatterAll), freeze(on), refreshColors(ms), destroy(). */
(function () {
  'use strict';
  var root = document.documentElement;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // Real h1 instead of particles: touch devices, phones and small tablets, reduced motion, no 2D canvas
  var blocked = function () {
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return 'touch';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced motion';
    if (window.innerWidth < 768) return 'narrow';
    var c = document.createElement('canvas');
    if (!c.getContext || !c.getContext('2d')) return 'no canvas';
    return '';
  };

  // The accent share follows var(--accent-on-dark) (demo colour picker, theme): resolved through a probe element
  var accentProbe = null;
  var accentColor = function (hero) {
    if (!accentProbe) {
      accentProbe = document.createElement('span');
      accentProbe.setAttribute('aria-hidden', 'true');
      accentProbe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;color:var(--accent-on-dark)';
      hero.appendChild(accentProbe);
    }
    return getComputedStyle(accentProbe).color;
  };

  function hero(o) {
    var heroEl = o.hero, title = o.title;
    if (!heroEl || !title || !window.PixelHeadline || blocked()) return Promise.resolve(null);
    var cs = getComputedStyle(title);
    var fontSpec = cs.fontWeight + ' 100px ' + cs.fontFamily;
    // The font has 3s to arrive; without it, the real h1
    var fontOK = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load(fontSpec, title.textContent).catch(function () {}), wait(3000)])
          .then(function () { return document.fonts.check(fontSpec, title.textContent); })
      : Promise.resolve(true);

    return fontOK.then(function (ok) {
      if (!ok || blocked()) return null;
      var canvas = document.createElement('canvas'), engine;
      canvas.className = 'hero-particles';
      canvas.setAttribute('aria-hidden', 'true');

      // Each name line (.hero-name-line) where the browser drew it: left edge and baseline, in hero pixels
      var layout = function () {
        var hr = heroEl.getBoundingClientRect(), s = getComputedStyle(title);
        var font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        var ls = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        var ctx = canvas.getContext('2d');
        ctx.font = font;
        var lines = [];
        Array.prototype.forEach.call(title.querySelectorAll('.hero-name-line'), function (span) {
          var range = document.createRange();
          range.selectNodeContents(span);
          var rects = range.getClientRects(), text = span.textContent;
          if (rects.length !== 1) throw new Error('a name line wraps');     // the real h1 handles wrapping
          var ascent = ctx.measureText(text).fontBoundingBoxAscent;
          if (!(ascent > 0)) throw new Error('no font metrics');
          lines.push({ text: text, x: rects[0].left - hr.left, y: rects[0].top - hr.top + ascent, font: font, letterSpacing: ls });
        });
        return { lines: lines };
      };
      var size = function () { return parseFloat(getComputedStyle(title).fontSize) || 100; };

      try {
        heroEl.insertBefore(canvas, title.closest('.hero-content') || null);   // above the photos and overlay, under the hero text
        engine = new window.PixelHeadline({
          canvas: canvas, stage: heroEl, pointerTarget: heroEl, layout: layout,
          scale: function () { return Math.max(0.6, Math.min(1, size() / 128)); },
          settings: o.settings, baseColor: '#ffffff', accentColor: accentColor(heroEl),
          onIntroProgress: o.onProgress
        });
        engine.build();
      } catch (e) {
        canvas.remove();
        return null;
      }
      title.classList.add('is-pixel');              // the h1 keeps its box (no layout shift); only its text turns transparent

      var off = function () { controller.destroy(); };
      // Sleep while the hero is off screen or the tab is hidden
      var inView = true;
      var vis = function () { engine.setVisible(inView && !document.hidden); };
      var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { inView = en[0].isIntersecting; vis(); }) : null;
      if (io) io.observe(heroEl);
      document.addEventListener('visibilitychange', vis);
      // Rebuild after resizing (150ms after the last change) and when fonts finish loading; phone width: the real h1
      var timer = null;
      var rebuild = function () {
        if (blocked()) return off();
        try { engine.resize(); engine.build(); } catch (e) { off(); }
      };
      var onResize = function () { clearTimeout(timer); timer = setTimeout(rebuild, 150); };
      window.addEventListener('resize', onResize);
      if (document.fonts) document.fonts.addEventListener('loadingdone', rebuild);
      // Accent colour / theme changes: the accent squares follow within 0.3s
      var mo = new MutationObserver(function () { controller.refreshColors(300); });
      mo.observe(root, { attributes: true, attributeFilter: ['style', 'data-theme'] });

      var controller = {
        engine: engine,
        play: function (seconds, scatterAll) { engine.playIntro({ duration: seconds, scatter: scatterAll ? 'stage' : 60 }); },
        freeze: function (on) { engine.freeze(on); },
        refreshColors: function (ms) { engine.setColors(null, accentColor(heroEl), ms); },
        destroy: function () {
          engine.skipIntro();
          engine.destroy();
          if (io) io.disconnect();
          mo.disconnect();
          document.removeEventListener('visibilitychange', vis);
          window.removeEventListener('resize', onResize);
          if (document.fonts) document.fonts.removeEventListener('loadingdone', rebuild);
          canvas.remove();
          title.classList.remove('is-pixel');
          if (o.onDestroy) o.onDestroy();
        }
      };
      return controller;
    }, function () { return null; });
  }

  window.ACCENT_PARTICLES = { hero: hero };
})();
