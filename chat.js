// The bot in the header. It plays through its commands once, then waits for the visitor.
(() => {
  const log = document.getElementById('chat-log');
  const typed = document.getElementById('chat-typed');
  const chat = log.parentElement;
  const buttons = [...chat.querySelectorAll('[data-command]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DISCORD = 'https://discord.com/users/760153843547242506';

  // To show a new project here, add a line to `projects`.
  const projects = [
    ['images/mako.svg', 'Mako Client', 'on-dark'],
    ['images/fuzz-labs.png', 'Fuzz Labs'],
    ['images/sniffer-studio.png', { en: 'Sniffer Studio bot', cs: 'Bot pro Sniffer Studio' }],
  ];
  const text = {
    en: {
      you: 'You', bot: 'Edabot',
      projects: 'Here is what I work on:',
      skills: 'Discord bots, web and app interfaces, a bit of Rust. I also hire, plan and lead teams.',
      contact: 'Write to me here:',
    },
    cs: {
      you: 'Ty', bot: 'Edabot',
      projects: 'Na tomhle pracuju:',
      skills: 'Discord boti, rozhraní webů a aplikací a trochu Rustu. K tomu nabírám lidi, plánuju a vedu týmy.',
      contact: 'Napiš mi sem:',
    },
  };

  let run = 0; // a new run cancels the one before it
  const lang = () => (document.documentElement.lang === 'cs' ? 'cs' : 'en');
  const wait = (ms) => new Promise((done) => setTimeout(done, still ? 0 : ms));
  const make = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  };

  function message(who, isBot) {
    const row = make('div', isBot ? 'msg bot' : 'msg');
    const face = make('span', 'face', isBot ? '' : who[0]);
    face.setAttribute('aria-hidden', 'true');
    if (isBot) face.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 1.500v3" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/><rect x="2.500" y="4.500" width="15" height="12" rx="3.500" fill="#fff"/><circle cx="7" cy="9.800" r="1.500" fill="#2f3ce6"/><circle cx="13" cy="9.800" r="1.500" fill="#2f3ce6"/><path d="M7.500 13.400h5" stroke="#2f3ce6" stroke-width="1.500" stroke-linecap="round"/></svg>';
    const body = make('div');
    const said = make('div', 'said');
    body.append(make('b', '', who), said);
    row.append(face, body);
    log.append(row);
    while (log.children.length > 6) log.firstChild.remove();
    return said;
  }

  function answer(command) {
    const l = lang(), parts = [make('span', '', text[l][command])];
    if (command === 'projects') {
      const list = make('ul');
      projects.forEach(([src, name, className]) => {
        const item = make('li'), img = make('img', className);
        img.src = src; img.alt = '';
        item.append(img, make('span', '', name[l] || name));
        list.append(item);
      });
      parts.push(list);
    }
    if (command === 'contact') {
      const list = make('ul');
      [['mailto:hello@marekpopovsky.com', 'hello@marekpopovsky.com'], [DISCORD, 'Discord']].forEach(([href, label]) => {
        const item = make('li'), a = make('a', '', label);
        a.href = href; item.append(a); list.append(item);
      });
      parts.push(list);
    }
    return parts;
  }

  async function ask(button, id) {
    const command = button.textContent;
    for (let i = 1; i <= command.length; i++) {
      typed.textContent = command.slice(0, i);
      await wait(55);
      if (id !== run) return;
    }
    await wait(350);
    if (id !== run) return;
    typed.textContent = '';
    message(text[lang()].you, false).textContent = command;
    await wait(450);
    if (id !== run) return;
    const said = message(text[lang()].bot, true);
    if (!still) {
      const dots = make('span', 'dots');
      dots.append(make('i'), make('i'), make('i'));
      said.append(dots);
      await wait(900);
      if (id !== run) return;
    }
    said.replaceChildren(...answer(button.dataset.command));
  }

  async function play() {
    const id = ++run;
    log.removeAttribute('aria-live');
    log.replaceChildren(); typed.textContent = '';
    await wait(500);
    for (const button of still ? buttons.slice(0, 1) : buttons) {
      if (id !== run) return;
      await ask(button, id);
      await wait(2600);
    }
  }

  buttons.forEach((button) => button.addEventListener('click', () => {
    log.setAttribute('aria-live', 'polite');
    log.querySelectorAll('.dots').forEach((d) => d.closest('.msg').remove());
    typed.textContent = '';
    ask(button, ++run);
  }));
  addEventListener('languagechange-page', () => {
    if (lang() === 'cs') { chat.dataset.labelEn ||= chat.getAttribute('aria-label'); chat.setAttribute('aria-label', chat.dataset.labelCs); }
    else if (chat.dataset.labelEn) chat.setAttribute('aria-label', chat.dataset.labelEn);
    play();
  });
})();
