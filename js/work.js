// Carousels: drag, use the arrows, pick a square, or press a card at the side.
(function () {
  var all = Array.prototype.map.call(document.querySelectorAll('.car'), setup);

  function setup(car) {
    var track = car.querySelector('.car-track');
    var slides = Array.prototype.slice.call(track.children);
    var tabs = Array.prototype.slice.call(car.querySelectorAll('.car-tab'));
    var name = car.querySelector('.car-name');
    var count = slides.length, now = 0, drag = null, dragged = false;
    car.classList.add('is-live');

    // Shortest way around the ring: 0 is in front, -1 is left, 1 is right
    function away(i, at) {
      var d = (i - at) % count;
      if (d > count / 2) d -= count;
      if (d < -count / 2) d += count;
      return d;
    }
    function place(at) {
      var w = slides[now].offsetWidth;
      slides.forEach(function (s, i) {
        var d = away(i, at), far = Math.abs(d), near = Math.min(far, 1), side = d < 0 ? -1 : 1;
        var x = side * w * (0.68 * near + 0.46 * Math.max(far - 1, 0));
        s.style.transform = far < 0.001 ? 'none' :
          'translateX(' + x.toFixed(1) + 'px) perspective(1300px) rotateY(' + (-side * 20 * near).toFixed(2) + 'deg) scale(' + (1 - 0.13 * near - 0.1 * Math.max(far - 1, 0)).toFixed(3) + ')';
        s.style.zIndex = 50 - Math.round(far * 10);
        s.style.opacity = far > 2.5 ? 0 : 1;
        s.style.visibility = far > 2.5 ? 'hidden' : 'visible';
      });
    }
    function go(i) {
      var next = (i + count) % count;
      if (next !== now) close();
      now = next;
      slides.forEach(function (s, n) { s.classList.toggle('is-on', n === now); s.inert = n !== now; });
      tabs.forEach(function (t, n) { t.setAttribute('aria-pressed', n === now ? 'true' : 'false'); });
      if (name) name.textContent = tabs[now].textContent + ' (' + (now + 1) + ' of ' + count + ')';
      place(now);
    }

    // Long cards start short; "Read more" opens the rest of the text
    function close() {
      track.classList.remove('has-open');
      track.querySelectorAll('.ed-info.is-open').forEach(function (n) {
        n.classList.remove('is-open');
        var b = n.querySelector('.ed-more');
        b.textContent = 'Read more';
        b.setAttribute('aria-expanded', 'false');
      });
    }
    slides.forEach(function (s) {
      var info = s.querySelector('.ed-info');
      if (!info || !info.querySelector('.x')) return;
      var acts = document.createElement('div'), more = document.createElement('button'), main = info.querySelector('.btn');
      acts.className = 'ed-acts';
      more.className = 'ed-more';
      more.type = 'button';
      more.textContent = 'Read more';
      more.setAttribute('aria-expanded', 'false');
      if (main) acts.appendChild(main);
      acts.appendChild(more);
      info.appendChild(acts);
      more.addEventListener('click', function () {
        if (info.classList.contains('is-open')) return close();
        track.style.setProperty('--h', s.offsetHeight + 'px');
        track.classList.add('has-open');
        info.classList.add('is-open');
        more.textContent = 'Show less';
        more.setAttribute('aria-expanded', 'true');
      });
    });

    // Drag with a mouse or a finger
    track.addEventListener('pointerdown', function (e) {
      dragged = false;
      if (e.button === 0) drag = { x: e.clientX, at: now, on: false };
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(dx) < 8) return;
        drag.on = dragged = true;
        track.setPointerCapture(e.pointerId);
        track.classList.add('is-drag');
      }
      drag.at = now - Math.max(-1, Math.min(1, dx / (slides[now].offsetWidth * 0.68)));
      place(drag.at);
    });
    function drop(e) {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (!d.on) return;
      track.classList.remove('is-drag');
      var moved = e.type === 'pointerup' ? d.at - now : 0;
      go(now + (moved > 0.18 ? 1 : moved < -0.18 ? -1 : 0));
    }
    track.addEventListener('pointerup', drop);
    track.addEventListener('pointercancel', drop);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // A drag that ends on a link must not open it
    track.addEventListener('click', function (e) {
      if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); return; }
      // The side cards are inert, so a press on them lands on the row itself
      if (e.target !== track) return;
      var hit = -1;
      slides.forEach(function (s, i) {
        var r = s.getBoundingClientRect();
        if (i === now || s.style.visibility === 'hidden' || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        if (hit < 0 || Math.abs(away(i, now)) < Math.abs(away(hit, now))) hit = i;
      });
      if (hit > -1) go(hit);
    }, true);

    car.querySelectorAll('.car-arrow').forEach(function (b) {
      b.addEventListener('click', function () { go(now + Number(b.getAttribute('data-step'))); });
    });
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { go(i); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        go(now + d);
        tabs[now].focus();
      });
    });
    window.addEventListener('resize', function () { place(now); });
    go(0);
    return { slides: slides, go: go };
  }

  // Links from other sections open the right card before the page scrolls to it
  function open(hash) {
    all.forEach(function (c) {
      c.slides.forEach(function (s, i) {
        if (!s.id || '#' + s.id !== hash) return;
        // Turn the card at once, so the page scrolls to where the card really ends up
        var track = s.parentNode;
        track.classList.add('is-drag');
        c.go(i);
        s.getBoundingClientRect();
        setTimeout(function () { track.classList.remove('is-drag'); }, 60);
      });
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) open(a.getAttribute('href'));
  }, true);
  if (location.hash) open(location.hash);
})();
