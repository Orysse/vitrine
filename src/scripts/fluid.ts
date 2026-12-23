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
uniform float curtain; // share of the height already back at rest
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
  float e = fwidth(t) * .75 + 1e-4;
  if (uv.y < curtain) t = .5; // the start of the computation: fluid at rest, mean temperature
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
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.uniform2f(gl.getUniformLocation(program, "size"), film.width, film.height);
  const uView = gl.getUniformLocation(program, "view"), uCurtain = gl.getUniformLocation(program, "curtain");

  let running = !still, seen = false, ready = false, frame = 0, curtain = 0, before = 0;

  function draw() {
    if (!ready) return;
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, film);
    gl!.uniform1f(uCurtain, curtain);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  // Fill the figure, keep the cells square, and stand on the hot plate.
  function fit() {
    const r = figure.getBoundingClientRect(), ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, Math.round(r.width * ratio));
    canvas.height = Math.max(1, Math.round(r.height * ratio));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    const shape = (canvas.width / canvas.height) * (film.height / film.width); // 1 when both have the same proportions
    if (shape < 1) gl!.uniform4f(uView, (1 - shape) / 2, 0, shape, 1);
    else gl!.uniform4f(uView, 0, 0, 1, 1 / shape);
    draw();
  }
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    // The film ends in full convection: a curtain at rest rises, and the computation starts again.
    if (film.ended) {
      curtain = Math.min(1, curtain + Math.min(0.05, (now - before) / 700));
      if (curtain === 1) void film.play();
    } else curtain = 0;
    before = now;
    draw();
  }
  function update() {
    cancelAnimationFrame(frame);
    if (running && seen && ready && !document.hidden) {
      frame = requestAnimationFrame(loop);
      if (!film.ended) void film.play().catch(() => {});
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
