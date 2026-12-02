/* Via Primaterra — shared script (no dependencies).
   All language-specific strings are read from data-* attributes in the HTML,
   so this one file serves the EN, FR, AR and ES pages. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: opaque on scroll ---------- */
  var header = doc.querySelector('.site-header');
  var alwaysSolid = doc.body.classList.contains('page-solid-header');
  function updateHeader() {
    if (!header) return;
    header.classList.toggle('is-solid', alwaysSolid || window.scrollY > 24);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ---------- Mobile menu ---------- */
  var burger = doc.querySelector('.burger');
  var panel = doc.getElementById('menu-panel');

  function focusables() {
    return Array.prototype.slice.call(panel.querySelectorAll('a[href], button:not([disabled])'));
  }
  function openMenu() {
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', burger.getAttribute('data-label-close'));
    panel.classList.add('is-open');
    panel.removeAttribute('inert');
    panel.setAttribute('aria-hidden', 'false');
    header.classList.add('menu-open');
    doc.body.classList.add('no-scroll');
    var first = focusables()[0];
    if (first) first.focus();
  }
  function closeMenu(returnFocus) {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', burger.getAttribute('data-label-open'));
    panel.classList.remove('is-open');
    panel.setAttribute('inert', '');
    panel.setAttribute('aria-hidden', 'true');
    header.classList.remove('menu-open');
    doc.body.classList.remove('no-scroll');
    if (returnFocus) burger.focus();
  }
  if (burger && panel) {
    burger.addEventListener('click', function () {
      if (burger.getAttribute('aria-expanded') === 'true') closeMenu(true); else openMenu();
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (burger.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') { closeMenu(true); return; }
      if (e.key === 'Tab') {
        /* keep focus inside burger + panel */
        var items = [burger].concat(focusables());
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1200 && burger.getAttribute('aria-expanded') === 'true') closeMenu(false);
    });
  }

  /* ---------- Language switch keeps the current section ---------- */
  doc.querySelectorAll('[data-lang-link]').forEach(function (a) {
    a.addEventListener('click', function () {
      var hash = window.location.hash;
      if (hash && /^#[a-z-]+$/.test(hash)) a.setAttribute('href', a.getAttribute('href').split('#')[0] + hash);
    });
  });

  /* ---------- Headings split into words (not for Arabic script) ---------- */
  var splitEls = [];
  if (!reduceMotion && root.lang !== 'ar') {
    doc.querySelectorAll('.hero h1, .h2, .photo-band blockquote').forEach(function (el) {
      if (el.children.length) return;
      var label = el.textContent.trim().replace(/\s+/g, ' ');
      var words = label.split(' ');
      el.setAttribute('aria-label', label);
      el.textContent = '';
      words.forEach(function (word, i) {
        var outer = doc.createElement('span');
        var inner = doc.createElement('span');
        outer.className = 'w';
        outer.setAttribute('aria-hidden', 'true');
        inner.textContent = word;
        inner.style.setProperty('--wi', i);
        outer.appendChild(inner);
        el.appendChild(outer);
        if (i < words.length - 1) el.appendChild(doc.createTextNode(' '));
      });
      el.classList.add('split');
      splitEls.push(el);
    });
  }

  /* ---------- Images: curtain reveal ---------- */
  var imgEls = [];
  doc.querySelectorAll('.approach-figure img, .prep-figure img, .sector-media img').forEach(function (img) {
    var wrap = img.parentNode;
    if (wrap.children.length > 1) {
      wrap = doc.createElement('div');
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);
    }
    wrap.classList.add('img-reveal');
    imgEls.push(wrap);
  });

  /* ---------- Lists: staggered items ---------- */
  var staggerEls = [];
  doc.querySelectorAll('.scope-list, .deliverables ul, .partners-list, .brief-list, .timeline, .contact-details').forEach(function (list) {
    list.classList.add('stagger');
    Array.prototype.forEach.call(list.children, function (item, i) { item.style.setProperty('--si', i); });
    staggerEls.push(list);
  });

  /* ---------- Reveal + route drawing on scroll ---------- */
  var revealEls = doc.querySelectorAll('[data-reveal]');
  var drawEls = doc.querySelectorAll('[data-draw]');
  function show(el) {
    if (el.classList.contains('split')) el.classList.add('is-split-in');
    if (el.classList.contains('stagger')) el.classList.add('is-in');
    if (el.hasAttribute('data-draw')) el.classList.add('is-drawn');
    if (el.hasAttribute('data-reveal') || el.classList.contains('img-reveal')) el.classList.add('is-visible');
  }
  var watched = Array.prototype.slice.call(revealEls)
    .concat(Array.prototype.slice.call(drawEls), splitEls, imgEls, staggerEls);

  if (reduceMotion || !('IntersectionObserver' in window)) {
    watched.forEach(show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    watched.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Scroll effects: progress, header, gentle parallax ---------- */
  var bar = null;
  if (header) {
    bar = doc.createElement('span');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    header.appendChild(bar);
    header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  }
  var parallax = [];
  if (!reduceMotion) {
    var heroImg = doc.querySelector('.hero-media img');
    if (heroImg) parallax.push({ el: heroImg, hero: true });
    doc.querySelectorAll('.photo-band img').forEach(function (img) { parallax.push({ el: img, hero: false }); });
  }
  var lastY = window.scrollY;
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;
    var max = doc.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
    if (header && !header.classList.contains('menu-open')) {
      if (y > 480 && y > lastY + 4) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y <= 480) header.classList.remove('is-hidden');
    }
    lastY = y;
    parallax.forEach(function (p) {
      if (p.hero) {
        if (y < vh * 1.3) p.el.style.transform = 'translate3d(0,' + (y * 0.3).toFixed(1) + 'px,0) scale(1.12)';
        return;
      }
      var r = p.el.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var off = (r.top + r.height / 2 - vh / 2) * -0.06;
      p.el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0) scale(1.15)';
    });
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(frame); }
  }, { passive: true });
  frame();

  /* ---------- Active nav link ---------- */
  var navLinks = doc.querySelectorAll('.nav-list a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = byId[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove('is-active'); l.removeAttribute('aria-current'); });
          link.classList.add('is-active');
          link.setAttribute('aria-current', 'location');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var s = doc.getElementById(id);
      if (s) spy.observe(s);
    });
  }

  /* ---------- Contact form: mailto + WhatsApp, no backend ---------- */
  var form = doc.getElementById('contact-form');
  if (form) {
    form.setAttribute('novalidate', '');
    var status = form.querySelector('.form-status');
    var fields = Array.prototype.slice.call(form.querySelectorAll('input, select, textarea'));
    var EMAIL = 'info@viaprimaterra.com';
    var WHATSAPP = '971545720696';

    function setError(field, message) {
      var wrap = field.closest('.field');
      var out = wrap && wrap.querySelector('.field-error');
      if (wrap) wrap.classList.toggle('has-error', !!message);
      if (out) out.textContent = message || '';
      if (message) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
    }
    function checkField(field) {
      var v = field.validity;
      if (v.valueMissing) { setError(field, form.getAttribute('data-msg-required')); return false; }
      if (v.typeMismatch || v.patternMismatch) { setError(field, form.getAttribute('data-msg-email')); return false; }
      setError(field, '');
      return true;
    }
    function validate() {
      var firstBad = null;
      fields.forEach(function (f) {
        if (!checkField(f) && !firstBad) firstBad = f;
      });
      if (firstBad) firstBad.focus();
      return !firstBad;
    }
    fields.forEach(function (f) {
      f.addEventListener('blur', function () { if (f.value) checkField(f); });
      f.addEventListener('input', function () {
        if (f.closest('.field').classList.contains('has-error')) checkField(f);
      });
    });

    function valueOf(field) {
      if (field.tagName === 'SELECT') {
        return field.value ? field.options[field.selectedIndex].text : '';
      }
      return field.value.trim();
    }
    function compose() {
      var lines = [];
      var message = '';
      fields.forEach(function (f) {
        var val = valueOf(f);
        if (!val || f.name.charAt(0) === '_') return;
        if (f.name === 'message') { message = val; return; }
        lines.push(f.getAttribute('data-label') + ': ' + val);
      });
      var body = lines.join('\n');
      if (message) body += '\n\n' + form.querySelector('[name="message"]').getAttribute('data-label') + ':\n' + message;
      var lookingFor = valueOf(form.querySelector('[name="looking_for"]'));
      var product = valueOf(form.querySelector('[name="product"]'));
      var subject = form.getAttribute('data-subject') + (lookingFor ? ' — ' + lookingFor : '') + (product ? ' — ' + product : '');
      return { subject: subject, body: body };
    }

    /* Direct sending through FormSubmit (no backend on this site) */
    var ENDPOINT = 'https://formsubmit.co/ajax/' + EMAIL;
    var submitBtn = form.querySelector('[type="submit"]');
    var honey = form.querySelector('[name="_honey"]');
    function setStatus(msg, isError) {
      if (!status) return;
      status.textContent = msg || '';
      status.classList.toggle('is-error', !!isError);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) return;
      if (honey && honey.value) return;
      var m = compose();
      var payload = { _subject: m.subject, _template: 'table', _captcha: 'false' };
      fields.forEach(function (f) {
        var val = valueOf(f);
        if (val && f.name.charAt(0) !== '_') payload[f.getAttribute('data-label') || f.name] = val;
      });
      var replyTo = form.querySelector('[name="email"]');
      if (replyTo) payload._replyto = replyTo.value.trim();
      if (submitBtn) submitBtn.disabled = true;
      setStatus(form.getAttribute('data-msg-sending'));
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || r.status);
        });
      }).then(function () {
        form.reset();
        setStatus(form.getAttribute('data-msg-sent'));
      }).catch(function () {
        setStatus(form.getAttribute('data-msg-error'), true);
      }).then(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    var waBtn = form.querySelector('[data-whatsapp]');
    if (waBtn) {
      waBtn.addEventListener('click', function () {
        if (!validate()) return;
        var m = compose();
        var text = m.subject + '\n\n' + m.body;
        window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
        if (status) status.textContent = form.getAttribute('data-msg-whatsapp');
      });
    }
  }
})();
