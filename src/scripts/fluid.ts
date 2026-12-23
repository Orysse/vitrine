// Draws the convection computed by TRUST (see simulation/). The video holds the temperature in grey;
// the shader turns it into five flat colours with sharp contours at any size. Needs WebGL2; without
// it the photograph stays.
const VERT = `#version 300 es
in vec2 a; out vec2 uv; void main() { uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
uniform sampler2D film; uniform vec2 size;
uniform vec4 view;     // offset and size of the visible part of the box
uniform bool alone;    // nothing but the mean temperature beside the box, instead of its mirror image
uniform float rest;    // 0: as computed, 1: back at the mean temperature
// Cubic filtering, so the edges between colours are curves and not cells
float T(vec2 q) {
  q = q * size - .5; vec2 f = fract(q), i = q - f + .5;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f * f + 3. * f * f * f) / 6.;
  vec2 w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - 1. + w1 / g0) / size, b = (i + 1. + w3 / g1) / size;
  return g0.y * (g0.x * texture(film, a).r + g1.x * texture(film, vec2(b.x, a.y)).r)
       + g1.y * (g0.x * texture(film, vec2(a.x, b.y)).r + g1.x * texture(film, b).r);
}
void main() {
  vec2 q = view.xy + uv * view.zw;
  // Averaged over a few cells (a hundredth of the width), which evens out the 8-bit steps and the dithering of the video
  float t = 0.;
  for (int i = 0; i < 4; i++) t += .25 * T(q + (vec2(i & 1, i >> 1) - .5) * 4. / size);
  if (alone && abs(q.x - .5) > .5) t = .5;
  t = mix(t, .5, rest);
  float e = fwidth(t) * .75 + 1e-4;
  // Temperatures of -.12, -.04, .04 and .12, on the grey scale of simulation/film.mjs
  vec3 c = vec3(.110, .102, .090);
  c = mix(c, vec3(.357, .184, .125), smoothstep(-e, e, t - .248));
  c = mix(c, vec3(.725, .184, .102), smoothstep(-e, e, t - .409));
  c = mix(c, vec3(.898, .659, .137), smoothstep(-e, e, t - .591));
  c = mix(c, vec3(.914, .902, .875), smoothstep(-e, e, t - .752));
  o = vec4(c, 1.);
}`;

export function startFluid(figure: HTMLElement, still: boolean) {
  const canvas = figure.querySelector("canvas")!;
  const film = figure.querySelector("video")!;
  const caption = figure.querySelector("figcaption")!;
  const button = caption.querySelector("button")!;
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return;

  const program = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "shader");
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  // Past a side wall, the box is repeated in a mirror; past a plate, the plate goes on.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.uniform2f(gl.getUniformLocation(program, "size"), film.width, film.height);
  const uView = gl.getUniformLocation(program, "view"), uRest = gl.getUniformLocation(program, "rest"), uAlone = gl.getUniformLocation(program, "alone");

  let running = !still, seen = false, ready = false, frame = 0, width = 1, height = 1;

  function draw() {
    if (!ready) return;
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, film);
    // The computation starts from a uniform temperature: the last seconds fade back to it, so the loop has no cut.
    const x = Math.max(0, 1 - (film.duration - film.currentTime) / 4);
    aim();
    gl!.uniform1f(uRest, Math.min(1, x * x * (3 - 2 * x) * 1.02));
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  // The page gives the width of the box in --box, which may change while it is drawn. With a --plate, the box hangs
  // from the top right corner and is mirrored to the left; without, it stands alone in the middle. In the plain
  // stack there is no --box: fill the figure, keep the cells square, stand on the hot plate.
  function aim() {
    const css = getComputedStyle(figure), box = parseFloat(css.getPropertyValue("--box")) || 0;
    const plate = parseFloat(css.getPropertyValue("--plate")) > 0;
    const x = width / box, y = height / (box * (film.height / film.width));
    const shape = (width / height) * (film.height / film.width); // 1 when both have the same proportions
    gl!.uniform1i(uAlone, Number(box > 0 && !plate));
    if (box) gl!.uniform4f(uView, plate ? 1 - x : (1 - x) / 2, plate ? 1 - y : 0, x, y);
    else if (shape < 1) gl!.uniform4f(uView, (1 - shape) / 2, 0, shape, 1);
    else gl!.uniform4f(uView, 0, 0, 1, 1 / shape);
  }
  function fit() {
    const r = figure.getBoundingClientRect(), ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, Math.round(r.width * ratio));
    canvas.height = Math.max(1, Math.round(r.height * ratio));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    [width, height] = [r.width || 1, r.height || 1];
    draw();
  }
  function loop() {
    frame = requestAnimationFrame(loop);
    draw();
  }
  function update() {
    cancelAnimationFrame(frame);
    if (running && seen && ready && !document.hidden) {
      frame = requestAnimationFrame(loop);
      void film.play().catch(() => {});
    } else film.pause();
  }
  const label = () => (button.textContent = running ? button.dataset.pause! : button.dataset.play!);
  button.addEventListener("click", () => {
    running = !running;
    label();
    update();
  });
  label();

  film.addEventListener("loadeddata", () => {
    const show = () => {
      ready = true;
      canvas.hidden = caption.hidden = false;
      figure.classList.add("live");
      fit();
      update();
    };
    if (!still) return show();
    // No motion: one developed instant of the computation
    film.addEventListener("seeked", show, { once: true });
    film.currentTime = film.duration * 0.6;
  }, { once: true });

  new ResizeObserver(fit).observe(figure);
  figure.parentElement!.addEventListener("transitionend", draw); // the box may have changed size while paused
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && film.preload === "none") {
      film.preload = "auto";
      film.load();
    }
    update();
  }).observe(figure);
  document.addEventListener("visibilitychange", update);
  canvas.addEventListener("webglcontextlost", () => {
    running = ready = false;
    update();
    canvas.hidden = caption.hidden = true;
    figure.classList.remove("live");
  });
}
