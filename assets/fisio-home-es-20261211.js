(() => {
  'use strict';
  const siteNav = document.querySelector('.aql-site-nav');
  const menuToggle = siteNav?.querySelector('.aql-nav-toggle');
  const panel = siteNav?.querySelector('#mobile-navigation');
  const scrim = siteNav?.querySelector('.aql-nav-scrim');
  const desktop = siteNav?.querySelector('.aql-platform-menu');
  const mobileViewport = matchMedia('(max-width: 1280px)');
  let beforeMenu = '';
  function mobile(open, restoreFocus = true) {
    if (!panel || !menuToggle || !scrim || panel.hidden === !open) return;
    if (open) beforeMenu = document.body.style.overflow;
    panel.hidden = !open; scrim.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = open ? 'hidden' : beforeMenu;
    if (open) panel.querySelector('a')?.focus();
    else if (restoreFocus) menuToggle.focus();
  }
  menuToggle?.addEventListener('click', () => mobile(panel.hidden));
  scrim?.addEventListener('click', () => mobile(false));
  panel?.addEventListener('click', e => { if (e.target.closest('a')) mobile(false); });
  mobileViewport.addEventListener('change', e => { if (!e.matches) mobile(false,false); });
  document.addEventListener('pointerdown', e => { if (desktop?.open && !desktop.contains(e.target)) desktop.open = false; });
  desktop?.addEventListener('click', e => { if (e.target.closest('a')) desktop.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (panel && !panel.hidden) mobile(false);
      if (desktop?.open) { desktop.open = false; desktop.querySelector('summary')?.focus(); }
    }
    if (e.key === 'Tab' && panel && !panel.hidden) {
      const links = [...panel.querySelectorAll('a[href]')];
      const first = menuToggle, last = links.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  });

  // Match the Portuguese carousel's glass stack and 4.6s SVG timing.
  const carousel = document.querySelector('.aql-feature-carousel');
  const stack = carousel?.querySelector('.aql-feature-stack');
  const cards = [...(stack?.querySelectorAll('.aql-feature-card') || [])];
  if (cards.length > 1) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const interval = 4600, n = cards.length;
    const art = cards.map(card => card.querySelector('template')?.content.firstElementChild
      || card.querySelector(':scope > .aql-feature-illustration'));
    let current = 0, timer = null, started = 0, remaining = interval, hovered = false, inView = true;
    function show(i) {
      cards.forEach((card, j) => {
        const d = (j - i + n) % n, active = d === 0;
        card.dataset.position = active ? 'front' : d === 1 ? 'below' : d === n - 1 ? 'above' : d === n - 2 ? 'exit' : 'waiting';
        card.setAttribute('aria-hidden', String(!active));
        const svg = card.querySelector(':scope > .aql-feature-illustration');
        if (svg && !active) svg.remove();
        if (!svg && active && art[j]) card.append(art[j].cloneNode(true));
      });
    }
    function sync() {
      const paused = reduced.matches || hovered || !inView || document.hidden;
      carousel.dataset.paused = String(paused);
      stack.setAttribute('aria-live', reduced.matches ? 'polite' : 'off');
      if (paused && timer !== null) {
        clearTimeout(timer);
        timer = null;
        remaining = Math.max(0, remaining - (performance.now() - started));
      } else if (!paused && timer === null) {
        started = performance.now();
        timer = setTimeout(() => {
          timer = null;
          remaining = interval;
          current = (current + 1) % n;
          show(current);
          sync();
        }, remaining);
      }
    }
    carousel.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = true; sync(); } });
    carousel.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovered = false; sync(); } });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting; sync();
    }).observe(carousel);
    show(current);
    sync();
  }

  // Keep the advertised campaign in step with the existing cutoff, including a
  // tab left open over New Year. Do not change any prices or checkout links.
  const expires=Date.UTC(2027,0,1);
  function refreshOffer() {
    if (Date.now() < expires) return;
    const campaign=document.querySelector('.adoption-campaign');
    if (!campaign || campaign.hidden) return;
    campaign.hidden=true;
    document.querySelectorAll('.price-card').forEach(card=>{
      const standard=card.querySelector('.plan-standard-price'), price=card.querySelector('.plan-price'), billing=card.querySelector('.billing');
      const amount=standard?.textContent.match(/\d+,\d+/)?.[0];
      if (!amount || !price || !billing) return;
      const currency=document.createElement('span'); currency.textContent=' €';
      price.replaceChildren(amount,currency); billing.textContent='/mes + IVA'; standard.hidden=true;
    });
  }
  refreshOffer();
  if (expires > Date.now() && expires-Date.now() < 2147483647) setTimeout(refreshOffer,expires-Date.now());
})();
