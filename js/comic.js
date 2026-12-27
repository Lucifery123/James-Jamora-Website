// Hero photo: the cursor leaves a liquid trail that shows a comic print of the same photo.
// Runs once by itself after loading, then follows the mouse or a tap. Off when reduced motion is on.
(function () {
  var hero = document.querySelector('.hero-stage');
  var box = hero && hero.querySelector('.hero-portrait');
  if (!box || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'hero-comic';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;

  // Small canvas that holds the trail; the shader turns it into liquid shapes
  var trail = document.createElement('canvas');
  var pen = trail.getContext('2d');
  var LIFE = 2600, points = [], raf = 0, ready = false, touched = false, last = null;

  var VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FRAG = 'precision mediump float;varying vec2 v;uniform sampler2D comic,trail;uniform vec2 fit;uniform float t,edge,wide,asp;' +
    'void main(){' +
    'vec2 q=vec2(v.x*asp,v.y);' +
    'vec2 w=vec2(sin(q.y*13.+t*1.7)+sin(q.y*29.-t*1.1+q.x*9.)*.5,cos(q.x*12.-t*1.4)+cos(q.x*27.+t*1.3+q.y*11.)*.5);' +
    'float m=texture2D(trail,v+w*vec2(.011/asp,.011)).a;' +
    'm*=mix(1.,1.-smoothstep(.46,.6,v.x),wide);' +
    'float a=smoothstep(.30,.30+edge,m);' +
    'float inside=smoothstep(.40,.40+edge,m);' +
    'vec3 c=mix(vec3(.043,.043,.063),texture2D(comic,v*fit).rgb,inside);' +
    'gl_FragColor=vec4(c*a,a);}';

  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  function uni(n) { return gl.getUniformLocation(prog, n); }
  var U = { comic: uni('comic'), trail: uni('trail'), fit: uni('fit'), t: uni('t'), edge: uni('edge'), wide: uni('wide'), asp: uni('asp') };
  function texture(unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }
  texture(0); texture(1);
  gl.uniform1i(U.comic, 0);
  gl.uniform1i(U.trail, 1);

  var img = new Image();

  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    var k = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    trail.width = 256;
    trail.height = Math.max(1, Math.round(256 * h / w));
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Same crop as the photo: object-fit cover, left top
    var s = Math.max(w / img.width, h / img.height);
    gl.uniform2f(U.fit, w / (img.width * s), h / (img.height * s));
    gl.uniform1f(U.asp, w / h);
    gl.uniform1f(U.edge, 0.035);
    gl.uniform1f(U.wide, w >= 760 ? 1 : 0);
  }

  function frame(now) {
    raf = 0;
    points = points.filter(function (p) { return now - p.t < LIFE; });
    pen.clearRect(0, 0, trail.width, trail.height);
    var W = trail.width, H = trail.height;
    var R = Math.min(W * 0.2, H * 0.24);
    points.forEach(function (p) {
      var age = Math.max(0, (now - p.t) / LIFE);
      var grow = Math.min(1, age * 9 + 0.35);
      var r = R * grow * (1 - age * age * 0.75);
      var g = pen.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, r);
      var a = 0.5 * (1 - age);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      pen.fillStyle = g;
      pen.fillRect(p.x * W - r, p.y * H - r, r * 2, r * 2);
    });
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trail);
    gl.uniform1f(U.t, (now / 1000) % 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (points.length) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  function add(x, y) {
    var now = performance.now();
    // Fill the gap on fast moves, so the trail stays in one piece
    var n = last && now - last.t < 120 ? Math.min(12, Math.ceil(Math.hypot(x - last.x, y - last.y) / 0.03)) : 1;
    if (last && n === 1 && now - last.t < 40) return;
    for (var i = 1; i <= n; i++) {
      points.push({ x: n > 1 ? last.x + (x - last.x) * i / n : x, y: n > 1 ? last.y + (y - last.y) * i / n : y, t: now });
    }
    if (points.length > 140) points.splice(0, points.length - 140);
    last = { x: x, y: y, t: now };
    wake();
  }

  function follow(e) {
    if (!ready) return;
    touched = true;
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) add(x, y);
  }
  hero.addEventListener('pointermove', follow, { passive: true });
  hero.addEventListener('pointerdown', follow, { passive: true });

  // One sweep over the face, so visitors on phones see it too
  function sweep() {
    var s = Math.max(canvas.clientWidth / img.width, canvas.clientHeight / img.height);
    var px = img.width * s / canvas.clientWidth, py = img.height * s / canvas.clientHeight, t0 = null;
    function step(ts) {
      if (touched) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 1500), e = k * k * (3 - 2 * k);
      add((0.10 + 0.34 * e) * px, (0.20 + 0.34 * e + 0.05 * Math.sin(e * 9)) * py);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  canvas.addEventListener('webglcontextlost', function () { ready = false; canvas.remove(); });

  img.onload = function () {
    box.insertBefore(canvas, box.children[1] || null);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    size();
    window.addEventListener('resize', function () { size(); wake(); });
    ready = true;
    setTimeout(function () { if (!touched && window.scrollY < window.innerHeight * 0.5) sweep(); }, 900);
  };
  // Loads after everything else, so the page itself is not slower
  function load() { img.src = 'img/portrait-comic.png'; }
  if (document.readyState === 'complete') load(); else window.addEventListener('load', load);
})();
