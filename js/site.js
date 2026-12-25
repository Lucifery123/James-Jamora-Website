(function () {
  var stage = document.getElementById('stage');
  var menuBtn = document.getElementById('menu-btn');
  var menu = document.getElementById('mobile-menu');

  // Device preview switcher
  document.querySelectorAll('[data-device-btn]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = btn.getAttribute('data-device-btn');
      stage.setAttribute('data-device', d);
      document.querySelectorAll('[data-device-btn]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
    });
  });

  // Mobile menu: open, and close after picking a link
  menuBtn.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      menu.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Case-study modals
  var lastFocus = null;
  function openModal(id) {
    var m = document.getElementById('modal-' + id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.classList.add('open');
    var c = m.querySelector('[data-modal-close]');
    if (c) c.focus();
  }
  function closeModals() {
    document.querySelectorAll('.modal.open').forEach(function (m) { m.classList.remove('open'); });
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('[data-modal-open]').forEach(function (b) {
    b.addEventListener('click', function () { openModal(b.getAttribute('data-modal-open')); });
  });
  document.querySelectorAll('[data-modal-close]').forEach(function (b) {
    b.addEventListener('click', closeModals);
  });
  document.querySelectorAll('.modal').forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m) closeModals(); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModals(); });
  // Sample thumbnails: load the full design into the viewer, then open it
  document.querySelectorAll('[data-sample-src]').forEach(function (t) {
    t.addEventListener('click', function () {
      var full = document.getElementById('sample-full');
      full.src = t.getAttribute('data-sample-src');
      full.alt = t.getAttribute('data-sample-alt');
      document.getElementById('sample-title').textContent = t.getAttribute('data-sample-alt');
      openModal('sample');
    });
  });

  // Show or hide the contact form
  var emailBtn = document.querySelector('[data-email-toggle]');
  var emailPanel = document.getElementById('email-panel');
  if (emailBtn && emailPanel) {
    emailBtn.addEventListener('click', function () {
      var show = emailPanel.hidden;
      emailPanel.hidden = !show;
      emailBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
      if (show) { var firstField = emailPanel.querySelector('input'); if (firstField) firstField.focus(); }
    });
  }
  // Motion: scroll reveal both ways, hero intro, button ripple, nav magnet
  (function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduce) return;

    // Rows, cards, headings and the hero animate in when they enter the view, and out again when they leave
    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('js-reveal');
      var dirs = ['r-up', 'r-left', 'r-right', 'r-zoom'];
      var targets = document.querySelectorAll('.section-head, .grid > *, .cta-panel > *, .tools > *, .hero-copy > *, .hero-portrait');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle('is-in', entry.isIntersecting);
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
      targets.forEach(function (el, i) {
        var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
        var dir = el.matches('.section-head, .hero h1') ? 'r-text' : dirs[(idx + i) % dirs.length];
        el.classList.add('reveal', dir);
        el.style.setProperty('--d', (Math.min(idx, 4) * 0.1) + 's');
        io.observe(el);
      });
    }

    // Button ripple from the click point
    document.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointerdown', function (e) {
        var r = b.getBoundingClientRect();
        var s = document.createElement('span');
        s.className = 'ripple';
        s.style.left = (e.clientX - r.left) + 'px';
        s.style.top = (e.clientY - r.top) + 'px';
        b.appendChild(s);
        setTimeout(function () { s.remove(); }, 700);
      });
    });

    // Nav links lean toward the cursor as it approaches
    var navLinks = document.querySelectorAll('.nav-links a');
    if (fine && navLinks.length) {
      var RANGE = 120;
      document.addEventListener('pointermove', function (e) {
        navLinks.forEach(function (a) {
          var r = a.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          var dy = e.clientY - (r.top + r.height / 2);
          var k = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / RANGE);
          a.style.translate = (dx * 0.2 * k).toFixed(1) + 'px ' + (dy * 0.2 * k).toFixed(1) + 'px';
          a.style.scale = (1 + 0.1 * k).toFixed(3);
        });
      });
      document.documentElement.addEventListener('pointerleave', function () {
        navLinks.forEach(function (a) { a.style.translate = ''; a.style.scale = ''; });
      });
    }

    // Hero photo drifts a little to the side with the mouse. Sideways only: the hair touches the top edge.
    var hero = document.querySelector('.hero-stage');
    var photo = hero && hero.querySelector('.hero-portrait > img');
    if (fine && photo) {
      hero.addEventListener('pointermove', function (e) {
        photo.style.translate = ((e.clientX / window.innerWidth - 0.5) * 28).toFixed(1) + 'px 0';
      });
      hero.addEventListener('pointerleave', function () { photo.style.translate = ''; });
    }

    // Main buttons lean toward the cursor while it is on or near them
    if (fine) {
      var magnets = document.querySelectorAll('.btn:not(.btn-block):not(.nav-cta):not(.reveal)');
      var NEAR = 40;
      magnets.forEach(function (b) { b.classList.add('magnet'); });
      document.addEventListener('pointermove', function (e) {
        magnets.forEach(function (b) {
          var r = b.getBoundingClientRect();
          // Measure from the resting place, not from where the lean has moved it
          var at = getComputedStyle(b).translate.split(' ').map(parseFloat);
          var dx = e.clientX - (r.left + r.width / 2 - (at[0] || 0));
          var dy = e.clientY - (r.top + r.height / 2 - (at[1] || 0));
          var near = r.width && Math.abs(dx) < r.width / 2 + NEAR && Math.abs(dy) < r.height / 2 + NEAR;
          b.style.translate = near ? (dx * 0.12).toFixed(1) + 'px ' + (dy * 0.2).toFixed(1) + 'px' : '';
        });
      });
      document.documentElement.addEventListener('pointerleave', function () {
        magnets.forEach(function (b) { b.style.translate = ''; });
      });
    }
  })();

  // Mark the menu link of the section now on screen
  var spyLinks = document.querySelectorAll('.nav-links a, .mobile-menu a:not(.btn)');
  var spyIds = ['about', 'services', 'projects', 'contact'];
  var spyTick = false;
  function spy() {
    spyTick = false;
    var now = 'top';
    spyIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) now = id;
    });
    spyLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#' + now) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function queueSpy() { if (!spyTick) { spyTick = true; requestAnimationFrame(spy); } }
  window.addEventListener('scroll', queueSpy, { passive: true });
  window.addEventListener('resize', queueSpy);
  spy();

  // Contact form: send to Google Apps Script, which emails the message
  var contactForm = document.getElementById('email-panel');
  var cfStatus = document.getElementById('cf-status');
  if (contactForm && cfStatus) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!contactForm.reportValidity()) return;
      cfStatus.textContent = 'Sending…';
      var submitBtn = contactForm.querySelector('button[type="submit"]');
      var sent = false;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
        submitBtn.classList.add('is-sending');
      }
      var direct = ' Please email me directly at jamesivanrecover@gmail.com.';
      var errors = {
        invalid: 'Please check your details and try again.',
        limit: 'Too many messages were sent recently.' + direct
      };
      var abort = new AbortController();
      var timer = setTimeout(function () { abort.abort(); }, 20000);
      // The form server accepts only its own four service names (the option values),
      // so the name the visitor picked goes at the top of the message
      var data = new FormData(contactForm);
      var picked = contactForm.elements.service;
      data.set('message', 'Service chosen: ' + picked.options[picked.selectedIndex].text + '\n\n' + data.get('message'));
      // POST keeps the visitor's details out of the web address
      fetch(contactForm.action, {
        method: 'POST',
        body: new URLSearchParams(data),
        credentials: 'omit',
        signal: abort.signal
      }).then(function (res) { return res.json(); }).then(function (res) {
        if (res.ok) {
          sent = true;
          cfStatus.textContent = 'Thanks! Your message was sent. I will get back to you soon.';
          contactForm.reset();
        } else {
          cfStatus.textContent = errors[res.error] || 'The message could not be sent.' + direct;
        }
      }).catch(function () {
        cfStatus.textContent = 'The message could not be sent.' + direct;
      }).finally(function () {
        clearTimeout(timer);
        if (!submitBtn) return;
        function rest() {
          submitBtn.classList.remove('is-sending', 'is-sent');
          submitBtn.textContent = 'Send message';
          submitBtn.disabled = false;
        }
        if (!sent) { rest(); return; }
        // Fill the rest of the bar from where it is now, then show that it was sent
        var now = new DOMMatrix(getComputedStyle(submitBtn, '::before').transform).a;
        submitBtn.style.setProperty('--from', now.toFixed(3));
        submitBtn.classList.replace('is-sending', 'is-sent');
        submitBtn.textContent = 'Sent ✓';
        setTimeout(rest, 2500);
      });
    });
  }
  // Copy buttons next to each email address
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      function show(text) {
        btn.textContent = text;
        setTimeout(function () { btn.textContent = 'Copy'; }, 2000);
      }
      if (!navigator.clipboard) { show('Not copied'); return; }
      navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(
        function () { show('Copied'); },
        function () { show('Not copied'); }
      );
    });
  });
  // Links to an account list (such as the footer icon) also open it
  document.querySelectorAll('a[href^="#connect-"]').forEach(function (a) {
    a.addEventListener('click', function () {
      document.getElementById(a.getAttribute('href').slice(1)).open = true;
    });
  });
})();

(function () {
  var av = document.getElementById('avatar');
  if (!av) return;
  var pupils = av.querySelectorAll('.pupil');
  var MAX = 2.2; // pupil travel inside the eye, in SVG units
  function look(x, y) {
    var r = av.getBoundingClientRect();
    var dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, d / 220) * MAX;
    var ox = (dx / d) * k * (88 / 100), oy = (dy / d) * k * (88 / 100);
    for (var i = 0; i < pupils.length; i++) {
      pupils[i].style.transform = 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px)';
    }
  }
  function reset() { look(-1e6, -1e6); }
  document.addEventListener('pointermove', function (e) { look(e.clientX, e.clientY); });
  document.addEventListener('mouseleave', reset);
  window.addEventListener('blur', reset);
  reset();
})();

  // Slide the black fill of a filter group from the old choice to the new one
  function glide(from, to) {
    if (!from || from === to || !to.animate) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    to.animate([
      { transform: 'translate(' + (a.left - b.left) + 'px, ' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ', ' + a.height / b.height + ')' },
      { transform: 'none' }
    ], { duration: 380, easing: 'cubic-bezier(.3, 1.25, .5, 1)', pseudoElement: '::before' });
  }
  document.querySelectorAll('.svc-filters, .pw-filters').forEach(function (g) { g.classList.add('glides'); });

  // Services filter: show only the chosen service card
  (function () {
    var filters = document.querySelectorAll('.svc-filter');
    var cards = document.querySelectorAll('.svc-card');
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-filter');
        var old = document.querySelector('.svc-filter.is-active');
        filters.forEach(function (f) { var on = f === btn; f.classList.toggle('is-active', on); f.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        glide(old, btn);
        cards.forEach(function (c) { c.hidden = !(key === 'all' || c.getAttribute('data-cat') === key); });
      });
    });
  })();

  // Selected work filter
  (function () {
    var pwFilters = document.querySelectorAll('.pw-filter');
    var pwCards = document.querySelectorAll('.pw-card');
    pwFilters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-pw');
        var old = document.querySelector('.pw-filter.is-active');
        pwFilters.forEach(function (f) { var on = f === btn; f.classList.toggle('is-active', on); f.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        glide(old, btn);
        pwCards.forEach(function (c) { c.hidden = !(key === 'all' || c.getAttribute('data-pw-cat').split(' ').indexOf(key) !== -1); });
      });
    });
  })();

  // Slow, smooth scroll for in-page links (about ~1.1s, ease in-out); instant when reduced motion is on
  (function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function go(targetY) {
      var startY = window.scrollY, dist = targetY - startY, dur = reduce ? 0 : 1100, t0 = null;
      if (dur === 0 || Math.abs(dist) < 2) { window.scrollTo(0, targetY); return; }
      function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min((ts - t0) / dur, 1);
        window.scrollTo(0, startY + dist * ease(k));
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      var targetY;
      if (id === '' || id === 'top') { targetY = 0; }
      else {
        var el = document.getElementById(id);
        if (!el) return;
        var header = document.querySelector('.site-header');
        var offset = header ? header.offsetHeight : 0;
        targetY = el.getBoundingClientRect().top + window.scrollY - offset;
      }
      e.preventDefault();
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      go(Math.max(0, targetY));
    });
  })();
