(() => {
  const scene = document.querySelector('.crt-scene');
  const cabinet = scene.querySelector('.crt-cabinet');
  const screen = scene.querySelector('.crt-screen');
  const housing = screen.parentElement;
  const finish = screen.querySelector('.crt-glass-finish');
  const slider = document.querySelector('#case-angle');
  const angleLabel = document.querySelector('.turntable output');
  const windows = [...screen.querySelectorAll('[data-window]')];
  const launch = scene.querySelector('.crt-launch');
  const menuButton = screen.querySelector('.desk-menu-toggle');
  const menu = screen.querySelector('.desk-menu');
  const dialog = document.querySelector('.desk-dialog');
  const expand = document.querySelector('.desk-expand');
  const frame = dialog.querySelector('.desk-frame');
  const returnButton = dialog.querySelector('.desk-return');
  const workspaceBar = screen.querySelector('.desk-bar');
  const placements = new WeakMap();
  let focusOrigin;
  const active = [];
  const opener = new Map();
  let angleFrame = 0;

  function renderAngle() {
    angleFrame = 0;
    const yaw = Number(slider.value);
    housing.inert = Math.abs(yaw) > 85;
    cabinet.style.transform = `rotateX(-8deg) rotateY(${yaw}deg)`;
    finish.style.setProperty('--reflection-x', 24 + 36 * Math.sin((yaw * Math.PI) / 180) + '%');
    angleLabel.value = slider.value.replace('-', '−') + '°';
    slider.setAttribute('aria-valuetext', slider.value + ' degrees');
    scene.dispatchEvent(new CustomEvent('workstation-turn', { detail: yaw }));
  }
  function faceFront() {
    if (angleFrame) cancelAnimationFrame(angleFrame);
    slider.value = 0;
    renderAngle();
  }
  slider.addEventListener('input', () => {
    if (!angleFrame) angleFrame = requestAnimationFrame(renderAngle);
  });
  document.querySelector('.turn-front').onclick = faceFront;
  renderAngle();

  function toggleMenu(open) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
  }
  menuButton.onclick = () => toggleMenu(menu.hidden);
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !e.target.closest('.desk-menu,.desk-menu-toggle')) toggleMenu(false);
  });
  function raise(win) {
    const index = active.indexOf(win);
    if (index >= 0) active.splice(index, 1);
    active.push(win);
    active.forEach((item, i) => (item.style.zIndex = String(5 + i)));
  }
  function close(win, restore = true) {
    win.hidden = true;
    if (win.dataset.window === 'reader') win.dispatchEvent(new Event('readerclose'));
    const index = active.indexOf(win);
    if (index >= 0) active.splice(index, 1);
    if (win.dataset.window === 'profile') launch.setAttribute('aria-expanded', 'false');
    const from = opener.get(win);
    if (restore) {
      const fallback = dialog.open && !screen.contains(from) ? returnButton : menuButton;
      const target =
        !from || from.closest('[hidden], [inert]') || (dialog.open && !screen.contains(from))
          ? fallback
          : from;
      target.focus({ preventScroll: true });
    }
  }
  function openApp(name, origin) {
    if (name === 'featured') {
      toggleMenu(false);
      openArchiveEntry(featuredIndex);
      return;
    }
    if (name !== 'globe' && !dialog.open && matchMedia('(max-width:820px)').matches) expand.click();
    toggleMenu(false);
    if (name === 'globe') {
      if (!dialog.open && Math.abs(Number(slider.value)) > 70) faceFront();
      [...active].forEach((win) => close(win, false));
      screen.querySelector('.globe-view').focus({ preventScroll: true });
      return;
    }
    const win = windows.find((w) => w.dataset.window === (name === 'contact' ? 'profile' : name));
    if (!win) return;
    opener.set(win, origin);
    win.hidden = false;
    positionWindow(win);
    raise(win);
    if (win.dataset.window === 'profile') {
      launch.setAttribute('aria-expanded', 'true');
      win.querySelector(name === 'contact' ? '[data-tab="contact"]' : '[data-tab="whoami"]').click();
    }
    // Focus the command line on launch, otherwise the window close control.
    win
      .querySelector(name === 'shell' ? '.commandline input' : '.crt-close')
      .focus({ preventScroll: true });
  }
  screen.addEventListener('click', (e) => {
    const shortcut = e.target.closest('[data-app]');
    if (shortcut) openApp(shortcut.dataset.app, shortcut);
  });
  launch.onclick = () => openApp('profile', launch);

  const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
  const mode = () => (dialog.open ? 'expanded' : 'embedded');

  function windowBounds(win) {
    const minTop = workspaceBar.offsetHeight + 2;
    return {
      minTop,
      maxLeft: Math.max(2, screen.clientWidth - win.offsetWidth - 2),
      maxTop: Math.max(minTop, screen.clientHeight - win.offsetHeight - 2),
    };
  }
  function positionWindow(win) {
    if (win.hidden || win.classList.contains('desk-max')) return;
    const point = placements.get(win)?.[mode()];
    win.style.left = win.style.top = '';
    const { minTop, maxLeft, maxTop } = windowBounds(win);
    const left = point ? 2 + point.x * (maxLeft - 2) : win.offsetLeft;
    const top = point ? minTop + point.y * (maxTop - minTop) : win.offsetTop;
    win.style.left = clamp(left, 2, maxLeft) + 'px';
    win.style.top = clamp(top, minTop, maxTop) + 'px';
  }

  function dragWindow(event) {
    if (event.button !== 0 || !event.isPrimary || event.target.closest('button')) return;
    const bar = event.currentTarget,
      win = bar.parentElement;
    if (win.classList.contains('desk-max')) return;
    const r = screen.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const sx = screen.clientWidth / r.width,
      sy = screen.clientHeight / r.height;
    const x = event.clientX,
      y = event.clientY,
      l = win.offsetLeft,
      t = win.offsetTop;
    const { minTop, maxLeft, maxTop } = windowBounds(win);
    const layout = mode();
    let dx = 0,
      dy = 0,
      raf = 0;
    function paint() {
      raf = 0;
      if (mode() !== layout) return;
      const left = clamp(l + dx * sx, 2, maxLeft),
        top = clamp(t + dy * sy, minTop, maxTop);
      win.style.left = left + 'px';
      win.style.top = top + 'px';
      const modes = placements.get(win) || {};
      modes[layout] = {
        x: (left - 2) / Math.max(1, maxLeft - 2),
        y: (top - minTop) / Math.max(1, maxTop - minTop),
      };
      placements.set(win, modes);
    }
    function move(e) {
      if (e.pointerId !== event.pointerId) return;
      dx = e.clientX - x;
      dy = e.clientY - y;
      if (!raf) raf = requestAnimationFrame(paint);
    }
    bar.setPointerCapture(event.pointerId);
    bar.addEventListener('pointermove', move);
    bar.addEventListener(
      'lostpointercapture',
      () => {
        bar.removeEventListener('pointermove', move);
        if (raf) {
          cancelAnimationFrame(raf);
          paint();
        }
      },
      { once: true },
    );
  }
  for (const win of windows) {
    win.addEventListener('pointerdown', () => raise(win));
    win.addEventListener('focusin', () => raise(win));
    win.querySelector('.crt-close').onclick = () => close(win);
    const size = win.querySelector('.desk-size');
    size.onclick = () => {
      const full = win.classList.toggle('desk-max');
      size.setAttribute('aria-pressed', String(full));
      size.setAttribute('aria-label', (full ? 'Restore ' : 'Maximize ') + win.getAttribute('aria-label'));
      size.textContent = full ? '❐' : '□';
      positionWindow(win);
    };
    win.querySelector('.terminal-titlebar').addEventListener('pointerdown', dragWindow);
  }
  if (window.ResizeObserver) new ResizeObserver(() => windows.forEach(positionWindow)).observe(screen);
  else window.addEventListener('resize', () => windows.forEach(positionWindow));
  screen.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!menu.hidden) {
      e.preventDefault();
      toggleMenu(false);
      menuButton.focus();
    } else if (active.length) {
      e.preventDefault();
      close(active[active.length - 1]);
    }
  });

  expand.onclick = () => {
    if (dialog.open) return;
    focusOrigin = document.activeElement;
    toggleMenu(false);
    if (Math.abs(+slider.value) > 70) faceFront();
    frame.append(screen);
    dialog.showModal();
    windows.forEach(positionWindow);
    returnButton.focus({ preventScroll: true });
  };
  returnButton.onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    toggleMenu(false);
    [...active].forEach((w) => close(w, false));
    housing.insertBefore(screen, launch);
    windows.forEach(positionWindow);
    if (focusOrigin?.matches('.record') && !focusOrigin.isConnected)
      focusOrigin =
        document.querySelector('.record[data-file="' + focusOrigin.dataset.file + '"]') ||
        document.getElementById('reports');
    const target =
      focusOrigin?.isConnected &&
      !focusOrigin.closest('[hidden],[inert]') &&
      focusOrigin !== document.body &&
      focusOrigin.getClientRects().length
        ? focusOrigin
        : expand;
    target.focus({ preventScroll: true });
    focusOrigin = null;
  });

  const files = screen.querySelector('.desk-files');
  for (const [index, entry] of entries.entries()) {
    const item = document.createElement('button');
    const title = document.createElement('span'),
      date = document.createElement('small');
    title.textContent = entry.title;
    date.textContent = entry.date;
    item.append(title, date);
    files.append(item);
    item.onclick = () => {
      openArchiveEntry(index);
    };
  }
  const note = screen.querySelector('textarea'),
    status = screen.querySelector('.note-status');
  try {
    note.value = localStorage.getItem('workstation-note') || '';
  } catch {
    status.textContent = 'Session note';
  }
  note.addEventListener('input', () => {
    try {
      localStorage.setItem('workstation-note', note.value);
    } catch {
      status.textContent = 'Session note';
    }
  });
  const clock = screen.querySelector('time'),
    format = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  function tick() {
    const now = new Date();
    clock.textContent = format.format(now);
    clock.dateTime = now.toISOString();
    setTimeout(tick, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
  }
  tick();
  function openLink(hash) {
    if (!['#contact', '#about', '#terminal'].includes(hash)) return;
    if (!dialog.open) expand.click();
    openApp(hash === '#contact' ? 'contact' : 'profile', launch);
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash) openLink(link.hash);
  });
  window.addEventListener('hashchange', () => openLink(location.hash));
  if (location.hash) openLink(location.hash);

  // Safari's software keyboard reduces the visual viewport, not the layout viewport.
  const vv = window.visualViewport;
  function fitKeyboard() {
    if (!vv || !dialog.open) return;
    const typing =
      screen.contains(document.activeElement) && document.activeElement.matches('textarea,input');
    const shrunk = typing && vv.scale === 1 && vv.height + 80 < innerHeight;
    dialog.classList.toggle('typing', shrunk);
    if (shrunk) {
      dialog.style.setProperty('--keyboard-height', Math.floor(vv.height) + 'px');
      dialog.style.setProperty('--keyboard-offset', Math.round(vv.offsetTop) + 'px');
    }
  }
  vv?.addEventListener('resize', fitKeyboard);
  vv?.addEventListener('scroll', fitKeyboard);
  screen.addEventListener('focusin', fitKeyboard);
  screen.addEventListener('focusout', () => requestAnimationFrame(fitKeyboard));
  dialog.addEventListener('close', () => dialog.classList.remove('typing'));
  window.launchDesk = (name, origin = document.activeElement) => {
    if (!dialog.open && Math.abs(+slider.value) > 60) faceFront();
    openApp(name, origin);
  };
  document.querySelectorAll('[data-launch]').forEach((b) =>
    b.addEventListener('click', () => {
      const name = b.dataset.launch;
      if (name !== 'globe' && !dialog.open) expand.click();
      openApp(name, b);
      if (name === 'globe' && !dialog.open) scene.scrollIntoView({ block: 'center' });
    }),
  );
  document.querySelectorAll('a[href="#about"],a[href="#contact"]').forEach((link) =>
    link.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLink(link.hash);
    }),
  );
})();
