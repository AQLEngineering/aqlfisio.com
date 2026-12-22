/* AQL Fisio — consent-gated demo booking measurement (Google Ads only). */
(() => {
  'use strict';
  const self = document.currentScript;
  const config = Object.freeze({
    // Populate only with the verified Google Ads web conversion action.
    enabled: true,
    tagId: 'AW-18651238379',
    conversionLabel: 'fw6wCOe-zNIdEOufzb1F'
  });
  const active = config.enabled && /^AW-\d+$/.test(config.tagId) && /^[\w-]+$/.test(config.conversionLabel);
  if (!active || !self || document.documentElement.dataset.aqlAdsConsentReady) return;
  document.documentElement.dataset.aqlAdsConsentReady = '1';
  const marketing = self.dataset.measure === 'marketing';
  const language = document.documentElement.lang.toLowerCase().startsWith('es') ? 'es' : 'pt';
  const words = {
    pt: {
      preferences: 'Preferências de cookies', title: 'Medição de publicidade (opcional)',
      description: 'Com a sua autorização, medimos se os anúncios Google levam a uma demonstração agendada. A Google poderá receber identificadores de anúncios e dados técnicos. Não enviamos dados de contacto, informação clínica ou conteúdo da reserva à Google. Pode recusar sem perder funcionalidades.',
      accept: 'Aceitar medição', reject: 'Recusar medição', privacy: 'Privacidade e cookies', privacyUrl: '/privacidade/',
      booking: 'Agendar apresentação', close: 'Fechar', bookingHint: 'Escolha o horário que lhe convém. A reserva é efetuada através do Calendly.',
      fallback: 'Abrir diretamente no Calendly', loading: 'A carregar a agenda…', unavailable: 'Não foi possível carregar a agenda aqui. Pode abrir o Calendly diretamente.',
      scheduled: 'Demonstração agendada. Obrigado!'
    },
    es: {
      preferences: 'Preferencias de cookies', title: 'Medición publicitaria (opcional)',
      description: 'Con tu permiso, medimos si los anuncios de Google llevan a una demostración reservada. Google puede recibir identificadores de anuncios y datos técnicos. No enviamos datos de contacto, información clínica ni el contenido de la reserva a Google. Puedes rechazar la medición sin perder funcionalidades.',
      accept: 'Aceptar medición', reject: 'Rechazar medición', privacy: 'Privacidad y cookies', privacyUrl: '/es/privacidad/',
      booking: 'Reservar una demo', close: 'Cerrar', bookingHint: 'Elige el horario que más te convenga. La reserva se realiza a través de Calendly.',
      fallback: 'Abrir directamente en Calendly', loading: 'Cargando la agenda…', unavailable: 'No se ha podido cargar la agenda aquí. Puedes abrir Calendly directamente.',
      scheduled: 'Demostración reservada. ¡Gracias!'
    }
  }[language];
  const storageKey = 'aql-fisio-ads-consent-v1';
  const maxAge = 180 * 24 * 60 * 60 * 1000;
  let mode = '';
  let tagLoaded = false;
  let calendarLoader;
  let booking = null;
  let banner = null;
  let previousFocus = null;
  const calendarUrl = 'https://calendly.com/alberto-moreira-aqlengineering/30min';
  const safeQuery = new Set(['gclid','gbraid','wbraid','gclsrc','gad_source','gad_campaignid','utm_source','utm_medium','utm_campaign','utm_content','utm_term','v']);
  function safeMarketingURL() {
    // Don't load a tag on links carrying unexpected query parameters or contact information.
    const url = new URL(location.href);
    return [...url.searchParams].every(([key,value]) => safeQuery.has(key) && /^[A-Za-z0-9._~ -]{1,350}$/.test(value));
  }
  function storedMode() {
    try {
      const row = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (row && (row.choice === 'granted' || row.choice === 'denied') &&
          Number.isFinite(row.at) && row.at <= Date.now() && Date.now() - row.at < maxAge) {
        return row.choice;
      }
    } catch { /* storage disabled: no durable permission */ }
    return '';
  }
  function writeChoice(choice) {
    mode = choice;
    try { localStorage.setItem(storageKey, JSON.stringify({choice, at: Date.now()})); } catch {}
  }
  function gtag() { window.dataLayer.push(arguments); }
  function startGoogle() {
    if (!marketing || mode !== 'granted' || storedMode() !== 'granted' || tagLoaded || !safeMarketingURL()) return;
    if (window.gtag || document.querySelector('script[src*="googletagmanager.com"]')) return; // avoid double install
    tagLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent','default',{
      ad_storage:'denied', analytics_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'
    });
    gtag('consent','update',{
      ad_storage:'granted', analytics_storage:'denied', ad_user_data:'granted', ad_personalization:'denied'
    });
    gtag('set', 'allow_google_signals', false);
    gtag('set', 'allow_ad_personalization_signals', false);
    gtag('js', new Date());
    const publicURL = new URL(location.pathname, location.origin);
    for (const key of ['gclid','gbraid','wbraid','gclsrc','gad_source','gad_campaignid']) {
      const value = new URL(location.href).searchParams.get(key);
      if (value) publicURL.searchParams.set(key, value);
    }
    gtag('config',config.tagId,{allow_google_signals:false,allow_ad_personalization_signals:false,
      send_page_view:false,page_location:publicURL.href,page_referrer:''});
    const js = document.createElement('script');
    js.async = true;
    js.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(config.tagId);
    document.head.append(js);
  }
  function removeAdsCookies() {
    // Google's conversion linker can also retain ad-click data in _gcl_ls.
    try {
      for (let i=localStorage.length-1;i>=0;i--) {
        const key=localStorage.key(i);
        if (/^_(?:gcl_|gac_)/.test(key||'')) localStorage.removeItem(key);
      }
    } catch {}
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim();
      if (!/^_(?:gcl_|gac_)/.test(name)) continue;
      for (const domain of ['', ';domain=' + location.hostname, ';domain=.aqlfisio.com']) {
        document.cookie = name + '=; Max-Age=0; Path=/' + domain + '; SameSite=Lax';
      }
    }
  }
  function applyChoice(choice, persist = true) {
    const hadTag = tagLoaded;
    if (persist) writeChoice(choice); else mode = choice;
    hideBanner();
    if (choice === 'granted') { startGoogle(); return; }
    removeAdsCookies();
    // A prior opt-in may have loaded a library that owns its own listeners.
    // Send a withdrawal state only if it was actually loaded, then reload to unload it.
    if (hadTag) {
      gtag('consent','update',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      location.reload();
    }
  }
  function el(name, cls, content) {
    const item = document.createElement(name);
    if (cls) item.className = cls;
    if (content) item.textContent = content;
    return item;
  }
  function makeButton(text, cls, action) {
    const item = el('button',cls,text);
    item.type = 'button';
    item.addEventListener('click',action);
    return item;
  }
  function showBanner() {
    if (!banner) {
      banner = el('aside','aql-consent-panel');
      banner.setAttribute('role','region');
      banner.setAttribute('aria-labelledby','aql-consent-title');
      const heading = el('h2','',words.title);
      heading.id = 'aql-consent-title';
      const detail = el('p','',words.description);
      const policy = el('a','aql-consent-policy',words.privacy); policy.href = words.privacyUrl;
      const group = el('div','aql-consent-actions');
      // Identical button visual weight, no preselection, no scrolling prerequisite.
      group.append(makeButton(words.reject,'aql-consent-button',()=>applyChoice('denied')),
                   makeButton(words.accept,'aql-consent-button',()=>applyChoice('granted')));
      banner.append(heading,detail,policy,group);
      document.body.append(banner);
    }
    banner.hidden = false;
  }
  function hideBanner(){ if(banner) banner.hidden = true; }
  function addPreferences() {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const target = footer.querySelector('nav[aria-label]') || footer.lastElementChild || footer;
    const button = makeButton(words.preferences,'aql-consent-preferences',() => {
      showBanner();
      if (banner) banner.querySelector('button').focus();
    });
    target.append(button);
  }
  function loadCalendly() {
    if (window.Calendly && typeof window.Calendly.initInlineWidget === 'function') return Promise.resolve();
    if (!calendarLoader) calendarLoader = new Promise((resolve,reject) => {
      const js = document.createElement('script');
      js.async = true;
      js.src = 'https://assets.calendly.com/assets/external/widget.js';
      js.addEventListener('load',() => {
        if (window.Calendly && typeof window.Calendly.initInlineWidget === 'function') resolve();
        else { calendarLoader = null; reject(new Error('Calendly unavailable')); }
      },{once:true});
      js.addEventListener('error',() => { calendarLoader = null; js.remove(); reject(new Error('Calendly unavailable')); },{once:true});
      document.head.append(js);
    });
    return calendarLoader;
  }
  function disposeBooking() {
    const current = booking;
    if(!current) return;
    booking = null;
    current.dialog.remove();
    previousFocus?.focus?.();
    previousFocus = null;
  }
  function openBooking(anchor) {
    if (booking) return;
    if (typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function') {
      location.assign(calendarUrl);
      return;
    }
    previousFocus = anchor;
    const dialog = el('dialog','aql-booking-dialog');
    dialog.setAttribute('aria-labelledby','aql-booking-title');
    const head = el('div','aql-booking-header');
    const heading = el('h2','',words.booking); heading.id = 'aql-booking-title';
    const close = makeButton(words.close,'aql-booking-close',()=>dialog.close());
    head.append(heading,close);
    const description=el('p','aql-booking-description',words.bookingHint);
    const status = el('p','aql-booking-status',words.loading); status.setAttribute('role','status');
    const host = el('div','aql-booking-calendar');
    const fallback = el('a','aql-booking-fallback',words.fallback); fallback.href = calendarUrl;
    fallback.target='_blank'; fallback.rel='noopener noreferrer';
    const prefs = makeButton(words.preferences,'aql-booking-preferences',()=>{dialog.close();showBanner();if(banner)banner.querySelector('button').focus();});
    const controls = el('div','aql-booking-footer'); controls.append(fallback,prefs);
    dialog.append(head,description,status,host,controls);
    document.body.append(dialog);
    const current = {dialog,host,status,converted:false};
    booking=current;
    dialog.addEventListener('close',()=>{ if (booking===current) disposeBooking(); },{once:true});
    try { dialog.showModal(); } catch { disposeBooking(); location.assign(calendarUrl); return; }
    loadCalendly().then(()=>{
      if(booking!==current)return;
      // Do not pass names, UTM, ad-click identifiers or other contact data into Calendly.
      // Keep Calendly's own cookie/privacy controls visible.
      window.Calendly.initInlineWidget({url:calendarUrl,parentElement:host});
      const frame=host.querySelector('iframe');
      if(frame) frame.title=words.booking;
      status.textContent='';
    }).catch(()=>{if(booking===current)status.textContent=words.unavailable;});
  }
  function isCalendarLink(anchor) {
    try {
      const url = new URL(anchor.href);
      return url.origin === 'https://calendly.com' && url.pathname.replace(/\/$/,'') === '/alberto-moreira-aqlengineering/30min' && !url.search && !url.hash;
    } catch {return false;}
  }
  // Existing direct links remain functional with no JS, no consent or modified clicks.
  document.addEventListener('click',(event)=>{
    if(!marketing || mode!=='granted' || !tagLoaded || event.defaultPrevented ||
       (event.button!==undefined && event.button!==0) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const anchor=event.target?.closest?.('a[href]');
    if(!anchor || !isCalendarLink(anchor))return;
    if(window.self!==window.top)return; // don't interfere with embedded site previews
    event.preventDefault();
    openBooking(anchor);
  });
  window.addEventListener('message',(event)=>{
    if (!booking || !tagLoaded || mode!=='granted' || storedMode()!=='granted' || booking.converted ||
        event.origin!=='https://calendly.com' || event.data?.event!=='calendly.event_scheduled') return;
    const frame = booking.host.querySelector('iframe');
    if (!frame || event.source!==frame.contentWindow) return;
    // Trust only the official, visible Calendly booking iframe's completion event.
    // Never inspect or forward its payload (which may contain invitation identifiers).
    booking.converted=true;
    booking.status.textContent=words.scheduled;
    gtag('event','conversion',{send_to:config.tagId+'/'+config.conversionLabel});
  });
  function syncChoice() {
    const choice=storedMode();
    if(choice!==mode){
      if(choice)applyChoice(choice,false);
      else if(mode && tagLoaded)applyChoice('',false);
      else {mode='';if(marketing)showBanner();}
    }
  }
  window.addEventListener('storage',(event)=>{if(event.key===storageKey || event.key===null)syncChoice();});
  window.addEventListener('focus',syncChoice);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncChoice();});
  mode=storedMode();
  addPreferences();
  if(mode==='granted')startGoogle();
  else {removeAdsCookies();if(!mode && marketing)showBanner();}
})();