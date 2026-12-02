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

  /* ---------- Reveal + route drawing on scroll ---------- */
  var revealEls = doc.querySelectorAll('[data-reveal]');
  var drawEls = doc.querySelectorAll('[data-draw]');
  function show(el) { el.classList.add(el.hasAttribute('data-draw') ? 'is-drawn' : 'is-visible'); }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(show);
    drawEls.forEach(show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
    drawEls.forEach(function (el) { io.observe(el); });
  }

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
        if (!val) return;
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

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) return;
      var m = compose();
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(m.subject) + '&body=' + encodeURIComponent(m.body);
      if (status) status.textContent = form.getAttribute('data-msg-mail');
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
