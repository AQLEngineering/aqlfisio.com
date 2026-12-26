/* Only the public, activated catalog is used. Static HTML is the existing fallback. */
(() => {
  const endpoint = 'https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/fisio-commercial-catalog/catalog'
  const appVersionEndpoint = 'https://aqlapps.com/version.json'
  const minimumAppVersion = [1,15,575]
  function appReady(payload) {
    const version=payload?.apps?.fisio
    if(typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) return false
    const parts=version.split('.').map(Number)
    if(parts.some(v=>!Number.isSafeInteger(v))) return false
    for(let i=0;i<minimumAppVersion.length;i++){
      if(parts[i]!==minimumAppVersion[i]) return parts[i]>minimumAppVersion[i]
    }
    return true
  }
  const ids = ['gabinete', 'clinic', 'care', 'intelligence']
  const es = document.documentElement.lang === 'es-ES'
  const locale = es ? 'es-ES' : 'pt-PT'
  const t = (pt, spanish) => es ? spanish : pt
  const unit = t('mês', 'mes')
  const money = n => new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(n/100)
  const number = n => new Intl.NumberFormat(locale).format(n)
  const date = n => new Intl.DateTimeFormat(locale,{dateStyle:'short',timeZone:'UTC'}).format(new Date(n+'T00:00:00Z'))
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon',year:'numeric',month:'2-digit',day:'2-digit'}).format()
  const integer = n => Number.isSafeInteger(n) && n >= 0
  const iso = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v
  function validate(payload) {
    if (payload?.mode !== 'published' || typeof payload.catalog?.revision !== 'string' ||
      !payload.catalog.revision || !Array.isArray(payload.catalog.plans) || payload.catalog.plans.length !== 4) return null
    const plans = ids.map(id=>payload.catalog.plans.find(p=>p?.id===id))
    if (plans.some(p=>!p || typeof p.name !== 'string' || !p.name.trim() ||
      !integer(p.normalCents) || p.normalCents <= 0 ||
      !integer(p.communications) || !integer(p.lia) ||
      (p.promoCents != null && (!integer(p.promoCents) || p.promoCents > p.normalCents ||
        !integer(p.promoMonths) || p.promoMonths < 1 || !iso(p.promoStarts) || !iso(p.promoEnds) || p.promoStarts > p.promoEnds)))) return null
    return {revision:payload.catalog.revision, plans}
  }
  function display(p, day) {
    const promo = p.promoCents != null && p.promoCents < p.normalCents && p.promoStarts <= day && day <= p.promoEnds
    return { ...p, promo, price: promo ? p.promoCents : p.normalCents }
  }
  function create(tag, content, cls) {
    const node = document.createElement(tag)
    node.textContent = content
    if (cls) node.className = cls
    return node
  }
  const descriptions = [
    t('Ideal para 1 a 2 profissionais','Ideal para 1 o 2 profesionales'),
    t('Ideal para 3 a 5 profissionais','Ideal para 3 a 5 profesionales'),
    t('Ideal para 6 a 12 profissionais','Ideal para 6 a 12 profesionales'),
    t('Ideal para equipas maiores e clínicas que pretendem usar IA','Ideal para equipos más grandes y clínicas que quieren usar IA')
  ]
  const features = [
    t(['Agenda e processo clínico','Gestão de utentes'],['Agenda e historia clínica','Gestión de pacientes']),
    t(['Tudo do Gabinete','Faturação e aulas de grupo'],['Todo lo de Gabinete','Facturación y clases grupales']),
    t(['Tudo do Clinic','Exercícios e acompanhamento em casa','Automações'],['Todo lo de Clinic','Ejercicios y seguimiento en casa','Automatizaciones']),
    t(['Tudo do Care','LIA: assistente e ditado clínico','AQL Move'],['Todo lo de Care','LIA: asistente y dictado clínico','AQL Move'])
  ]
  const credit = p => number(p.communications)+' '+t('créditos de comunicações/mês','créditos de comunicación/mes')
  const lia = p => number(p.lia)+' '+t('créditos LIA/mês','créditos LIA/mes')
  const noExtra = t('Sem custo por profissional adicional.','Sin coste por profesional adicional.')
  const newOnly = t('Condições para novas adesões. Os contratos existentes mantêm as condições acordadas.','Condiciones para nuevas altas. Los contratos existentes mantienen las condiciones acordadas.')
  const promoInfo = p => p.promo ? t('Preço normal ','Precio habitual ')+money(p.normalCents)+'/'+unit+' · '+t('promoção durante ','promoción durante ')+p.promoMonths+' '+t('meses','meses')+' · '+t('adesões até ','altas hasta ')+date(p.promoEnds) : t('Preço normal mensal','Precio habitual mensual')
  const makeCTA = (label,id) => {
    const a = create('a',label,'buy')
    a.href = 'https://aqlapps.com/fisio/?signup=1'+(id?'&plan='+encodeURIComponent(id):'')
    if (window.self!==window.top) { a.target='_blank'; a.rel='noopener' }
    return a
  }
  function renderHome(catalog,plans) {
    const old = document.querySelector('#precos')
    if (!old) return
    const root = old.cloneNode(true)
    const details = root.querySelector('#conditions')
    const compare = [...root.querySelectorAll('.comparison > div')]
    const conditions = root.querySelector('.plan-conditions')
    const cards = ids.map(id=>root.querySelector('#plano-'+id))
    const hero = document.querySelector('a.price')
    const data = document.querySelector('script[type="application/ld+json"]')
    if (cards.some(x=>!x)||compare.length!==4||!conditions||!details||!hero||!data) throw Error('Pricing layout unavailable')
    const schema = JSON.parse(data.textContent)
    const offers = schema['@graph'].find(item=>item['@type']==='SoftwareApplication').offers
    if (offers.length!==4) throw Error('Unexpected offers')
    plans.forEach((p,i)=>{
      const card=cards[i]
      const price=create('span','')
      price.append(create('strong',money(p.price)),document.createTextNode(' / '+unit))
      card.replaceChildren(create('h3',p.name),price,create('div',promoInfo(p),'catalog-promo-note'),create('b',descriptions[i]))
      features[i].forEach(f=>card.append(create('div',f,'catalog-feature')))
      card.append(create('div',credit(p),'catalog-credit'))
      if (p.lia>0) card.append(create('div',lia(p),'catalog-credit'))
      card.append(makeCTA(t('Ajustar ','Personalizar ')+p.name+' →',p.id))
      const list=compare[i].querySelector('ul')
      const last=[...list.querySelectorAll('li')].find(li=>/créditos mensa/i.test(li.textContent))
      if (last) last.remove()
      // The public catalog does not declare remote-active patient quotas.
      for (const li of list.querySelectorAll('li')) {
        if (/^(Até|Hasta)\s+\d[\d. ]*\s+(utentes|pacientes) ativos?/i.test(li.textContent)) li.remove()
        if (/^(Até|Hasta)\s+\d[\d. ]*\s+pacientes activos?/i.test(li.textContent)) li.remove()
      }
      if (i===1) list.append(create('li',t('Aulas de grupo','Clases grupales')))
      list.append(create('li',credit(p)))
      list.append(create('li',lia(p)))
      compare[i].querySelector('h4').after(create('p',money(p.price)+' / '+unit+' + IVA','catalog-comparison-price'),create('p',promoInfo(p),'catalog-promo-note'))
      const offer=offers[i]
      offer.price=offer.priceSpecification.price=(p.price/100).toFixed(2)
      delete offer.description
      delete offer.priceValidUntil
      if(p.promo){offer.description=promoInfo(p);offer.priceValidUntil=p.promoEnds}
    })
    for (const n of root.querySelectorAll('.campaign')) n.remove()
    root.querySelector('h2').after(create('p',t('Novas adesões: sem limite de profissionais. ','Nuevas altas: sin límite de profesionales. ')+noExtra+' '+t('Utentes e acessos simultâneos sem limite.','Pacientes y accesos simultáneos sin límite.')+' '+t('Acresce IVA.','IVA no incluido.'),'catalog-assurance'))
    const intro=create('div','','catalog-simulate')
    intro.append(create('p',t('Escolha um plano e ajuste os módulos ou crie uma configuração à medida. Veja o preço antes de decidir.','Elige un plan y ajusta los módulos o crea una configuración a medida. Consulta el precio antes de decidir.')),makeCTA(t('Simule o preço para a sua clínica','Simula el precio para tu clínica')+' →'))
    root.querySelector('.plans').after(intro)
    details.querySelector('summary').after(create('p',newOnly+' '+t('Promoções aplicáveis às novas adesões mensais, nos prazos indicados em cada plano. A contratação é mensal.','Promociones aplicables a nuevas altas mensuales durante los plazos indicados en cada plan. La contratación es mensual.')))
    const ps=[...conditions.children]
    ps[0].textContent=t('Os preços apresentados são mensais, acrescidos de IVA. Consulte o valor final e as condições na aplicação antes de confirmar a adesão.','Los precios mostrados son mensuales, más IVA. Consulta el precio final y las condiciones en la aplicación antes de confirmar el alta.')
    ps[1].textContent=t('Módulos à sua escolha: faturação, aulas de grupo, exercícios e acompanhamento em casa, automações, LIA e AQL Move. Simule a configuração na aplicação; confirme a disponibilidade e dependências.','Módulos a tu elección: facturación, clases grupales, ejercicios y seguimiento en casa, automatizaciones, LIA y AQL Move. Simula la configuración en la aplicación; confirma la disponibilidad y los requisitos.')
    ps[2].textContent=t('Compare os planos e os módulos à medida para encontrar a solução adequada à sua clínica.','Compara los planes y los módulos a medida para encontrar la solución adecuada para tu clínica.')
    ps[3].textContent=t('Uma simulação não altera contratos existentes. Para alterar um plano em vigor, contacte a AQL Fisio. Confirme a proposta e as condições aplicáveis antes de contratar.','Una simulación no modifica los contratos existentes. Para modificar un plan en vigor, contacta con AQL Fisio. Confirma la propuesta y las condiciones aplicables antes de contratar.')
    ps[4].textContent=t('Faturação própria e integrações externas são opções distintas. Confirme a modalidade e eventuais subscrições externas. A utilização de IA depende dos créditos contratados. Consulte as condições de armazenamento na aplicação.','La facturación propia y las integraciones externas son opciones distintas. Confirma la modalidad y las posibles suscripciones externas. El uso de IA depende de los créditos contratados. Consulta las condiciones de almacenamiento en la aplicación.')
    ps[5].textContent=noExtra+' '+newOnly
    ps[6].textContent=t('Utentes e registos clínicos sem limite de quantidade. Consulte as condições de acompanhamento remoto na aplicação.','Pacientes e historiales clínicos sin límite de cantidad. Consulta las condiciones de seguimiento remoto en la aplicación.')
    ps[7].textContent=t('Comunicação à sua medida. Email incluído. Créditos mensais de comunicações: ','Comunícate a tu manera. Correo incluido. Créditos mensuales de comunicación: ')+plans.map(p=>p.name+' '+number(p.communications)).join(', ')+'. '+t('Saldo partilhado entre SMS e WhatsApp integrado; WhatsApp manual na aplicação instalada não consome créditos AQL. Créditos LIA separados.','Saldo compartido entre SMS y WhatsApp integrado; WhatsApp manual en la aplicación instalada no consume créditos AQL. Créditos LIA separados.')
    const additional = root.querySelector('[aria-labelledby="communication-credit-prices"]')
    if(additional){
      const heading = additional.querySelector('h3')
      additional.replaceChildren(heading,create('p',t('O mesmo saldo serve para SMS e WhatsApp integrado. Consulte os packs disponíveis e os preços em Planos e consumos na aplicação.','El mismo saldo sirve para SMS y WhatsApp integrado. Consulta los bonos disponibles y sus precios en Plan y consumos dentro de la aplicación.')),create('p',t('O WhatsApp integrado usa créditos; um SMS pode usar vários créditos, conforme o tamanho e os caracteres. Os créditos LIA são separados.','WhatsApp integrado consume créditos; un SMS puede consumir varios créditos según su longitud y caracteres. Los créditos LIA son independientes.')))
    }
    old.replaceWith(root)
    const cheapest=plans.reduce((a,b)=>a.price<=b.price?a:b)
    hero.textContent='Desde '+money(cheapest.price)+'/'+unit+' + IVA'+(cheapest.promo?t(' nos primeiros ',' los primeros ')+cheapest.promoMonths+' meses':'')+' ↓'
    data.textContent=JSON.stringify(schema)
  }
  function renderNotes(plans) {
    const note = document.querySelector('.plan-note')
    if(!note) return
    const old = [...note.querySelectorAll('p')].find(p=>/Gabinete\s+[\d,]+\s*€/.test(p.textContent))
    const line = create('p',plans.map(p=>p.name+' '+money(p.price)+'/'+unit+(p.promo?' ('+promoInfo(p)+')':'')).join(' · ')+' + IVA. '+newOnly)
    if (old) old.replaceWith(line)
    else note.querySelector('a')?.before(line)
    note.querySelector('.eyebrow')?.remove()
  }
  async function load() {
    try {
      const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(6000)})
      if(!response.ok) return
      const catalog=validate(await response.json())
      if(!catalog) return
      // Do not display the new commercial offer until its checkout is live.
      // Public Pages may serve an old manifest briefly; fail closed until it catches up.
      const appVersion=await fetch(appVersionEndpoint,{cache:'no-store',signal:AbortSignal.timeout(6000)})
      if(!appVersion.ok || !appReady(await appVersion.json())) return
      const plans=catalog.plans.map(p=>display(p,today()))
      renderHome(catalog,plans)
      renderNotes(plans)
      document.documentElement.dataset.commercialCatalogRevision=catalog.revision
    } catch { /* Do not replace static fallback with a partial or unavailable catalog. */ }
  }
  load()
})()
