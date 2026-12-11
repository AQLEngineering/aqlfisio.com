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

  // Preserve the Portuguese site's rotating feature deck with Spanish text
  // and explicit playback controls.
  const carousel = document.querySelector('.aql-feature-carousel');
  const stack = carousel?.querySelector('.aql-feature-stack');
  const cards = [...(stack?.querySelectorAll('.aql-feature-card') || [])];
  if (cards.length > 1) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const controls = document.createElement('div'); controls.className = 'aql-es-carousel-controls';
    function make(label, mark) {
      const b = document.createElement('button'); b.type='button'; b.setAttribute('aria-label',label); b.textContent=mark; controls.append(b); return b;
    }
    const prev = make('Función anterior','←'), play = make('Pausar funciones','Pausar'), next = make('Función siguiente','→');
    carousel.append(controls); let current=0, timer=0, playing=!reduced.matches, inView=true, hovered=false;
    const init=()=>{
      cards.forEach((card, i) => {
        const d=(i-current+cards.length)%cards.length;
        card.dataset.position=d===0?'front':d===1?'below':d===cards.length-1?'above':d===cards.length-2?'exit':'waiting';
        card.setAttribute('aria-hidden',String(d!==0));
      });
      stack.setAttribute('aria-live', playing?'off':'polite');
      play.textContent=playing?'Pausar':'Reproducir';
      play.setAttribute('aria-label',playing?'Pausar funciones':'Reproducir funciones');
    };
    function update() {
      clearInterval(timer); init();
      if (playing && inView && !hovered && !document.hidden) timer=setInterval(()=>step(1),4500);
    }
    function step(delta){current=(current+delta+cards.length)%cards.length;init();}
    prev.addEventListener('click',()=>{playing=false;step(-1);update();});
    next.addEventListener('click',()=>{playing=false;step(1);update();});
    play.addEventListener('click',()=>{playing=!playing;update();});
    carousel.addEventListener('pointerenter',()=>{hovered=true;update();});
    carousel.addEventListener('pointerleave',()=>{hovered=false;update();});
    document.addEventListener('visibilitychange',update);
    reduced.addEventListener('change', e=>{if(e.matches)playing=false;update();});
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;update();}).observe(carousel);
    update();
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
