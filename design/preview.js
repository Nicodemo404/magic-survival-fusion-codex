// Redesign preview: phone / desktop switch, palette switch for the desktop mock, and fitting the 1280px mock.
(() => {
  const phoneView = document.getElementById('phone-view');
  const deskView = document.getElementById('desktop-view');
  const stage = document.getElementById('desk-stage');
  const desk = document.getElementById('desk');
  const deskD = document.getElementById('desk-d');
  desk.hidden = true; // D is shown first

  function fitDesk() {
    if (deskView.hidden) return;
    const width = stage.clientWidth - 48;
    const scale = Math.min(1, width / 1280);
    desk.style.transform = `scale(${scale})`;
    deskD.style.transform = `scale(${scale})`;
    stage.style.height = `${Math.ceil(800 * scale) + 32}px`;
  }

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const desktop = btn.dataset.view === 'desktop';
      phoneView.hidden = desktop;
      deskView.hidden = !desktop;
      document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b === btn));
      fitDesk();
    });
  });

  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const own = btn.dataset.theme === 'd';
      deskD.hidden = !own;
      desk.hidden = own;
      if (!own) {
        desk.classList.remove('theme-a', 'theme-b', 'theme-c');
        desk.classList.add(`theme-${btn.dataset.theme}`);
      }
      document.querySelectorAll('[data-theme]').forEach((b) => b.classList.toggle('on', b === btn));
    });
  });

  document.querySelectorAll('[data-art]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.body.classList.toggle('art-blend', btn.dataset.art === 'blend');
      document.querySelectorAll('[data-art]').forEach((b) => b.classList.toggle('on', b === btn));
    });
  });

  window.addEventListener('resize', fitDesk);
})();
