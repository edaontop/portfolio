// The hero: a field of lines that rises into a name, reacts to the pointer
// and changes between two names.
(() => {
  const NAMES = ['Marek', 'Eda'];
  const HOLD = 5200;   // time a name stays, ms
  const SWEEP = 1700;  // time one name takes to turn into the next, ms
  let STEP = 5;        // horizontal distance between points, px

  const canvas = document.getElementById('name');
  const hero = canvas.parentElement;
  const button = document.getElementById('motion');
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w, h, cols, rows, gap, top;
  let fields = [];
  let from = 0, to = 0, sweepAt = -1, heldSince = 0;
  let clock = 0, last = 0, frame = 0, paused = false, visible = true;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0 };

  const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

  // Draw a name at low resolution and keep how much of each point it covers.
  function rasterise(name, areaHeight) {
    const c = document.createElement('canvas');
    c.width = cols; c.height = rows;
    const g = c.getContext('2d', { willReadFrequently: true });
    const font = (px) => `700 ${px}px "Familjen Grotesk", "Segoe UI", sans-serif`;
    g.font = font(100);
    const m = g.measureText(name);
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const size = 100 * Math.min(w * 0.88 / m.width, areaHeight * 0.74 / inkH);
    const k = size / 100;
    // Narrow screens leave room above and below, so stretch the letters into it.
    const tall = Math.min(2.4, Math.max(1, areaHeight * 0.74 / (inkH * k)));
    g.setTransform(1 / STEP, 0, 0, tall / gap, 0, 0);
    g.font = font(size);
    g.fillStyle = '#fff';
    g.fillText(name, (w - m.width * k) / 2, areaHeight / 2 / tall + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * k / 2);
    const px = g.getImageData(0, 0, cols, rows).data;
    const out = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let x = 0; x < cols; x++) {
      let sum = 0, n = 0;
      for (let d = -1; d <= 1; d++) if (x + d >= 0 && x + d < cols) { sum += px[(r * cols + x + d) * 4 + 3]; n++; }
      out[r * cols + x] = sum / n / 255;
    }
    return out;
  }

  function resize() {
    w = hero.clientWidth; h = hero.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    STEP = w < 760 ? 2.5 : 5;
    gap = w < 760 ? 5.5 : Math.max(8, h / 95);
    top = hero.querySelector('.nav').getBoundingClientRect().height + parseFloat(getComputedStyle(hero).paddingTop) * 1.6;
    const area = h - top - hero.querySelector('.hero-text').clientHeight - parseFloat(getComputedStyle(hero).paddingBottom) * 1.6;
    cols = Math.ceil(w / STEP) + 1;
    rows = Math.max(8, Math.floor(area / gap));
    fields = NAMES.map((n) => rasterise(n, area));
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    const a = fields[from], b = fields[to];
    const sweep = sweepAt < 0 ? 1 : (clock - sweepAt) / SWEEP;
    const intro = still ? 1 : smooth(clock / 1100);
    const t = clock / 1000;
    const reach = Math.min(w, 900) * 0.16;
    const base = Math.max(1, gap * 0.11);
    const upper = new Float32Array(cols), thick = new Float32Array(cols);

    for (let r = 0; r < rows; r++) {
      const y0 = top + r * gap;
      for (let c = 0; c < cols; c++) {
        const x = c * STEP, i = r * cols + c;
        const turn = smooth((sweep * 1.45 - x / w) / 0.45);
        const height = (a[i] + (b[i] - a[i]) * turn) * intro;
        const edge = 4 * turn * (1 - turn);
        let y = y0 - height * gap * 0.75;
        y += Math.sin(x * 0.006 + t * 0.9 + r * 0.13) * gap * 0.42;
        y += Math.sin(x * 0.028 - t * 5 + r * 0.35) * gap * 1.5 * edge;
        if (pointer.power > 0.01) {
          const dx = x - pointer.x, dy = y0 - pointer.y;
          const d = Math.sqrt(dx * dx + dy * dy) / reach;
          if (d < 2.6) y += Math.sin(d * 5 - t * 6) * Math.exp(-d * d) * gap * 2.6 * pointer.power;
        }
        thick[c] = base + height * gap * 0.7;
        upper[c] = y - thick[c] / 2;
      }
      ctx.beginPath();
      ctx.moveTo(0, upper[0]);
      for (let c = 1; c < cols; c++) ctx.lineTo(c * STEP, upper[c]);
      for (let c = cols - 1; c >= 0; c--) ctx.lineTo(c * STEP, upper[c] + thick[c]);
      ctx.fill();
    }
  }

  function change() {
    if (sweepAt >= 0) return;
    from = to; to = (to + 1) % NAMES.length;
    if (still || paused) { from = to; heldSince = clock; draw(); return; }
    sweepAt = clock;
  }

  function tick(now) {
    clock += Math.min(400, now - last); last = now;
    if (sweepAt >= 0 && clock - sweepAt >= SWEEP) { sweepAt = -1; from = to; heldSince = clock; }
    if (sweepAt < 0 && clock - heldSince > HOLD) change();
    pointer.x += (pointer.tx - pointer.x) * 0.12;
    pointer.y += (pointer.ty - pointer.y) * 0.12;
    pointer.power += (pointer.target - pointer.power) * 0.06;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (still || paused || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  hero.addEventListener('pointermove', (e) => {
    const box = hero.getBoundingClientRect();
    pointer.tx = e.clientX - box.left; pointer.ty = e.clientY - box.top;
    if (pointer.power < 0.02) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    pointer.target = 1;
  });
  hero.addEventListener('pointerleave', () => { pointer.target = 0; });
  canvas.addEventListener('click', change);
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Play animation' : 'Pause animation';
    run();
  });
  button.hidden = still;

  Promise.race([document.fonts.load('700 100px "Familjen Grotesk"', 'MarekEda'), new Promise((r) => setTimeout(r, 2000))])
    .catch(() => {})
    .then(() => {
      new ResizeObserver(resize).observe(hero);
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
    });
})();
