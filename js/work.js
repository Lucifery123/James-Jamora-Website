// Selected work: pick a clip, step through them, or drag the playhead, and the monitor shows that project.
(function () {
  var ed = document.getElementById('work-editor');
  if (!ed) return;
  var time = ed.querySelector('.ed-time');
  var strip = ed.querySelector('.ed-clips');
  var clips = Array.prototype.slice.call(ed.querySelectorAll('.ed-clip'));
  var panels = Array.prototype.slice.call(ed.querySelectorAll('.ed-panel'));
  var head = ed.querySelector('.ed-head');
  var now = 0;
  ed.classList.add('is-live');

  function place(x) { head.style.setProperty('--x', x + 'px'); }
  // Rest the line between the clip's picture and its name, so it never covers the text
  function centre() {
    var t = time.getBoundingClientRect(), c = clips[now].getBoundingClientRect();
    place(c.left - t.left + 42);
  }
  function show(i, keepHead) {
    now = (i + clips.length) % clips.length;
    clips.forEach(function (c, n) { c.setAttribute('aria-pressed', n === now ? 'true' : 'false'); });
    panels.forEach(function (p, n) { p.classList.toggle('is-on', n === now); });
    if (!keepHead) centre();
    // Phones: keep the chosen clip in view inside the strip, without moving the page
    if (strip.scrollWidth > strip.clientWidth + 1) {
      var c = clips[now];
      strip.scrollTo({ left: c.offsetLeft - strip.offsetLeft - (strip.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
    }
  }

  clips.forEach(function (c, i) {
    c.addEventListener('click', function () { show(i); });
    c.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      show(i + d);
      clips[now].focus();
    });
  });
  ed.querySelectorAll('.ed-step').forEach(function (b) {
    b.addEventListener('click', function () { show(now + Number(b.getAttribute('data-step'))); });
  });

  // Drag the playhead, or press anywhere on the ruler
  function scrub(e) {
    var t = time.getBoundingClientRect(), s = strip.getBoundingClientRect();
    var x = Math.max(s.left + 2, Math.min(s.right - 2, e.clientX));
    place(x - t.left);
    for (var i = 0; i < clips.length; i++) {
      if (x <= clips[i].getBoundingClientRect().right + 1) { if (i !== now) show(i, true); break; }
    }
  }
  [head, ed.querySelector('.ed-ruler')].forEach(function (el) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      ed.classList.add('is-drag');
      scrub(e);
    });
    el.addEventListener('pointermove', function (e) { if (ed.classList.contains('is-drag')) scrub(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) {
      el.addEventListener(n, function () { ed.classList.remove('is-drag'); centre(); });
    });
  });

  // Links from other sections open the right clip before the page scrolls to it
  function open(hash) {
    for (var i = 0; i < panels.length; i++) if ('#' + panels[i].id === hash) { show(i); return; }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) open(a.getAttribute('href'));
  }, true);

  show(0);
  if (location.hash) open(location.hash);
  if ('ResizeObserver' in window) new ResizeObserver(centre).observe(time);
  else window.addEventListener('resize', centre);
})();
