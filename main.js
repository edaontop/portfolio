// Swap the launcher picture for the live interface where there is room to use it.
// Set LIVE_LAUNCHER to true and remove "launcher" from .vercelignore once Jan1k has given
// permission to publish that version. See launcher/NOTICE.md.
const LIVE_LAUNCHER = false;

const stage = document.getElementById('stage');
const wide = matchMedia('(min-width: 900px) and (hover: hover)');
let frame;

function fit() {
  if (frame) frame.style.transform = `scale(${stage.clientWidth / 1180})`;
}

function start() {
  if (frame || !wide.matches) return;
  frame = document.createElement('iframe');
  frame.title = 'Mako Launcher, interactive preview';
  frame.addEventListener('load', () => document.body.classList.add('is-live'), { once: true });
  frame.src = 'launcher/index.html?servers&account=signed-in';
  stage.append(frame);
  fit();
}

if (LIVE_LAUNCHER) {
  new ResizeObserver(fit).observe(stage);
  wide.addEventListener('change', start);
  start();
}
