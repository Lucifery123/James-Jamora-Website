// Small moments in the sections: the automation demo, and the planner that gets ticked off.
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var btn = document.getElementById('run-demo');
  var note = document.getElementById('run-note');
  var screen = document.getElementById('run-screen');
  if (btn && note && screen) {
    var steps = Array.prototype.slice.call(document.querySelectorAll('.run-steps button'));
    var shots = Array.prototype.slice.call(screen.children);
    var says = ['I write the prompt.', 'AI turns the prompt into an image.', 'AI turns the image into a video.', 'The files are saved in their own folders.'];
    var timer = 0;

    var show = function (n) {
      steps.forEach(function (s, i) {
        s.classList.toggle('is-on', i === n);
        s.setAttribute('aria-pressed', String(i === n));
      });
      shots.forEach(function (s, i) { s.classList.toggle('is-on', i === n); });
      note.textContent = says[n];
    };
    var stop = function () {
      clearTimeout(timer);
      screen.classList.remove('is-running');
      steps.forEach(function (s) { s.classList.remove('is-done'); });
      btn.disabled = false;
    };

    // A visitor can also open one step at a time
    steps.forEach(function (s, i) {
      s.addEventListener('click', function () { stop(); show(i); });
    });

    btn.addEventListener('click', function () {
      var i = 0;
      stop();
      btn.disabled = true;
      screen.classList.add('is-running');
      (function next() {
        if (i > 0) steps[i - 1].classList.add('is-done');
        if (i === steps.length) {
          stop();
          steps.forEach(function (s) { s.classList.add('is-done'); });
          steps[3].classList.remove('is-on');
          note.textContent = 'Done. I only had to write the prompt.';
          btn.textContent = 'Run again';
          return;
        }
        show(i);
        i++;
        timer = setTimeout(next, i === 1 ? 2400 : 1800);
      })();
    });
  }

  var planner = document.querySelector('.planner');
  if (planner && !still && 'IntersectionObserver' in window) {
    planner.classList.add('is-wait');
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      planner.classList.remove('is-wait');
      io.disconnect();
    }, { threshold: 0.5 });
    io.observe(planner);
  }
})();
