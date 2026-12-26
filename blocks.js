// Hero: a landscape of blocks drawn with WebGL2. The pointer raises hills and a click sends a wave.
(() => {
  const canvas = document.getElementById('blocks');
  const hero = canvas.parentElement;
  const button = document.getElementById('motion');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) return;

  const COLS = 85, ROWS = 46;
  const EYE = [0, 15, 21], LOOK = [0, 0.5, -3], FOV = 40 * Math.PI / 180;

  const vertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNormal;
  uniform mat4 uView;
  uniform float uTime, uIntro;
  uniform vec4 uPointer;      // x, z, strength
  uniform vec3 uWaves[4];     // x, z, age
  out vec3 vColor;

  float hill(vec2 p) {
    float t = uTime;
    float h = 1.0 * sin(p.x * .24 + t * .55) * cos(p.y * .27 - t * .4)
            + .75 * sin((p.x + p.y) * .16 - t * .7)
            + .4 * sin(p.x * .55 - p.y * .4 + t * .9);
    vec2 d = p - uPointer.xy;
    h += 3.4 * uPointer.z * exp(-dot(d, d) / 9.0);
    for (int i = 0; i < 4; i++) {
      float age = uWaves[i].z;
      if (age < 0.0) continue;
      float r = distance(p, uWaves[i].xy) - age * 11.0;
      h += 3.0 * exp(-r * r / 4.0) * exp(-age * 1.1);
    }
    return h;
  }

  void main() {
    vec2 cell = vec2(float(gl_InstanceID % ${COLS}) - ${((COLS - 1) / 2).toFixed(1)}, float(gl_InstanceID / ${COLS}) - ${ROWS - 9}.0);
    float h = hill(cell);
    float delay = length(cell - vec2(0.0, -4.0)) * .035;
    float rise = 1.0 - pow(1.0 - clamp((uIntro - delay) * 1.1, 0.0, 1.0), 3.0);
    vec3 p = aPos * vec3(.97, 1.0, .97);
    p.y = (aPos.y > 0.0 ? h : -9.0) - (1.0 - rise) * 12.0;
    p.xz += cell;

    float k = smoothstep(-.4, 2.3, h);
    float hot = smoothstep(2.55, 2.95, h);
    vec3 top = mix(vec3(.945, .95, 1.0), vec3(.27, .34, .96), k);
    vec3 front = mix(vec3(.87, .885, .985), vec3(.165, .21, .83), k);
    vec3 side = mix(vec3(.80, .825, .96), vec3(.10, .135, .66), k);
    top = mix(top, vec3(1.0, .52, .30), hot);
    front = mix(front, vec3(.93, .36, .20), hot);
    side = mix(side, vec3(.78, .25, .14), hot);
    vec3 c = aNormal.y > .5 ? top : (abs(aNormal.x) > .5 ? side : front);
    if (aPos.y < 0.0) c = mix(c, vec3(1.0), .45);

    // Fade to the page colour far away, at the sides and close to the viewer.
    float fade = smoothstep(-10.0, -25.0, cell.y);
    fade = max(fade, smoothstep(26.0, 41.0, abs(cell.x)));
    fade = max(fade, smoothstep(2.0, 7.5, cell.y));
    vColor = mix(c, vec3(1.0), clamp(max(fade, 1.0 - rise), 0.0, 1.0));
    gl_Position = uView * vec4(p, 1.0);
  }`;
  const fragment = `#version 300 es
  precision mediump float;
  in vec3 vColor; out vec4 color;
  void main() { color = vec4(vColor, 1.0); }`;

  function compile(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  gl.useProgram(program);
  const at = (n) => gl.getUniformLocation(program, n);
  const uView = at('uView'), uTime = at('uTime'), uIntro = at('uIntro'), uPointer = at('uPointer'), uWaves = at('uWaves');

  // One block. The bottom and back faces are never visible, so they are left out.
  const quad = (a, b, c, d, n) => [a, b, c, a, c, d].flatMap((v) => [...v, ...n]);
  const e = 0.5;
  const mesh = new Float32Array([
    ...quad([-e, 1, e], [e, 1, e], [e, 1, -e], [-e, 1, -e], [0, 1, 0]),
    ...quad([-e, -1, e], [e, -1, e], [e, 1, e], [-e, 1, e], [0, 0, 1]),
    ...quad([e, -1, e], [e, -1, -e], [e, 1, -e], [e, 1, e], [1, 0, 0]),
    ...quad([-e, -1, -e], [-e, -1, e], [-e, 1, e], [-e, 1, -e], [-1, 0, 0]),
  ]);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(1, 1, 1, 1);

  // Camera axes, also used to find the block under the pointer.
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const back = unit(sub(EYE, LOOK)), right = unit(cross([0, 1, 0], back)), up = cross(back, right);
  const zoom = 1 / Math.tan(FOV / 2);
  const SHIFT = 0.66; // moves the landscape down, below the headline
  let aspect = 1;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = hero.clientWidth * dpr; canvas.height = hero.clientHeight * dpr;
    aspect = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const near = 1, far = 90, a = (far + near) / (near - far), b = 2 * far * near / (near - far);
    const fx = zoom / aspect, m = new Float32Array(16);
    for (let i = 0; i < 3; i++) {
      m[i * 4] = fx * right[i];
      m[i * 4 + 1] = zoom * up[i] + SHIFT * back[i];
      m[i * 4 + 2] = a * back[i];
      m[i * 4 + 3] = -back[i];
    }
    m[12] = -fx * dot(right, EYE);
    m[13] = -zoom * dot(up, EYE) - SHIFT * dot(back, EYE);
    m[14] = -a * dot(back, EYE) + b;
    m[15] = dot(back, EYE);
    gl.uniformMatrix4fv(uView, false, m);
    draw();
  }

  function ground(event) {
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * 2 - 1;
    const y = 1 - (event.clientY - box.top) / box.height * 2 + SHIFT;
    const ray = [0, 1, 2].map((i) => right[i] * x * aspect / zoom + up[i] * y / zoom - back[i]);
    if (ray[1] > -0.12) return null;
    const s = (1 - EYE[1]) / ray[1];
    return [EYE[0] + ray[0] * s, EYE[2] + ray[2] * s];
  }

  let clock = still ? 6 : 0, last = 0, frame = 0, paused = false, visible = true, touched = -1e9;
  const pointer = { x: 0, z: -4, tx: 0, tz: -4, power: 1 };
  const waves = [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1];
  let nextWave = 0;

  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uTime, clock);
    gl.uniform1f(uIntro, clock);
    gl.uniform4f(uPointer, pointer.x, pointer.z, pointer.power, 0);
    gl.uniform3fv(uWaves, waves);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 24, COLS * ROWS);
  }

  function tick(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now; clock += dt;
    if (now - touched > 2500) { // nobody is pointing, so let the hill wander
      pointer.tx = Math.sin(clock * 0.45) * 11;
      pointer.tz = -5 + Math.sin(clock * 0.8) * 4;
    }
    const ease = 1 - Math.exp(-dt * 6);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.z += (pointer.tz - pointer.z) * ease;
    for (let i = 2; i < 12; i += 3) if (waves[i] >= 0) waves[i] = waves[i] > 5 ? -1 : waves[i] + dt;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (still || paused || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  hero.addEventListener('pointermove', (event) => {
    const p = ground(event);
    if (!p) return;
    [pointer.tx, pointer.tz] = p;
    touched = performance.now();
  });
  hero.addEventListener('click', (event) => {
    const p = event.target === button ? null : ground(event);
    if (!p) return;
    waves.splice(nextWave * 3, 3, p[0], p[1], 0);
    nextWave = (nextWave + 1) % 4;
  });
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Play animation' : 'Pause animation';
    run();
  });
  button.hidden = still;

  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(hero);
})();
