/* Spanish standalone pages reuse the product site's navigation styles, without
 * loading the Portuguese marketing app, which would replace the static links. */
(() => {
  const nav = document.querySelector('.aql-site-nav');
  const menu = nav?.querySelector('.aql-nav-toggle');
  const desktop = nav?.querySelector('.aql-nav-desktop');
  if (!menu || !desktop) return;

  const overlay = document.createElement('button');
  overlay.type = 'button';
  overlay.className = 'aql-nav-scrim';
  overlay.setAttribute('aria-label', 'Cerrar navegación');
  overlay.tabIndex = -1;
  overlay.hidden = true;
  overlay.style.display = "none";

  const panel = document.createElement('div');
  panel.className = 'aql-nav-mobile';
  panel.id = 'mobile-navigation';
  panel.hidden = true;
  panel.style.display = "none";
  const links = document.createElement('div');
  links.className = 'aql-nav-links';
  for (const child of desktop.children) {
    const link = child.cloneNode(true);
    link.removeAttribute('style');
    links.append(link);
  }
  panel.append(links);
  nav.append(overlay, panel);

  function setOpen(open, restoreFocus = false) {
    panel.hidden = overlay.hidden = !open;
    panel.style.display = overlay.style.display = open ? "" : "none";
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (open) panel.querySelector('summary, a[href]')?.focus();
    else {
      panel.querySelectorAll('details[open]').forEach(item => { item.open = false; });
      if (restoreFocus) menu.focus();
    }
  }
  menu.addEventListener('click', () => setOpen(panel.hidden, !panel.hidden));
  overlay.addEventListener('click', () => setOpen(false, true));
  panel.addEventListener('click', event => {
    if (event.target.closest('a[href]')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      setOpen(false, true);
    }
  });
  matchMedia('(min-width: 1281px)').addEventListener('change', event => {
    if (event.matches && !panel.hidden) setOpen(false);
  });
})();
