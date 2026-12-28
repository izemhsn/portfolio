const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// On a reload or a return, the browser goes back to the old scroll position, which
// needs every section laid out (see content-visibility in styles.css).
if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') {
  document.documentElement.classList.add('is-restored');
}

/* ------------------------------------------------------------
   Mobile menu
   ------------------------------------------------------------ */
(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.site-nav');
  const menuLabel = document.querySelector('.menu-label');
  const background = [document.querySelector('.brand'), document.querySelector('#main')];

  function closeMenu(restoreFocus = false) {
    menuButton.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
    menuLabel.textContent = 'Menu';
    document.body.style.overflow = '';
    background.forEach((el) => { el.inert = false; });
    if (restoreFocus) menuButton.focus();
  }

  function openMenu() {
    menuButton.setAttribute('aria-expanded', 'true');
    navigation.classList.add('is-open');
    menuLabel.textContent = 'Close';
    document.body.style.overflow = 'hidden';
    background.forEach((el) => { el.inert = true; });
    navigation.querySelector('a').focus();
  }

  menuButton.addEventListener('click', () => {
    if (menuButton.getAttribute('aria-expanded') === 'true') closeMenu();
    else openMenu();
  });

  navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => closeMenu()));

  document.addEventListener('keydown', (event) => {
    if (!navigation.classList.contains('is-open')) return;
    if (event.key === 'Escape') return closeMenu(true);
    if (event.key !== 'Tab') return;

    const focusable = [menuButton, ...navigation.querySelectorAll('a')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.matchMedia('(min-width: 981px)').addEventListener('change', (event) => {
    if (event.matches && navigation.classList.contains('is-open')) closeMenu();
  });
})();

/* ------------------------------------------------------------
   Header: turns into a solid bar once the page scrolls
   ------------------------------------------------------------ */
(() => {
  const header = document.querySelector('.site-header');
  let ticking = false;
  const update = () => {
    header.classList.toggle('is-stuck', window.scrollY > 24);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
  // Wait a frame: reading scrollY now would force an early layout during load.
  requestAnimationFrame(update);
})();

/* ------------------------------------------------------------
   Homepage hero: the 3D scene tilts towards the mouse
   ------------------------------------------------------------ */
(() => {
  const area = document.querySelector('.stage-area');
  if (!area || reduceMotion) return;
  const stage = area.querySelector('.stage');

  // Mouse only: on a touch screen the tilt would jump on every tap and stay there.
  area.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const r = area.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width - 0.5;
    const y = (event.clientY - r.top) / r.height - 0.5;
    stage.style.setProperty('--rx', `${Math.round(8 - y * 14)}deg`);
    stage.style.setProperty('--ry', `${Math.round(-16 + x * 26)}deg`);
  });
  area.addEventListener('pointerleave', () => {
    stage.style.removeProperty('--rx');
    stage.style.removeProperty('--ry');
  });
})();

/* ------------------------------------------------------------
   Kitchen Monitor case study: tap an order to mark it done, tap again to undo
   ------------------------------------------------------------ */
(() => {
  const kds = document.querySelector('.kds');
  if (!kds) return;
  const orders = [...kds.querySelectorAll('.tk')];
  const count = kds.querySelector('.kds-count');
  const isDone = (order) => order.getAttribute('aria-pressed') === 'true';
  const updateCount = () => { count.textContent = `${orders.filter((order) => !isDone(order)).length} open`; };

  orders.forEach((order) => order.addEventListener('click', () => {
    order.setAttribute('aria-pressed', String(!isDone(order)));
    updateCount();
  }));
  kds.querySelector('.kds-reset').addEventListener('click', () => {
    orders.forEach((order) => order.setAttribute('aria-pressed', 'false'));
    updateCount();
  });
})();

/* ------------------------------------------------------------
   Footer: year and local time in Morocco
   ------------------------------------------------------------ */
(() => {
  const timeEl = document.querySelector('#local-time');
  document.querySelector('#year').textContent = new Date().getFullYear();

  // Creating the time formatter is slow (about 100 ms on a phone), so the clock
  // starts only when the footer is about to scroll into view, or on print.
  let started = false;
  const startClock = () => {
    if (started) return;
    started = true;
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const update = () => { timeEl.textContent = fmt.format(new Date()); };
    update();
    setInterval(update, 30000);
  };

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    startClock();
  }, { rootMargin: '600px 0px' });
  observer.observe(timeEl);
  window.addEventListener('beforeprint', startClock);
})();
