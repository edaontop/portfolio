// Language: English is in the page, Czech is in data-cs. The choice is remembered.
const language = (() => {
  const nodes = [...document.querySelectorAll('[data-cs]')];
  nodes.forEach((n) => { n.dataset.en = n.textContent; });
  const buttons = [...document.querySelectorAll('.lang button')];
  const store = { get() { try { return localStorage.getItem('lang'); } catch { return null; } }, set(v) { try { localStorage.setItem('lang', v); } catch { /* private mode */ } } };

  function show(lang) {
    document.documentElement.lang = lang;
    nodes.forEach((n) => { n.textContent = n.dataset[lang]; });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    dispatchEvent(new Event('languagechange-page'));
  }
  buttons.forEach((b) => b.addEventListener('click', () => { store.set(b.dataset.lang); show(b.dataset.lang); }));

  const asked = new URLSearchParams(location.search).get('lang');
  const first = [asked, store.get()].find((l) => l === 'cs' || l === 'en');
  return { start: () => show(first || (/^(cs|sk)/i.test(navigator.language) ? 'cs' : 'en')) };
})();

// Navbar: the marker slides to the section you are in, or to the link you point at.
(() => {
  const box = document.querySelector('.nav-links');
  const marker = document.querySelector('.nav-marker');
  const links = [...box.querySelectorAll('a')];
  const sections = links.map((a) => document.querySelector(a.hash));
  let current = null;

  function place(link) {
    const seen = link && link.offsetWidth > 0;
    marker.style.opacity = seen ? 1 : 0;
    if (!seen) return;
    marker.style.width = link.offsetWidth + 'px';
    marker.style.transform = `translateX(${link.offsetLeft}px)`;
  }

  function update() {
    const line = innerHeight * 0.3;
    let found = null;
    if (scrollY > 40) sections.forEach((s, i) => { if (s.getBoundingClientRect().top < line) found = links[i]; });
    if (innerHeight + scrollY > document.documentElement.scrollHeight - 80) found = links.at(-1);
    if (found === current) return;
    if (current) current.removeAttribute('aria-current');
    if (found) found.setAttribute('aria-current', 'true');
    current = found;
    place(current);
  }

  links.forEach((a) => a.addEventListener('pointerenter', () => place(a)));
  box.addEventListener('pointerleave', () => place(current));
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { update(); place(current); });
  addEventListener('languagechange-page', () => { update(); place(current); });
  update();
})();

// The little windows: their eyes follow the pointer, and the one in the contact panel comes up when you get there.
(() => {
  const bots = [...document.querySelectorAll(".bot")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still) addEventListener("pointermove", (e) => {
    for (const bot of bots) {
      const box = bot.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
      const far = Math.hypot(x, y) || 1, reach = Math.min(1, far / 160);
      bot.querySelector(".eyes").style.transform = `translate(${x / far * 6 * reach}px, ${y / far * 5 * reach}px)`;
    }
  }, { passive: true });
  const big = document.querySelector(".contact .bot");
  new IntersectionObserver(([entry]) => big.classList.toggle("up", entry.isIntersecting), { threshold: 0.6 }).observe(document.querySelector(".contact .actions"));
})();

// Mako: choose a part of the launcher and the picture zooms in on it.
(() => {
  const stage = document.getElementById("launcher");
  const buttons = [...document.querySelectorAll(".parts button")];
  const show = (view) => {
    stage.dataset.view = view;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  };
  buttons.forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
  show("all");
})();

language.start();
