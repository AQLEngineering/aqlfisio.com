import {answer} from './engine.mjs?v=2026.12.29.2';
const catalogUrl='https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/fisio-commercial-catalog/catalog';
const leadUrl='https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/aql-commercial-lead';
const allowed=new Set(['www.aqlfisio.com','aqlapps.com','calendly.com']);
const translations={
 pt:{title:'Assistente AQL Fisio',launcher:'Fale com o AQL Fisio',sub:'Informações comerciais · sem aconselhamento clínico',hi:'Olá! 👋 Posso esclarecer funcionalidades, planos e preços do AQL Fisio, ou ajudar a pedir uma demonstração. Em que posso ajudar?',chips:['Quanto custa?','Tem ditado clínico?','Como funciona o WhatsApp?','Quero uma demonstração'],input:'Escreva a sua pergunta…',send:'Enviar pergunta',close:'Minimizar chat',market:'Mercado',notice:'Não envie dados de utentes nem informação clínica.',contact:'Falar com a equipa',leadTitle:'Enviar questão à equipa comercial',leadInfo:'Indique um email profissional para receber resposta. Envie apenas perguntas sobre o AQL Fisio, sem dados de utentes.',email:'Email de contacto',question:'A sua questão',agree:'Autorizo a AQL Engineering a contactar-me para responder a esta questão. Não é uma adesão a marketing.',privacy:'Política de privacidade',submit:'Enviar pedido',sent:'Pedido recebido pela equipa comercial. Obrigado! Não foi efetuada nenhuma adesão.',fail:'Não foi possível enviar o pedido. Pode contactar-nos por email ou marcar uma demonstração.',cancel:'Voltar',rate:'O envio está temporariamente limitado. Tente mais tarde ou contacte por email.',mail:'Enviar por email'},
 es:{title:'Asistente AQL Fisio',launcher:'Hable con AQL Fisio',sub:'Información comercial · sin asesoramiento clínico',hi:'¡Hola! 👋 Puedo aclarar funciones, planes y precios de AQL Fisio o ayudarle a reservar una demostración. ¿En qué puedo ayudarle?',chips:['¿Cuánto cuesta?','¿Tiene dictado clínico?','¿Cómo funciona WhatsApp?','Quiero una demostración'],input:'Escriba su pregunta…',send:'Enviar pregunta',close:'Minimizar chat',market:'Mercado',notice:'No envíe datos de pacientes ni información clínica.',contact:'Hablar con el equipo',leadTitle:'Enviar pregunta al equipo comercial',leadInfo:'Indique un correo profesional para recibir respuesta. Envíe solo preguntas sobre AQL Fisio, sin datos de pacientes.',email:'Correo de contacto',question:'Su pregunta',agree:'Autorizo a AQL Engineering a contactarme para responder a esta consulta. No es una suscripción de marketing.',privacy:'Política de privacidad',submit:'Enviar solicitud',sent:'Solicitud recibida por el equipo comercial. ¡Gracias! No se ha efectuado ningún alta.',fail:'No se ha podido enviar. Puede contactar por correo o reservar una demostración.',cancel:'Volver',rate:'El envío está temporalmente limitado. Inténtelo más tarde o contacte por correo.',mail:'Enviar por correo'}
};
export function mountCommercialAssistant(language='pt',options={}){
 if(document.querySelector('aql-commercial-assistant'))return;
 const locale=language==='es'?'es':'pt',t={...translations[locale]};const isPreview=options.preview===true;if(isPreview){t.sub=locale==='es'?'Vista previa privada · envío simulado':'Pré-visualização privada · envio simulado';t.leadInfo=locale==='es'?'Utilice solo datos ficticios. El envío se simula.':'Utilize apenas dados fictícios. O envio é simulado.';t.sent=locale==='es'?'Prueba confirmada. No se envió ningún contacto real.':'Ensaio confirmado. Não foi enviado nenhum contacto real.'}let market=locale==='es'?'ES':'PT',previous='',lastQuestion='',busy=false,requestId=null,opened=false;
 const host=document.createElement('aql-commercial-assistant');host.style.cssText='position:fixed;inset:auto 0 0 auto;z-index:10000;pointer-events:none';const root=host.attachShadow({mode:'open'});document.body.append(host);
 const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href=new URL('./widget.css?v=2026.12.29.1-r2',import.meta.url).href;root.append(stylesheet);
 const el=(name,className='',text='')=>{const x=document.createElement(name);if(className)x.className=className;if(text)x.textContent=text;return x};
 const launcher=el('button','launcher',t.launcher);launcher.type='button';launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-controls','aql-commercial-panel');root.append(launcher);
 const panel=el('section','panel');panel.id='aql-commercial-panel';panel.setAttribute('aria-label',t.title);panel.hidden=true;root.append(panel);
 const head=el('div','head');const heading=el('h2','',t.title);const close=el('button','close','−');close.type='button';close.setAttribute('aria-label',t.close);head.append(heading,close);panel.append(head);
 const messages=el('div','messages');messages.setAttribute('aria-live','polite');messages.setAttribute('aria-relevant','additions');messages.setAttribute('role','log');panel.append(messages);
 const quick=el('div','quick');panel.append(quick);
 const handoff=el('div','handoff');handoff.hidden=true;const contact=el('button','contact',t.contact);contact.type='button';handoff.append(contact);panel.append(handoff);
 const lead=el('form','lead');lead.hidden=true;lead.append(el('h3','',t.leadTitle),el('p','',t.leadInfo));
 const emailLabel=el('label','',t.email),email=el('input');email.type='email';email.required=true;email.maxLength=254;email.autocomplete='email';emailLabel.append(email);
 const qLabel=el('label','',t.question),qField=el('textarea');qField.required=true;qField.minLength=4;qField.maxLength=1000;qField.rows=3;qLabel.append(qField);
 const trap=el('input');trap.name='website';trap.tabIndex=-1;trap.autocomplete='off';trap.className='trap';trap.setAttribute('aria-hidden','true');
 const agreement=el('label','agree'),cb=el('input');cb.type='checkbox';cb.required=true;agreement.append(cb,el('span','',t.agree));
 const privacy=el('a','privacy',t.privacy);privacy.href=locale==='es'?'/es/privacidad/':'/privacidade/';privacy.target='_blank';privacy.rel='noopener';
 const leadStatus=el('p','status');leadStatus.setAttribute('role','status');
 const leadActions=el('div','lead-actions'),leadSend=el('button','primary',t.submit);leadSend.type='submit';const cancel=el('button','secondary',t.cancel);cancel.type='button';leadActions.append(cancel,leadSend);lead.append(emailLabel,qLabel,trap,agreement,privacy,leadStatus,leadActions);panel.append(lead);
 const form=el('form','composer'),field=el('div','input'),input=el('input');input.placeholder=t.input;input.setAttribute('aria-label',t.input);input.required=true;input.maxLength=500;input.autocomplete='off';input.type='text';const send=el('button','send','➤');send.type='submit';send.setAttribute('aria-label',t.send);field.append(input,send);form.append(field,el('p','',t.notice));panel.append(form);
 function add(text,kind='bot',links=[]){const row=el('div','message '+kind),b=el('div','bubble',text);row.append(b);
  for(const l of links){try{const u=new URL(l.url);if(u.protocol!=='https:'||!allowed.has(u.hostname))continue;const a=el('a','source',l.label+' ↗');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';row.append(a)}catch{}}
  messages.append(row);while(messages.children.length>24)messages.firstElementChild.remove();messages.scrollTop=messages.scrollHeight;
 }
 function init(){if(opened)return;opened=true;add(t.hi);for(const q of t.chips){const b=el('button','chip',q);b.type='button';b.onclick=()=>void ask(q);quick.append(b)}}
 function toggle(open){panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));if(open){init();input.focus()}else launcher.focus()}
 launcher.onclick=()=>toggle(panel.hidden);close.onclick=()=>toggle(false);panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();toggle(false)}});
 async function ask(raw){const q=raw.trim();if(!q||busy)return;busy=true;send.disabled=true;input.value='';lastQuestion=q;handoff.hidden=true;lead.hidden=true;add(q,'user');
  try{const normalized=q.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();if(/\b(em|en|para)\s+(espanha|espana)\b/.test(normalized)){market='ES';previous=''}else if(/\b(em|en|para)\s+portugal\b/.test(normalized)){market='PT';previous=''}const prior=previous;let r=answer({question:q,locale,market,previous:prior,catalog:null});
   if(r.topic==='pricing'&&market==='PT'){let cat=null;try{const response=await (options.fetcher||fetch)(catalogUrl,{cache:'no-store',signal:AbortSignal.timeout(6000),credentials:'omit'});if(response.ok)cat=await response.json()}catch{}r=answer({question:q,locale,market,previous:prior,catalog:cat})}
   add(r.text,'bot',r.links||[]);previous=r.topic;handoff.hidden=!r.handoff;
  }finally{busy=false;send.disabled=false;input.focus()}
 }
 form.onsubmit=e=>{e.preventDefault();void ask(input.value)};
 contact.onclick=()=>{if(!lastQuestion)return;lead.hidden=false;handoff.hidden=true;qField.value=lastQuestion;email.value='';cb.checked=false;trap.value='';requestId=crypto.randomUUID();leadStatus.replaceChildren();email.focus()};
 cancel.onclick=()=>{lead.hidden=true;handoff.hidden=false;email.value='';qField.value='';cb.checked=false;contact.focus()};
 lead.onsubmit=async e=>{e.preventDefault();if(busy||!cb.checked)return;busy=true;leadSend.disabled=true;cancel.disabled=true;leadStatus.replaceChildren();
  try{const payload={requestId,email:email.value,question:qField.value,market,locale,consent:cb.checked,website:trap.value};const r=await (options.fetcher||fetch)(options.leadUrl||leadUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',signal:AbortSignal.timeout(9000)});const result=await r.json().catch(()=>null);
   if(!r.ok||result?.accepted!==true){leadStatus.textContent=r.status===429?t.rate:t.fail;const mail=el('a','source',t.mail);mail.href='mailto:geral@aqlfisio.com?subject='+encodeURIComponent('AQL Fisio — '+(locale==='es'?'Consulta comercial':'Questão comercial'))+'&body='+encodeURIComponent(qField.value);leadStatus.append(mail);return}
   lead.hidden=true;email.value='';qField.value='';cb.checked=false;requestId=null;add(t.sent);
  }catch{leadStatus.textContent=t.fail;const mail=el('a','source',t.mail);mail.href='mailto:geral@aqlfisio.com?subject='+encodeURIComponent('AQL Fisio — Questão comercial')+'&body='+encodeURIComponent(qField.value);leadStatus.append(mail)}finally{busy=false;leadSend.disabled=false;cancel.disabled=false}
 };
 return host;
}
