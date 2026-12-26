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
  const contact = document.getElementById('contact');
  let current = null;

  function place(link) {
    const seen = link && link.offsetWidth > 0;
    marker.style.opacity = seen ? 1 : 0;
    if (!seen) return;
    marker.style.width = link.offsetWidth + 'px';
    marker.style.transform = `translateX(${link.offsetLeft}px)`;
  }

  function update() {
    const line = innerHeight * 0.4;
    let found = null;
    if (scrollY > 40) sections.forEach((s, i) => { if (s.getBoundingClientRect().top < line) found = links[i]; });
    if (contact.getBoundingClientRect().top < line) found = null;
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

language.start();
