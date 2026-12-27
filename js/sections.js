// Small moments in the sections: the automation demo, and the planner that gets ticked off.
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var btn = document.getElementById('run-demo');
  var note = document.getElementById('run-note');
  if (btn && note) {
    var steps = Array.prototype.slice.call(document.querySelectorAll('.run-steps li'));
    var says = ['I write the prompts.', 'AI turns the prompts into images.', 'AI turns the images into video.', 'The files are downloaded and saved.'];
    btn.addEventListener('click', function () {
      var i = 0;
      btn.disabled = true;
      steps.forEach(function (s) { s.classList.remove('is-now', 'is-done'); });
      (function next() {
        if (i > 0) { steps[i - 1].classList.remove('is-now'); steps[i - 1].classList.add('is-done'); }
        if (i === steps.length) {
          note.textContent = 'Done. I only had to write the prompts.';
          btn.textContent = 'Run again';
          btn.disabled = false;
          return;
        }
        steps[i].classList.add('is-now');
        note.textContent = says[i];
        i++;
        setTimeout(next, still ? 500 : 1000);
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
