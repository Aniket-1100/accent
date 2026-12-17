/* =====================================================================
   ACCENT trainee portfolio: DYNAMIC FEATURES
   =====================================================================
   The content these tools show comes from js/data.js (profile, projects); edit it there.
   Every tool checks that its element exists. Motion is optional: js/animations.js reveals
   content added later (window.ACCENT_MOTION) when it is running and motion is allowed.

   TOOLS
   - AVAILABILITY BADGE .............. hero (above the name) + footer "Get In Touch"
   - LOCAL TIME ...................... contact intro ("It's 10:05 AM in Sangrur right now")
   - COPY EMAIL ...................... footer, next to the email (+ "Copied!" toast)
   - CONTACT FORM EXTRAS ............. saved draft, "Prefer email?" link (the Reason select is in the HTML)
   - PROJECT TECH TAGS + LINKS ....... "Built with" chips, "View live ↗", "Code on GitHub ↗"
   - LATEST ON GITHUB ................ 3 latest public repos (only when profile.githubUsername is set)
   - FLOATING WHATSAPP BUTTON ........ bottom-right, above back-to-top ("Say hi" on hover)
   - PIXEL RAIL ...................... desktop: one square per section at the right edge (current / passed)

   DEBUG: add ?now=2026-12-16T19:30 to the page address to pretend it is that time in the
   trainee's city (Asia/Kolkata). It drives the local-time line.
   ===================================================================== */

(function () {
  var root = document.documentElement;
  var DATA = window.ACCENT_DATA || {};
  var P = DATA.profile || {};
  var U = window.ACCENT_UTIL || {};
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var esc = U.esc || function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var isSet = U.isSet || function (url) { return !!url && url !== '#'; };
  var params = new URLSearchParams(location.search);
  var firstName = P.firstName || 'Simran';
  var city = String(P.location || 'Sangrur').split(',')[0].trim();

  /* =====================================================================
     AVAILABILITY BADGE (profile.availability)
     "● Available for internships & junior roles" (green dot, soft pulse) or "● Currently not available" (grey)
     ===================================================================== */
  var availability = P.availability || null;
  if (availability) {
    var badgeHtml = function (extra) {
      var open = availability.open !== false;
      return '<p class="availability' + (open ? ' is-open' : ' is-closed') + (extra ? ' ' + extra : '') + '">' +
        '<span class="availability-dot" aria-hidden="true"></span>' +
        esc(open ? (availability.text || 'Available for work') : 'Currently not available') + '</p>';
    };
    var heroTitle = $('.hero-content .hero-title');
    if (heroTitle) heroTitle.insertAdjacentHTML('beforebegin', badgeHtml('availability--hero'));
    var footerHeading = $('.footer-col--contact .footer-heading');
    if (footerHeading) footerHeading.insertAdjacentHTML('afterend', badgeHtml('availability--footer'));
  }

  /* =====================================================================
     LOCAL TIME in the contact intro (Asia/Kolkata, every minute; ?now= override)
     ===================================================================== */
  var intro = $('.contact-intro');
  if (intro) {
    var loadedAt = Date.now();
    var nowOverride = (function () {
      var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(params.get('now') || '');
      return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
    })();
    var localTime = function () {
      var h, m;
      if (nowOverride !== null) {
        var d = new Date(nowOverride + (Date.now() - loadedAt));    // the override keeps ticking
        h = d.getUTCHours(); m = d.getUTCMinutes();
      } else {
        var parts = {};
        new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })
          .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
        h = +parts.hour % 24; m = +parts.minute;
      }
      return (h % 12 === 0 ? 12 : h % 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM');
    };
    var line = document.createElement('span');
    line.className = 'contact-time';
    intro.appendChild(document.createTextNode(' '));
    intro.appendChild(line);
    var renderTime = function () { line.textContent = 'It’s ' + localTime() + ' in ' + city + ' right now.'; };
    renderTime();
    setTimeout(function () { renderTime(); setInterval(renderTime, 60000); }, 60000 - (Date.now() % 60000) + 50);
  }

  /* =====================================================================
     TOAST (small "Copied!" message, read out politely)
     ===================================================================== */
  var toast = null, toastTimer = null;
  var showToast = function (text) {
    if (!toast) {
      toast = document.createElement('p');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-shown'); }, 2000);
  };

  /* =====================================================================
     COPY EMAIL (footer, next to the email address)
     ===================================================================== */
  var emailLink = $('.footer-contact a[data-p="email"]');
  if (emailLink && P.email) {
    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-email';
    copyBtn.setAttribute('aria-label', 'Copy email address');
    copyBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
    emailLink.after(copyBtn);
    var fallbackCopy = function () {
      // Older browsers: select the address and use the copy command
      var range = document.createRange();
      range.selectNodeContents(emailLink);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      if (ok) sel.removeAllRanges();
      return ok;
    };
    copyBtn.addEventListener('click', function () {
      var done = function () { showToast('Copied!'); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(P.email).then(done, function () { if (fallbackCopy()) done(); else showToast('Select the address to copy it'); });
      } else if (fallbackCopy()) {
        done();
      } else {
        showToast('Select the address to copy it');
      }
    });
  }

  /* =====================================================================
     CONTACT FORM EXTRAS: saved draft (localStorage) + "Prefer email?" (mailto with the same text)
     ===================================================================== */
  var form = $('#contactForm');
  if (form) {
    var DRAFT_KEY = 'accent-contact-draft';
    var fields = ['first', 'last', 'email', 'reason', 'message'];
    var storage = null;
    try { storage = window.localStorage; storage.getItem(DRAFT_KEY); } catch (e) { storage = null; }
    if (storage) {
      try {
        var draft = JSON.parse(storage.getItem(DRAFT_KEY) || 'null');
        if (draft) fields.forEach(function (n) { if (form.elements[n] && draft[n] && !form.elements[n].value) form.elements[n].value = draft[n]; });
      } catch (e) {}
      var saveTimer = null;
      var saveDraft = function () {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          var d = {}, any = false;
          fields.forEach(function (n) { if (form.elements[n]) { d[n] = form.elements[n].value; if (n !== 'reason') any = any || !!d[n].trim(); } });
          try { if (any) storage.setItem(DRAFT_KEY, JSON.stringify(d)); else storage.removeItem(DRAFT_KEY); } catch (e) {}
        }, 300);
      };
      form.addEventListener('input', saveDraft);
      form.addEventListener('change', saveDraft);
      form.addEventListener('accent:sent', function () {
        clearTimeout(saveTimer);
        try { storage.removeItem(DRAFT_KEY); } catch (e) {}
      });
    }
    var emailAlt = $('.form-email-link', form);
    if (emailAlt && P.email) {
      var updateMailto = function () {
        var text = window.ACCENT_FORM ? window.ACCENT_FORM.buildMessage() : '';
        emailAlt.href = 'mailto:' + P.email + '?subject=' + encodeURIComponent('Website enquiry') + '&body=' + encodeURIComponent(text);
      };
      updateMailto();
      form.addEventListener('input', updateMailto);
      form.addEventListener('change', updateMailto);
      emailAlt.addEventListener('click', updateMailto);
    }
  }

  /* =====================================================================
     PROJECT TECH TAGS + LINKS (data.js projects[].tech, liveUrl, repoUrl)
     ===================================================================== */
  (DATA.projects || []).forEach(function (p, i) {
    var project = $('.work-project[data-project="' + i + '"]');
    if (!project) return;
    var role = $('.work-role', project);
    if (role && p.tech && p.tech.length) {
      role.innerHTML = '<strong>Built with:</strong>';
      role.insertAdjacentHTML('afterend', '<ul class="tech-tags" aria-label="Built with">' +
        p.tech.map(function (t) { return '<li class="tech-tag">' + esc(t) + '</li>'; }).join('') + '</ul>');
      role.classList.add('has-tags');
    }
    var links = [];
    if (isSet(p.liveUrl)) links.push('<a class="project-extra-link" href="' + esc(p.liveUrl) + '" target="_blank" rel="noopener noreferrer">View live <span aria-hidden="true">&#8599;</span><span class="sr-only"> (opens in a new tab)</span></a>');
    if (isSet(p.repoUrl)) links.push('<a class="project-extra-link" href="' + esc(p.repoUrl) + '" target="_blank" rel="noopener noreferrer">Code on GitHub <span aria-hidden="true">&#8599;</span><span class="sr-only"> (opens in a new tab)</span></a>');
    var viewLink = $('.work-link', project);
    if (links.length && viewLink) viewLink.insertAdjacentHTML('afterend', '<p class="project-extra">' + links.join('') + '</p>');
  });

  /* =====================================================================
     LATEST ON GITHUB (profile.githubUsername): 3 most recently updated public repos.
     Cached for the visit (sessionStorage). Skeleton while loading. Empty username or a failed
     request: the whole block stays hidden (no error shown).
     ===================================================================== */
  var gh = (P.githubUsername || '').trim();
  var workWrap = $('.work .container');
  if (gh && workWrap && window.fetch) {
    var block = document.createElement('div');
    block.className = 'github-block';
    block.setAttribute('aria-labelledby', 'githubTitle');
    block.innerHTML = '<h3 class="github-title" id="githubTitle">Latest on GitHub</h3>' +
      '<div class="github-grid" aria-busy="true">' + [0, 1, 2].map(function () {
        return '<div class="github-card is-skeleton" aria-hidden="true"><span class="sk sk-title"></span><span class="sk"></span><span class="sk sk-short"></span></div>';
      }).join('') + '</div>';
    workWrap.appendChild(block);
    var grid = $('.github-grid', block);
    var CACHE_KEY = 'accent-github-' + gh.toLowerCase();
    var render = function (repos) {
      if (!repos || !repos.length) { block.remove(); return; }
      var fmtDate = function (iso) { try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
      grid.innerHTML = repos.slice(0, 3).map(function (r) {
        return '<article class="github-card">' +
          '<h4 class="github-name"><a href="' + esc(r.html_url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.name) + '<span class="sr-only"> (opens in a new tab)</span></a></h4>' +
          '<p class="github-desc">' + esc(r.description || 'No description yet.') + '</p>' +
          '<p class="github-meta">' +
            (r.language ? '<span>' + esc(r.language) + '</span>' : '') +
            '<span aria-label="' + (r.stargazers_count || 0) + ' stars">&#9733; ' + (r.stargazers_count || 0) + '</span>' +
            '<span>Updated ' + esc(fmtDate(r.pushed_at || r.updated_at)) + '</span>' +
          '</p>' +
        '</article>';
      }).join('');
      grid.removeAttribute('aria-busy');
      if (window.ACCENT_MOTION && window.ACCENT_MOTION.enabled) {
        grid.setAttribute('data-reveal', 'stagger');
        window.ACCENT_MOTION.reveal(block);
      }
    };
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
    if (cached) {
      render(cached);
    } else {
      fetch('https://api.github.com/users/' + encodeURIComponent(gh) + '/repos?sort=updated&per_page=3', { headers: { Accept: 'application/vnd.github+json' } })
        .then(function (res) { if (!res.ok) throw new Error('GitHub ' + res.status); return res.json(); })
        .then(function (repos) {
          var slim = (Array.isArray(repos) ? repos : []).map(function (r) {
            return { name: r.name, html_url: r.html_url, description: r.description, language: r.language, stargazers_count: r.stargazers_count, pushed_at: r.pushed_at, updated_at: r.updated_at };
          });
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(slim)); } catch (e) {}
          render(slim);
        })
        .catch(function () { block.remove(); });   // no username match, rate limit or offline: hide the block
    }
  }

  /* =====================================================================
     FLOATING WHATSAPP BUTTON (bottom-right, above back-to-top; after 300px of scrolling)
     Lifts out of the way when it would cover the contact form's Send button.
     ===================================================================== */
  if (P.whatsapp) {
    var wa = document.createElement('a');
    wa.className = 'wa-float';
    wa.href = 'https://wa.me/' + P.whatsapp + '?text=' + encodeURIComponent('Hi ' + firstName + ', I saw your portfolio and…');
    wa.target = '_blank';
    wa.rel = 'noopener noreferrer';
    wa.setAttribute('aria-label', 'Chat with ' + firstName + ' on WhatsApp');
    wa.innerHTML = '<span class="wa-label" aria-hidden="true">Say hi</span><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75A12.95 12.95 0 0 0 16.04 29C23.2 29 29 23.18 29 16S23.2 3 16.04 3zm0 23.8c-2.04 0-4.03-.55-5.77-1.58l-.41-.25-3.96 1.04 1.06-3.86-.27-.4A10.73 10.73 0 0 1 5.24 16c0-5.95 4.85-10.8 10.8-10.8 5.94 0 10.77 4.85 10.77 10.8 0 5.95-4.83 10.8-10.77 10.8zm5.92-8.08c-.32-.16-1.92-.95-2.22-1.06-.3-.11-.51-.16-.73.16-.22.32-.84 1.06-1.03 1.27-.19.22-.38.24-.7.08-.32-.16-1.37-.5-2.6-1.6-.96-.86-1.61-1.92-1.8-2.24-.19-.32-.02-.5.14-.66.15-.14.32-.38.49-.57.16-.19.21-.32.32-.54.11-.22.05-.4-.03-.57-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.57.08-.86.4-.3.32-1.13 1.1-1.13 2.7 0 1.59 1.16 3.13 1.32 3.35.16.22 2.28 3.48 5.52 4.88.77.33 1.37.53 1.84.68.77.25 1.48.21 2.03.13.62-.09 1.92-.78 2.19-1.54.27-.76.27-1.41.19-1.54-.08-.14-.3-.22-.62-.38z"/></svg>';
    var backToTop = $('#backToTop');
    if (backToTop) backToTop.before(wa); else document.body.appendChild(wa);
    var send = $('.btn-send');
    var ticking = false;
    var update = function () {
      ticking = false;
      wa.classList.toggle('is-shown', window.scrollY > 300);
      // Lift it while it would sit on top of the Send button
      var lift = 0;
      if (send) {
        // The button's resting place comes from its CSS (not its on-screen box, which moves while it lifts)
        // and the Send button's layout position (ignores its entrance animation, so the result is where it ends up)
        var s = send.getBoundingClientRect(), w = wa.getBoundingClientRect(), y = 0;
        for (var el = send; el; el = el.offsetParent) y += el.offsetTop;
        s = { left: s.left, right: s.right, top: y - window.scrollY, bottom: y - window.scrollY + send.offsetHeight };
        var restBottom = window.innerHeight - (parseFloat(getComputedStyle(wa).bottom) || 0);
        var restTop = restBottom - wa.offsetHeight;
        if (s.right > w.left - 8 && s.left < w.right + 8 && s.bottom > restTop - 8 && s.top < restBottom + 8) lift = Math.round(restBottom - s.top + 12);
      }
      wa.style.setProperty('--lift', lift + 'px');
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* =====================================================================
     PIXEL RAIL (desktop, 992px and wider): one square per section, fixed at the right edge.
     The current section's square is filled with the accent colour, passed ones at 40%. Each square is a
     button that scrolls to its section; its name shows on hover / focus.
     ===================================================================== */
  var railSections = [
    ['Home', '.hero'], ['About', '#about'], ['Training', '#team'], ['Skills', '#services, #terminal'],
    ['Projects', '#work'], ['Feedback', '#testimonials'], ['Contact', '#contact, #footer']
  ].map(function (s) { return { name: s[0], els: $$(s[1]) }; }).filter(function (s) { return s.els.length; });
  if (railSections.length && 'IntersectionObserver' in window && window.matchMedia('(min-width: 992px)').matches) {
    var rail = document.createElement('nav');
    rail.className = 'pixel-rail';
    rail.setAttribute('aria-label', 'Page sections');
    rail.innerHTML = '<ul>' + railSections.map(function (s, i) {
      return '<li><button type="button" class="rail-btn"><span class="rail-square" aria-hidden="true"></span><span class="rail-label">' + esc(s.name) + '</span></button></li>';
    }).join('') + '</ul>';
    document.body.appendChild(rail);
    var railBtns = $$('.rail-btn', rail);
    var setRail = function (cur) {
      railBtns.forEach(function (b, i) {
        b.classList.toggle('is-current', i === cur);
        b.classList.toggle('is-passed', i < cur);
        if (i === cur) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
      });
    };
    railBtns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        var el = railSections[i].els[0];
        var hash = el.id ? '#' + el.id : '#top';
        if (!(U.scrollToHash && U.scrollToHash(hash))) el.scrollIntoView();
      });
    });
    // The section crossing the middle of the screen is the current one
    var railIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        railSections.forEach(function (s, i) { if (s.els.indexOf(en.target) >= 0) setRail(i); });
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    railSections.forEach(function (s) { s.els.forEach(function (el) { railIO.observe(el); }); });
    setRail(0);
  }
})();
