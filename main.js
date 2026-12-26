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

// The sample site: type a name, choose a business and it redraws. It shows each kind once by itself.
(() => {
  const texts = {
    cafe: {
      cs: { name: 'Kavárna Lípa', menu: 'Nabídka Otevřeno Kontakt', title: 'Káva, kvůli které vstanete.', text: 'Pražíme sami a pečeme každé ráno.', button: 'Prohlédnout nabídku', a: 'Espresso', b: 'Filtr', c: 'Koláč dne' },
      en: { name: 'Linden Café', menu: 'Menu Hours Contact', title: 'Coffee worth getting up for.', text: 'We roast it ourselves and bake every morning.', button: 'See the menu', a: 'Espresso', b: 'Filter', c: 'Cake of the day' },
    },
    salon: {
      cs: { name: 'Salon Vlna', menu: 'Služby Ceník Tým', title: 'Střih, který drží i doma.', text: 'Vyberte si čas a my se postaráme o zbytek.', button: 'Objednat se', a: '9:00', b: '11:30', c: '15:00' },
      en: { name: 'Wave Salon', menu: 'Services Prices Team', title: 'A cut that still works at home.', text: 'Pick a time and we take care of the rest.', button: 'Book a visit', a: '9:00', b: '11:30', c: '15:00' },
    },
    craft: {
      cs: { name: 'Truhlářství Dub', menu: 'Výroba Realizace Kontakt', title: 'Nábytek na celý život.', text: 'Stoly, židle a kuchyně z masivu.', button: 'Poptat výrobu', a: 'Stoly', b: 'Židle', c: 'Kuchyně' },
      en: { name: 'Oak Joinery', menu: 'Workshop Work Contact', title: 'Furniture for a lifetime.', text: 'Solid wood tables, chairs and kitchens.', button: 'Ask for a quote', a: 'Tables', b: 'Chairs', c: 'Kitchens' },
    },
  };
  const site = document.getElementById('site');
  const url = document.getElementById('site-url');
  const input = document.getElementById('firm');
  const buttons = [...document.querySelectorAll('.kinds button')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kind = 'cafe', timer = 0;

  const slug = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function naming() {
    const lang = document.documentElement.lang === 'cs' ? 'cs' : 'en';
    const sample = texts[kind][lang].name;
    const name = input.value.trim() || sample;
    input.placeholder = sample;
    site.querySelector('[data-part="name"]').textContent = name;
    url.textContent = (slug(name) || slug(sample)) + (lang === 'cs' ? '.cz' : '.com');
  }
  function show(next, animate) {
    kind = next;
    const words = texts[kind][document.documentElement.lang === 'cs' ? 'cs' : 'en'];
    site.dataset.kind = kind;
    site.querySelectorAll('[data-part]').forEach((n) => { n.textContent = words[n.dataset.part]; });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
    naming();
    site.classList.remove('change');
    if (animate) { void site.offsetWidth; site.classList.add('change'); }
  }
  const stop = () => clearTimeout(timer);

  buttons.forEach((b) => b.addEventListener('click', () => { stop(); show(b.dataset.kind, true); }));
  input.addEventListener('focus', stop);
  input.addEventListener('input', naming);
  addEventListener('languagechange-page', () => show(kind, false));

  if (!still) {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (document.activeElement === input || input.value) return;
      const queue = ['salon', 'craft', 'cafe'];
      const step = () => { show(queue.shift(), true); if (queue.length) timer = setTimeout(step, 3200); };
      timer = setTimeout(step, 2600);
    }, { threshold: 0.5 });
    seen.observe(site);
    buttons.forEach((b) => b.addEventListener('click', () => seen.disconnect()));
  }
})();

language.start();
