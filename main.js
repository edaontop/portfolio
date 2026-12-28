const language = (() => {
  const nodes = [...document.querySelectorAll('[data-cs]')];
  nodes.forEach((n) => { n.dataset.en = n.textContent; });
  const buttons = [...document.querySelectorAll('.lang button')];
  const store = { get() { try { return localStorage.getItem('lang'); } catch { return null; } }, set(v) { try { localStorage.setItem('lang', v); } catch {} } };

  function show(lang) {
    document.documentElement.lang = lang;
    nodes.forEach((n) => { n.textContent = n.dataset[lang]; });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    dispatchEvent(new Event('languagechange-page'));
  }
  buttons.forEach((b) => b.addEventListener('click', () => { store.set(b.dataset.lang); show(b.dataset.lang); }));

  const asked = new URLSearchParams(location.search).get('lang');
  if (asked === 'cs' || asked === 'en') store.set(asked);
  const first = [asked, store.get()].find((l) => l === 'cs' || l === 'en');
  return { start: () => show(first || (/^(cs|sk)/i.test(navigator.language) ? 'cs' : 'en')) };
})();

(() => {
  const box = document.querySelector('.nav-links');
  const marker = document.querySelector('.nav-marker');
  const links = [...box.querySelectorAll('a')];
  const sections = links.map((a) => document.querySelector(a.hash));
  const home = links.find((a) => 'here' in a.dataset) || null;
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
    let found = home;
    if (scrollY > 40) sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < line) found = links[i]; });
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
  document.fonts.ready.then(() => place(current));
  update();
})();

(() => {
  const bots = [...document.querySelectorAll(".bot")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still) addEventListener("pointermove", (e) => {
    for (const bot of bots) {
      const box = bot.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
      const far = Math.hypot(x, y) || 1, reach = Math.min(1, far / 160);
      bot.querySelector(".eyes").style.transform = `translate(${x / far * 5 * reach}px, ${y / far * 3.5 * reach}px)`;
    }
  }, { passive: true });
  const me = document.querySelector(".contact .me");
  new IntersectionObserver(([entry]) => me.classList.toggle("up", entry.isIntersecting), { threshold: 0.6 }).observe(document.querySelector(".contact .actions"));
})();

language.start();
