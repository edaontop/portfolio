// Navbar: the marker slides to the section you are in, or to the link you point at.
(() => {
  const box = document.querySelector('.nav-links');
  const marker = document.querySelector('.nav-marker');
  const links = [...box.querySelectorAll('a')];
  const sections = links.map((a) => document.querySelector(a.hash));
  const contact = document.getElementById('contact');
  let current = null;

  function place(link) {
    marker.style.opacity = link ? 1 : 0;
    if (!link) return;
    marker.style.width = link.offsetWidth + 'px';
    marker.style.transform = `translateX(${link.offsetLeft}px)`;
  }

  function update() {
    const line = innerHeight * 0.4;
    let found = null;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < line) found = links[i]; });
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
  update();
})();
