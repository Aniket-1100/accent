/* =====================================================================
   ACCENT trainee portfolio: CORE BEHAVIOUR
   =====================================================================
   What it does, in order:
   1. Builds the content that lives in js/data.js (hero name / typing words / slides, skill bars, stats,
      training cards, skill cards, terminal transcript, projects, feedback) with the same markup as the HTML
      copy, and fills every name, email, phone, location, social and CV link from profile.
   2. Dialogs: drawer menu and video pop-up (the rest of the page is inert, Tab stays inside).
   3. Smooth scrolling with the header offset; active menu link; header (shrinks on scroll).
   4. Fallbacks for when GSAP is not running: CSS scroll reveals and skill bars (js/animations.js does
      these with GSAP); the hero typing (its intro starts it otherwise).
   5. Contact form (WhatsApp; spaces-only fields count as empty), dark mode, project hover pill,
      demo colour picker, hero photo loading (slide 1 at once, 2–3 after the load event).

   Shared with the other scripts:
   - window.ACCENT_UTIL    small helpers (esc, fill, image tags with responsive fallbacks, scrollToHash)
   - window.ACCENT_HERO    ready(i): each slide's photo (the slideshow never shows one early)
   - window.ACCENT_TYPING  start / pause / resume of the typing line (the slideshow's pause button)
   - window.ACCENT_FORM    buildMessage(): the contact text (WhatsApp + "Prefer email?")
   - event "accent:sent"   on the form after it opened WhatsApp (draft cleared, burst of squares)
   ===================================================================== */
(function () {
  const body = document.body;
  const root = document.documentElement;
  const motionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  // With GSAP loaded (and motion allowed), js/animations.js plays the reveals, skill bars, typing start and slideshow.
  // Without it, the CSS reveal classes and the code below are the fallback.
  const MOTION_BY_GSAP = !!window.gsap && !motionMQ.matches;

  /* =====================================================================
     CONTENT FROM js/data.js
     The HTML keeps a no-JavaScript copy of every section; with JavaScript, the same markup is
     built from window.ACCENT_DATA so the content only has to be edited in data.js.
     ===================================================================== */
  const DATA = window.ACCENT_DATA || {};
  const P = DATA.profile || {};
  const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const lastName = P.name && P.firstName && P.name.indexOf(P.firstName) === 0 ? P.name.slice(P.firstName.length).trim() : '';
  const fill = text => String(text || '').replace(/\{name\}/g, P.name || '').replace(/\{firstName\}/g, P.firstName || '').replace(/\{location\}/g, P.location || '');
  const isSet = url => !!url && url !== '#';
  const ARROW = '<span class="arrow" aria-hidden="true">&rarr;</span>';
  // Unsplash address at another width (a height in the address is scaled with it, keeping the crop)
  const unsplashW = (url, w) => {
    const mw = /([?&])w=(\d+)/.exec(url || ''), mh = /([?&])h=(\d+)/.exec(url || '');
    let out = String(url).replace(/([?&])w=\d+/, '$1w=' + w);
    if (mw && mh) out = out.replace(/([?&])h=\d+/, '$1h=' + Math.round(w * (+mh[2]) / (+mw[2])));
    return out;
  };
  const unsplashSet = (url, widths) => /images\.unsplash\.com/.test(url || '') && widths ? widths.map(w => unsplashW(url, w) + ' ' + w + 'w').join(', ') : '';
  // o.widths + o.sizes: the Unsplash fallback in several widths (applied by imgFallback() only when the local photo is missing)
  const img = o => {
    const set = unsplashSet(o.fallback, o.widths);
    return '<img src="' + esc(o.src) + '"\n' +
      '     data-fallback="' + esc(o.fallback) + '"' + (set ? ' data-fallback-srcset="' + esc(set) + '"' : '') + ' onerror="imgFallback(this)"\n' +
      (o.sizes ? '     sizes="' + esc(o.sizes) + '"' : '') +
      '     alt="' + esc(o.alt) + '"' + (o.w ? ' width="' + o.w + '" height="' + o.h + '"' : '') + ' loading="lazy"' + (o.focus ? ' style="object-position: ' + esc(o.focus) + '"' : '') + ' />';
  };
  const SIZES = {
    frame: '(max-width: 991.98px) calc(100vw - 30px), 542px',
    team: '(max-width: 767.98px) calc(100vw - 30px), (max-width: 991.98px) 356px, 542px',
    avatar: '45px'
  };
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const mount = (sel, html) => { const el = $(sel); if (el && html) el.innerHTML = html; return el; };

  // Skill-card icons (data.js services[].icon)
  const SERVICE_ICONS = {
    ui: '<svg class="service-icon" viewBox="0 0 44 54" aria-hidden="true"><rect x="2" y="2" width="40" height="50" rx="4" fill="currentColor"/><path d="M10 2h9v15l-4.5-3.5L10 17z" class="icon-cut"/><path d="M7 46l11-14 7 8.5 4.5-5.5L38 46z" class="icon-cut"/></svg>',
    frontend: '<svg class="service-icon" viewBox="0 0 64 50" aria-hidden="true"><rect x="8.5" y="4.5" width="47" height="32" rx="3" fill="none" stroke="currentColor" stroke-width="5"/><path d="M0 40h64v3a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z" fill="currentColor"/><circle cx="32" cy="43.5" r="1.6" class="icon-cut"/></svg>',
    landing: '<svg class="service-icon" viewBox="0 0 50 50" aria-hidden="true"><path d="M25 2l23 16-23 16L2 18z" fill="currentColor"/><path d="M6 26.5l19 13.2 19-13.2 4 2.8-23 16.2L2 29.3z" fill="currentColor"/></svg>',
    responsive: '<svg class="service-icon" viewBox="0 0 30 50" aria-hidden="true"><rect x="2.5" y="2.5" width="25" height="45" rx="5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M2.5 38h25v4.5a5 5 0 0 1-5 5h-15a5 5 0 0 1-5-5z" fill="currentColor"/><circle cx="15" cy="42.8" r="2" class="icon-cut"/></svg>',
    content: '<svg class="service-icon" viewBox="0 0 56 56" aria-hidden="true"><g transform="rotate(-45 28 28)" fill="currentColor"><path d="M2 28l12-9v18z"/><rect x="16" y="19" width="28" height="18"/><rect x="46" y="19" width="9" height="18" rx="2.5"/></g></svg>',
    seo: '<svg class="service-icon" viewBox="0 0 50 50" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="6"/><path d="M30.5 30.5L45 45" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>'
  };
  const DELAYS = ['0s', '.15s', '.3s', '.45s'];

  // Hero: name, typing words, paragraph, slides
  if (P.name) {
    // First name and last name on separate lines (each part is display:block in the CSS)
    const title = $('.hero-title');
    if (title) title.innerHTML = lastName
      ? '<span class="hero-name-line">' + esc(P.firstName) + '</span> <span class="hero-name-line">' + esc(lastName) + '</span>'
      : '<span class="hero-name-line">' + esc(P.name) + '</span>';
  }
  if (P.roles && P.roles.length) {
    const typedEl = $('.hero-typing .typed');
    if (typedEl) { typedEl.dataset.words = P.roles.join('|'); typedEl.textContent = P.roles[0]; }
    const srEl = $('.hero-typing .sr-only');
    if (srEl) srEl.textContent = 'I’m a ' + (P.roles.length > 1 ? P.roles.slice(0, -1).join(', ') + ' and ' + P.roles[P.roles.length - 1] : P.roles[0]);
  }
  if (DATA.hero && DATA.hero.intro) { const t = $('.hero-text'); if (t) t.textContent = fill(DATA.hero.intro); }
  if (DATA.hero && DATA.hero.slides && DATA.hero.slides.length) {
    mount('.hero-slides', DATA.hero.slides.map((s, i) =>
      '<div class="hero-slide' + (i === 0 ? ' is-active' : '') + '" data-src="' + esc(s.src) + '" data-fallback="' + esc(s.fallback) + '"></div>').join('\n'));
  }

  // About: skill bars, 10 squares each (one square = 10%; --f = how full each square is)
  const segs = v => { let h = ''; for (let i = 0; i < 10; i++) h += '<span class="seg"><i style="--f:' + Math.round(Math.max(0, Math.min(1, v / 10 - i)) * 100) / 100 + '"></i></span>'; return h; };
  if (DATA.skills && DATA.skills.length) {
    mount('.skills', DATA.skills.map(s =>
      '<div class="skill" role="progressbar" aria-label="' + esc(s.name) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + (+s.value) + '" data-value="' + (+s.value) + '">' +
        '<div class="skill-head"><span class="skill-name">' + esc(s.name) + '</span><span class="skill-pct">' + (+s.value) + '%</span></div>' +
        '<div class="skill-segs" aria-hidden="true">' + segs(+s.value) + '</div>' +
      '</div>').join(''));
  }

  // Education & Training cards
  if (DATA.training && DATA.training.length) {
    mount('.team-grid', DATA.training.map((c, i) =>
      '<article class="team-card reveal-up" style="--delay: ' + (i ? '.2s' : '0s') + '">' +
        '<div class="team-photo" data-reveal="fade">' + img({ src: c.image, fallback: c.fallback, alt: c.alt, w: 700, h: 700, focus: c.focus, widths: [600, 900], sizes: SIZES.team }) + '</div>' +
        '<div class="team-info" data-reveal="stagger">' +
          '<h3 class="team-name">' + esc(c.title) + '</h3>' +
          '<p class="team-role">' + esc(c.meta) + '</p>' +
          '<div class="team-bio">' + (c.bio || []).map(p => '<p>' + esc(p) + '</p>').join('') + '</div>' +
          (c.link ? '<a href="' + esc(c.link.url) + '" class="service-link team-link" target="_blank" rel="noopener noreferrer">' + esc(c.link.text) + ARROW + '</a>' : '') +
        '</div>' +
      '</article>').join(''));
  }

  // Skill cards
  if (DATA.services && DATA.services.length) {
    mount('.services-grid', DATA.services.map((c, i) =>
      '<div class="service-item reveal-up" style="--delay: ' + ['0s', '.15s', '.3s'][i % 3] + '">' +
        '<article class="service-card">' +
          '<span class="trace" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
          (SERVICE_ICONS[c.icon] || SERVICE_ICONS.ui) +
          '<h3 class="service-title">' + esc(c.title) + '</h3>' +
          '<p class="service-text">' + esc(c.text) + '</p>' +
          '<a href="' + esc(c.link || '#work') + '" class="service-link">See Projects' + ARROW + '</a>' +
        '</article>' +
      '</div>').join(''));
  }

  // Projects (even ones mirrored)
  const workWrap = $('.work .container');
  if (workWrap && DATA.projects && DATA.projects.length) {
    workWrap.querySelectorAll('.work-project').forEach(el => el.remove());
    workWrap.insertAdjacentHTML('beforeend', DATA.projects.map((p, i) => {
      const reverse = i % 2 === 1;
      const a = p.author || {};
      return '<article id="project-' + (i + 1) + '" class="work-project' + (reverse ? ' project--reverse' : '') + '" data-project="' + i + '">' +
        '<div class="work-media">' + (p.images || []).map(im =>
          '<div class="work-frame ' + (im.shape === 'portrait' ? 'is-portrait' : 'is-tall') + ' reveal-fade" data-reveal="fade">' + img({ src: im.src, fallback: im.fallback, alt: im.alt, focus: im.focus, widths: [600, 1100, 1600], sizes: SIZES.frame }) + '</div>').join('') +
        '</div>' +
        '<div class="work-details ' + (reverse ? 'reveal-left' : 'reveal-right') + '" data-reveal="stagger">' +
          '<h3 class="work-name">' + esc(p.title) + '</h3>' +
          '<p class="work-desc' + (p.longDescription ? ' is-long' : '') + '">' + esc(p.description) + '</p>' +
          '<p class="work-role"><strong>Built with:</strong> ' + esc((p.tech || []).join(', ')) + '</p>' +
          (p.quote ? '<blockquote class="work-quote">' + esc(p.quote) + '</blockquote>' +
            '<div class="work-author">' + img({ src: a.image, fallback: a.fallback, alt: '', w: 45, h: 45, widths: [80, 160], sizes: SIZES.avatar }) +
              '<span>&mdash; ' + esc(a.name) + (a.role ? '<span class="author-role">, ' + esc(a.role) + '</span>' : '') + '</span></div>' : '') +
          '<a href="' + esc(isSet(p.liveUrl) ? p.liveUrl : '#') + '" class="service-link work-link"' + (isSet(p.liveUrl) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>View Project' + ARROW + '</a>' +
        '</div>' +
      '</article>';
    }).join(''));
  }

  // Feedback
  if (DATA.testimonials && DATA.testimonials.length) {
    mount('.testimonials-grid', DATA.testimonials.map((t, i) =>
      '<figure class="testimonial reveal-up" style="--delay: ' + DELAYS[i % 4] + '">' +
        '<blockquote class="work-quote">' + esc(t.quote) + '</blockquote>' +
        '<figcaption class="work-author">' + img({ src: t.image, fallback: t.fallback, alt: '', w: 42, h: 42, widths: [80, 160], sizes: SIZES.avatar }) +
          '<span>&mdash; <span class="author-name">' + esc(t.name) + '</span>' + (t.role ? '<span class="author-role">, ' + esc(t.role) + '</span>' : '') + '</span></figcaption>' +
      '</figure>').join(''));
  }

  // Stats under the skill bars
  if (DATA.stats) document.querySelectorAll('[data-stat]').forEach(el => {
    const v = DATA.stats[el.getAttribute('data-stat')];
    if (v != null) { el.textContent = Math.round(v).toLocaleString('en-IN'); el.setAttribute('data-count', +v); }
  });
  // Terminal transcript (js/animations.js types it; this full copy is what shows without motion)
  const T = DATA.terminal;
  if (T && T.script && T.script.length) {
    const city = String(P.location || '').split(',')[0].trim();
    const projectsHtml = (DATA.projects || []).map((p, i) => '<a href="#project-' + (i + 1) + '">' + esc(p.folder || String(p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '/</a>').join('  ');
    const out = text => esc(fill(text).replace(/\{city\}/g, city).replace(/\{status\}/g, P.availability && P.availability.open !== false ? (P.availability.text || 'Available') : 'Currently not available'))
      .replace(/\{projects\}/g, projectsHtml);
    mount('.terminal-code', T.script.map(l =>
      '<span class="t-line"><span class="t-prompt">$</span> <span class="t-cmd">' + esc(l.cmd) + '</span></span>\n' +
      '<span class="t-line t-out">' + out(l.out) + '</span>').join('\n'));
    const tt = $('[data-p="terminal-title"]');
    if (tt && T.title) tt.textContent = T.title.replace(/\{user\}/g, String(P.firstName || 'simran').toLowerCase());
  }

  // Name, email, phone, location, social and CV links everywhere
  if (P.name) {
    document.querySelectorAll('[data-p="name"]').forEach(el => { el.textContent = P.name; });
    const logo = $('.logo');
    if (logo && P.firstName) { logo.innerHTML = esc(P.firstName) + '<span>.</span>'; logo.setAttribute('aria-label', P.name + ', home'); }
  }
  if (DATA.footerAbout) { const ft = $('[data-p="footer-about"]'); if (ft) ft.textContent = fill(DATA.footerAbout); }
  if (P.email) document.querySelectorAll('[data-p="email"]').forEach(a => { a.href = 'mailto:' + P.email; if (!a.querySelector('svg')) a.textContent = P.email; });
  if (P.phone) document.querySelectorAll('[data-p="phone"]').forEach(a => { a.href = 'tel:' + P.phone.tel; a.textContent = P.phone.display; });
  if (P.location) document.querySelectorAll('[data-p="location"]').forEach(el => { el.textContent = P.location; });
  if (P.cvUrl) document.querySelectorAll('[data-p="cv"]').forEach(a => { a.href = P.cvUrl; });
  document.querySelectorAll('[data-p-social]').forEach(a => {
    const url = (P.socials || {})[a.getAttribute('data-p-social')];
    if (isSet(url)) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  });
  if (P.name) document.querySelectorAll('[data-p-label]').forEach(el => {
    el.setAttribute('aria-label', el.getAttribute('data-p-label').replace('{name}', P.name));
  });

  // Small helpers shared with js/features.js and js/animations.js
  window.ACCENT_UTIL = { esc, fill, isSet, unsplashW, unsplashSet, img, SIZES, profile: P, data: DATA, scrollToHash: hash => scrollToHash(hash) };

  /* ---------- Dialog helpers (drawer menu, video pop-up) ----------
     While one is open, every other part of the page is inert (no focus, no clicks, not read out)
     and Tab / Shift+Tab cycle inside it. Only what was made inert here is restored. */
  let inertedByDialog = [];
  function setPageInert(except, on) {
    if (on) {
      inertedByDialog = [...document.body.children].filter(el => el !== except && !el.inert && el.tagName !== 'SCRIPT');
      inertedByDialog.forEach(el => { el.inert = true; });
    } else {
      inertedByDialog.forEach(el => { el.inert = false; });
      inertedByDialog = [];
    }
  }
  function trapTab(container, e) {
    if (e.key !== 'Tab') return;
    const f = [...container.querySelectorAll('a[href], button:not([disabled]), iframe, video[controls], [tabindex]:not([tabindex="-1"])')].filter(el => el.getClientRects().length && !el.classList.contains('focus-guard'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], active = document.activeElement;
    if (e.shiftKey && (active === first || !container.contains(active))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (active === last || !container.contains(active))) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Side drawer menu ---------- */
  const toggle = document.getElementById('menuToggle');
  const drawer = document.getElementById('drawer');
  const drawerClose = document.getElementById('drawerClose');
  const drawerLinks = drawer.querySelectorAll('.drawer-nav a');

  function isDrawerOpen() { return drawer.classList.contains('is-open'); }

  function openDrawer() {
    if (isDrawerOpen()) return;
    drawer.inert = false;                       // links reachable by Tab only while open
    drawer.classList.add('is-open');
    root.classList.add('drawer-open');
    toggle.setAttribute('aria-expanded', 'true');
    setPageInert(drawer, true);                 // the rest of the page can't be reached while the menu is open
    drawerClose.focus({ preventScroll: true });
  }
  function closeDrawer() {
    if (!isDrawerOpen()) return;
    const hadFocus = drawer.contains(document.activeElement);
    drawer.classList.remove('is-open');
    root.classList.remove('drawer-open');
    drawer.inert = true;
    setPageInert(drawer, false);
    toggle.setAttribute('aria-expanded', 'false');
    // Return focus to the hamburger (unless the user clicked into something else on the page)
    if (hadFocus || document.activeElement === document.body) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', openDrawer);
  drawerClose.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDrawer();
    else if (isDrawerOpen()) trapTab(drawer, e);   // Tab / Shift+Tab stay inside the menu
  });
  // Click anywhere outside the drawer (except the hamburger) closes it
  document.addEventListener('click', e => {
    if (isDrawerOpen() && !drawer.contains(e.target) && !toggle.contains(e.target)) closeDrawer();
  });

  /* Active link = section crossing the middle of the viewport.
     Hero -> Home; footer counts as Contact (Contact is too short to reach the middle at the page bottom). */
  function setActiveLink(hash) {
    drawerLinks.forEach(a => {
      const on = a.getAttribute('href') === hash;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }
  const navTargets = [
    [document.querySelector('.hero'), '#top'],
    [document.getElementById('about'), '#about'],
    [document.getElementById('team'), '#team'],
    [document.getElementById('services'), '#services'],
    [document.getElementById('work'), '#work'],
    [document.getElementById('contact'), '#contact'],
    [document.getElementById('footer'), '#contact']
  ].filter(([el]) => el);
  if ('IntersectionObserver' in window) {
    const navIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const match = navTargets.find(([el]) => el === entry.target);
        if (match) setActiveLink(match[1]);
      });
    }, { rootMargin: '-45% 0px -54% 0px' });     // a thin band across the middle of the screen
    navTargets.forEach(([el]) => navIO.observe(el));
  }

  /* ---------- Shared smooth scroll with header offset ----------
     Used by the menu links, the footer nav links, the hero "Hire Me" button and the "See Projects" links.
     Returns true when it handled the link (so the caller can preventDefault). */
  function scrollToHash(hash) {
    if (!hash || hash.length < 2 || hash.charAt(0) !== '#') return false;   // "#" placeholders
    const target = document.querySelector(hash);
    if (!target) return false;
    // Offset by the (shrunk) header height so the section isn't hidden under it
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h-scrolled'));
    const top = hash === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - headerH;
    if (window.ACCENT_MOTION && window.ACCENT_MOTION.settleAt) window.ACCENT_MOTION.settleAt(top);   // what the jump lands on shows finished
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    history.replaceState(null, '', hash);
    return true;
  }
  function bindSmoothScroll(links, beforeScroll) {
    links.forEach(a => a.addEventListener('click', e => {
      if (beforeScroll) beforeScroll();
      if (scrollToHash(a.getAttribute('href'))) e.preventDefault();
    }));
  }

  bindSmoothScroll(drawerLinks, closeDrawer);
  bindSmoothScroll(document.querySelectorAll('.footer-nav a[href^="#"]'));
  bindSmoothScroll(document.querySelectorAll('#heroCta'));
  bindSmoothScroll(document.querySelectorAll('.service-card .service-link'));

  /* Safeguard: placeholder links (href="#") must never open a new tab */
  document.querySelectorAll('a[href="#"][target="_blank"]').forEach(a => {
    a.removeAttribute('target');
    a.removeAttribute('rel');
  });

  /* ---------- Header: shrinks after 50px (always visible) ---------- */
  const header = document.querySelector('.site-header');
  const backToTop = document.getElementById('backToTop');
  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 50);
    backToTop.classList.toggle('is-shown', y > 600);
  }
  backToTop.addEventListener('click', () => scrollToHash('#top'));
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveals (once) ----------
     About + Team reveal as whole sections. Services reveals per element,
     so each row of cards animates when that row scrolls into view. */
  const revealSections = document.querySelectorAll('#about, #team, #services .reveal-up, #work .reveal-up, #work .reveal-fade, #work .reveal-right, #work .reveal-left, #testimonials .reveal-up, #contact .reveal-up, #footer .reveal-up');
  if (window.gsap) {
    // GSAP is here: js/animations.js reveals everything ([data-reveal]); the CSS classes are switched off (html.has-gsap)
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealSections.forEach(s => io.observe(s));
  } else {
    revealSections.forEach(s => s.classList.add('is-visible'));
  }

  /* (Project image parallax: js/animations.js, ScrollTrigger scrub, desktop with motion allowed) */

  /* ---------- Contact form -> WhatsApp ----------
     To send by email instead:
       a) mailto: replace the window.open(...) below with
          location.href = 'mailto:you@example.com?subject=' +
            encodeURIComponent('Website enquiry') + '&body=' + encodeURIComponent(text);
       b) Formspree: give the <form> action="https://formspree.io/f/YOUR_ID"
          method="POST", and delete this submit handler (or POST with fetch()). */
  const form = document.getElementById('contactForm');
  const statusEl = document.getElementById('formStatus');
  const WHATSAPP_NUMBER = P.whatsapp || '919803678818';   // from js/data.js (profile.whatsapp)

  // First name and message made only of spaces count as empty (the browser's normal "Please fill out this field.")
  const blankCheck = ['first', 'message'];
  const blankMessage = field => { const probe = document.createElement(field.tagName === 'TEXTAREA' ? 'textarea' : 'input'); probe.required = true; return probe.validationMessage || 'Please fill out this field.'; };
  blankCheck.forEach(n => { const f = form.elements[n]; if (f) f.addEventListener('input', () => f.setCustomValidity('')); });

  // The message text (WhatsApp, and the "Prefer email?" link in js/features.js)
  function buildMessage() {
    const v = n => (form.elements[n] ? form.elements[n].value.trim() : '');
    const name = [v('first'), v('last')].filter(Boolean).join(' ');
    return 'Hi ' + (P.firstName || 'Simran') + ", I'm " + name + ' (' + v('email') + '). ' +
      (v('reason') ? 'Reason: ' + v('reason') + '. ' : '') + v('message');
  }
  window.ACCENT_FORM = { buildMessage: buildMessage };

  form.addEventListener('submit', e => {
    e.preventDefault();
    blankCheck.forEach(n => { const f = form.elements[n]; if (f) f.setCustomValidity(f.value.length && !f.value.trim() ? blankMessage(f) : ''); });
    if (!form.checkValidity()) {      // HTML5 validation (required + type="email")
      form.reportValidity();
      return;
    }
    const text = buildMessage();

    window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text),
                '_blank', 'noopener');
    statusEl.textContent = 'Opening WhatsApp… I’ll reply soon!';
    form.reset();
    // The button says "Message sent ✓" for 3s (js/animations.js adds a burst of squares)
    const label = form.querySelector('.btn-send .btn-label');
    if (label) {
      clearTimeout(form._sentTimer);
      label.textContent = 'Message sent ✓';
      form._sentTimer = setTimeout(() => { label.textContent = 'Send Message'; }, 3000);
    }
    form.dispatchEvent(new CustomEvent('accent:sent', { bubbles: true }));   // features.js clears the draft, animations.js bursts the squares
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Dark mode toggle ----------
     Default = system setting; a click saves the choice. The <head> script applies it before first paint. */
  const themeBtn = document.getElementById('themeToggle');
  function syncThemeButton() {
    const dark = root.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  // The new theme grows as a circle from the toggle button (View Transitions); instant without them, none with reduced motion
  function setTheme(theme, save) {
    if (save) { try { localStorage.setItem('theme', theme); } catch (e) {} }
    const apply = () => { root.setAttribute('data-theme', theme); syncThemeButton(); };
    if (document.startViewTransition && !motionMQ.matches && document.visibilityState === 'visible') {
      const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('theme-reveal');
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 550, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});                               // an aborted transition still applies the theme; don't log an error
      vt.finished.finally(() => root.classList.remove('theme-reveal'));
    } else {
      apply();
    }
  }
  themeBtn.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true));
  // Follow live system changes until the visitor has picked a theme
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (saved !== 'light' && saved !== 'dark') setTheme(e.matches ? 'dark' : 'light', false);
  });
  syncThemeButton();

  /* ---------- Hero typing effect (words in data-words) ---------- */
  const typed = document.querySelector('.hero-typing .typed');
  if (typed) {
    const words = (typed.dataset.words || '').split('|').map(w => w.trim()).filter(Boolean);
    const TYPE_MS = 80, DELETE_MS = 40, HOLD_MS = 1600, GAP_MS = 400;
    let wordIndex = 0, charCount = 0, deleting = false, typeTimer = null;

    const tick = () => {
      const word = words[wordIndex];
      if (!deleting) {
        charCount++;
        typed.textContent = word.slice(0, charCount);
        if (charCount >= word.length) { deleting = true; typeTimer = setTimeout(tick, HOLD_MS); }
        else typeTimer = setTimeout(tick, TYPE_MS);
      } else {
        charCount--;
        typed.textContent = word.slice(0, charCount);
        if (charCount <= 0) { deleting = false; wordIndex = (wordIndex + 1) % words.length; typeTimer = setTimeout(tick, GAP_MS); }
        else typeTimer = setTimeout(tick, DELETE_MS);
      }
    };
    // (Re)start cleanly: show the current word in full, hold, then carry on
    const startTyping = () => {
      clearTimeout(typeTimer);
      charCount = words[wordIndex].length;
      typed.textContent = words[wordIndex];
      deleting = true;
      typeTimer = setTimeout(tick, HOLD_MS);
    };
    const stopTyping = () => { clearTimeout(typeTimer); typeTimer = null; };

    // Control for js/animations.js: the hero intro starts the typing, and the slideshow's pause button
    // pauses it too (WCAG 2.2.2). It only runs while started, not paused and the tab is visible.
    const typingLine = document.querySelector('.hero-typing');
    let started = false, userPaused = false;
    const sync = () => {
      const run = started && !userPaused && !document.hidden && !motionMQ.matches && words.length;
      if (run && !typeTimer) startTyping(); else if (!run) stopTyping();
      if (typingLine) typingLine.classList.toggle('is-paused', userPaused);   // the caret stops blinking too
    };
    window.ACCENT_TYPING = {
      start: () => { started = true; sync(); },
      pause: () => { userPaused = true; sync(); },
      resume: () => { userPaused = false; sync(); },
      get paused() { return userPaused; }
    };
    document.addEventListener('visibilitychange', sync);
    if (words.length && motionMQ.matches) typed.textContent = words[0];       // reduced motion: static first word, caret hidden by CSS
    else if (words.length && !MOTION_BY_GSAP) window.ACCENT_TYPING.start();   // no GSAP: start straight away, as before
  }

  /* ---------- Skill bars (values in data-value) ---------- */
  const skillsBox = document.querySelector('.skills');
  if (skillsBox) {
    const bars = [...skillsBox.querySelectorAll('.skill')].map((el, i) => {
      const value = Math.max(0, Math.min(100, parseInt(el.dataset.value, 10) || 0));
      el.style.setProperty('--v', value / 100);
      el.style.setProperty('--i', i);
      el.setAttribute('aria-valuenow', value);
      el.querySelectorAll('.seg').forEach((seg, j) => seg.style.setProperty('--s', i * 2 + j));   // light-up order
      return { value, pct: el.querySelector('.skill-pct'), delay: i * 100 };
    });
    const showFinal = () => {
      skillsBox.classList.add('is-filled');
      bars.forEach(b => { b.pct.textContent = b.value + '%'; });
    };
    if (MOTION_BY_GSAP) {
      // js/animations.js fills the bars and counts the numbers when they come into view
    } else if (motionMQ.matches || !('IntersectionObserver' in window)) {
      showFinal();
    } else {
      bars.forEach(b => { b.pct.textContent = '0%'; });
      const skillsIO = new IntersectionObserver((entries, obs) => {
        if (!entries.some(e => e.isIntersecting)) return;
        obs.disconnect();
        skillsBox.classList.add('is-filled');           // CSS lights the squares one after another
        const t0 = performance.now();
        bars.forEach(b => {                              // numbers count up in step with the bars
          const step = now => {
            const t = Math.min(1, Math.max(0, (now - t0 - b.delay) / 1200));
            b.pct.textContent = Math.round(b.value * (1 - Math.pow(1 - t, 3))) + '%';
            if (t < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.3 });
      skillsIO.observe(skillsBox);
    }
  }

  /* ---------- Project image hover pill (shown by CSS on mouse devices only) ---------- */
  document.querySelectorAll('.work-project').forEach(project => {
    const link = project.querySelector('.work-link');
    if (!link) return;
    project.querySelectorAll('.work-frame').forEach(frame => {
      const pill = document.createElement('a');
      pill.className = 'frame-pill';
      pill.href = link.getAttribute('href');      // same target as the project's "VIEW PROJECT" link
      pill.tabIndex = -1;                         // duplicate of "VIEW PROJECT", so keep it out of the tab order
      pill.setAttribute('aria-hidden', 'true');
      pill.innerHTML = '[ open project <span>&#8599;</span> ]';
      frame.appendChild(pill);
    });
  });

  /* Images that finished loading before this script ran */
  document.querySelectorAll('.about-media img, .team-photo img, .work-frame img').forEach(img => {
    if (img.complete && img.naturalWidth > 0) window.markImgLoaded(img);
  });

  /* ===== DEMO COLOR PICKER – delete this block before going live ===== */
  const picker = document.getElementById('demoPicker');
  if (picker) {
    const pickerBtn = picker.querySelector('.demo-picker-btn');
    const swatches = picker.querySelectorAll('.demo-swatch');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const currentAccent = () => getComputedStyle(root).getPropertyValue('--accent').trim().toLowerCase();
    const markSwatch = hex => swatches.forEach(sw => sw.setAttribute('aria-pressed', String(sw.dataset.color.toLowerCase() === hex)));
    const setPickerOpen = open => {
      picker.classList.toggle('is-open', open);
      pickerBtn.setAttribute('aria-expanded', String(open));
    };
    pickerBtn.addEventListener('click', () => setPickerOpen(!picker.classList.contains('is-open')));
    swatches.forEach(sw => sw.addEventListener('click', () => {
      const color = sw.dataset.color;
      root.style.setProperty('--accent', color);
      if (themeMeta) themeMeta.setAttribute('content', color);
      markSwatch(color.toLowerCase());
      try { localStorage.setItem('demo-accent', color); } catch (e) {}
    }));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && picker.classList.contains('is-open')) { setPickerOpen(false); pickerBtn.focus(); }
    });
    document.addEventListener('click', e => { if (!picker.contains(e.target)) setPickerOpen(false); });
    markSwatch(currentAccent());
    if (themeMeta) themeMeta.setAttribute('content', currentAccent());
  }
  /* ===== END DEMO COLOR PICKER ===== */

  /* ---------- Video modal: the explainer film (native <video>; files in js/data.js videoSrc / videoPoster) ----------
     The visitor clicked to open it, so it starts WITH sound; if the browser blocks that, it starts muted and shows
     "Tap for sound". Closing pauses and rewinds. "Read the text" shows the film's on-screen words. */
  const modal = document.getElementById('videoModal');
  const openBtn = document.getElementById('videoOpen');
  const closeBtn = document.getElementById('videoClose');
  const video = document.getElementById('introVideo');
  const soundBtn = document.getElementById('videoSound');
  const textToggle = document.getElementById('videoTextToggle');
  const textBox = document.getElementById('videoText');
  if (DATA.videoSrc && video) {
    const source = video.querySelector('source');
    if (source && source.getAttribute('src') !== DATA.videoSrc) { source.src = DATA.videoSrc; video.load(); }
  }
  if (DATA.videoPoster && video) video.poster = DATA.videoPoster;
  const cardImg = openBtn && openBtn.querySelector('img');      // the About Me card shows the same poster
  if (DATA.videoPoster && cardImg && cardImg.getAttribute('src') !== DATA.videoPoster) cardImg.src = DATA.videoPoster;

  function openVideo(e) {
    e.preventDefault();
    modal.inert = false;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setPageInert(modal, true);                  // the rest of the page can't be reached while the video is open
    body.style.overflow = 'hidden';
    closeBtn.focus();
    soundBtn.hidden = true;
    video.muted = false;
    const playing = video.play();
    if (playing && playing.catch) playing.catch(() => {           // sound blocked: play muted and offer the sound
      video.muted = true;
      soundBtn.hidden = false;
      video.play().catch(() => {});
    });
  }
  function closeVideo() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.inert = true;
    setPageInert(modal, false);
    video.pause();                   // closing pauses and rewinds
    try { video.currentTime = 0; } catch (err) {}
    soundBtn.hidden = true;
    body.style.overflow = '';
    openBtn.focus();
  }
  soundBtn.addEventListener('click', () => {
    video.muted = false;
    soundBtn.hidden = true;
    video.play().catch(() => {});
    video.focus();
  });
  video.addEventListener('volumechange', () => { if (!video.muted) soundBtn.hidden = true; });   // unmuted from the controls
  textToggle.addEventListener('click', () => {
    const open = textToggle.getAttribute('aria-expanded') !== 'true';
    textToggle.setAttribute('aria-expanded', String(open));
    textToggle.textContent = open ? 'Hide the text' : 'Read the text';
    textBox.hidden = !open;
  });
  // Tab past the last control lands on this guard: send it back to the close button
  const guard = modal.querySelector('.focus-guard');
  if (guard) guard.addEventListener('focus', () => closeBtn.focus());
  openBtn.addEventListener('click', openVideo);
  closeBtn.addEventListener('click', closeVideo);
  modal.addEventListener('click', e => { if (e.target === modal) closeVideo(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeVideo();
    else if (modal.classList.contains('is-open')) trapTab(modal, e);   // Tab / Shift+Tab stay inside the pop-up
  });

  /* ---------- Hero slider ---------- */
  const slides = document.querySelectorAll('.hero-slide');

  // Load each slide's photo: the local file (data-src), else the Unsplash fallback at a width that suits the screen.
  // Slide 1 loads at once; slides 2–3 only after the page's load event. A slide is never shown before it has loaded.
  const heroWidth = () => { const need = window.innerWidth * (window.devicePixelRatio || 1); return need <= 800 ? 800 : need <= 1200 ? 1200 : 1920; };
  const slideReady = [];
  const loadSlide = (slide, i) => new Promise(resolve => {
    const local = slide.dataset.src;
    const fallback = slide.dataset.fallback ? unsplashW(slide.dataset.fallback, heroWidth()) : '';
    const setBg = url => { slide.style.backgroundImage = "url('" + url + "')"; resolve(true); };
    const tryFallback = () => {
      if (!fallback) return resolve(false);
      const fb = new Image();
      fb.onload = () => setBg(fallback);
      fb.onerror = () => resolve(false);   // both failed: the grey .hero background stays, and the slide is skipped
      fb.src = fallback;
    };
    if (!local) return tryFallback();
    const im = new Image();
    im.onload = () => setBg(local);
    im.onerror = tryFallback;
    im.src = local;
  });
  let resolveLater;
  const later = new Promise(r => { resolveLater = r; });
  if (document.readyState === 'complete') resolveLater(); else window.addEventListener('load', resolveLater);
  slides.forEach((slide, i) => { slideReady[i] = i === 0 ? loadSlide(slide, 0) : later.then(() => loadSlide(slide, i)); });
  // ready(i): a promise for each slide's photo (true = loaded); the slideshow never shows one early
  window.ACCENT_HERO = { ready: i => slideReady[i] || Promise.resolve(false), count: slides.length };
  // The slideshow itself (cross-fade, timer, photo buttons, pause / play, swipe, arrow keys) is js/animations.js.
  // Without it (GSAP blocked, reduced motion in old browsers) the first photo simply stays.
})();
