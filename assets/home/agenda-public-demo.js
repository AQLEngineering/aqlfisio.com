// Real captured screens from AQL Fisio v1.15.590, offline reception demo with fictitious data.
(() => {
  const shot=document.querySelector('#shot'),stage=document.querySelector('.stage'),button=document.querySelector('#features button'),pause=document.querySelector('#pause'),repeat=document.querySelector('#repeat'),label=document.querySelector('#agenda-view-label');
  if(!shot||!stage||!button||!pause||!repeat||!label)return;
  const es=document.documentElement.lang.startsWith('es'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),locale=shot.dataset.agendaLocale;
  if(!locale)return;
  const keys=['normal','grouped','week','professionals','compact','detail'];
  const names=es?['Vista diaria · Colores por tratamiento','Agrupada por terapia','Vista semanal · Una profesional','Colores por profesional · Punto por tratamiento','Vista compacta','Vista detallada']:['Vista diária · Cores por tratamento','Agrupada por terapia','Vista semanal · Uma profissional','Cores por profissional · Ponto por tratamento','Vista compacta','Vista detalhada'];
  const frames=keys.map(k=>'/assets/home/agenda-590/'+locale+'-'+(k==='week'?'week-professional':k)+'.webp');
  const focus=['72% 21%','76% 18%','50% 26%','74% 28%','78% 24%','74% 31%'];
  const duration=4200,total=duration*frames.length;
  const line=document.createElement('i');line.setAttribute('aria-hidden','true');button.append(line);
  const pagination=document.createElement('div');pagination.className='agenda-step-selector';pagination.setAttribute('aria-label',es?'Elegir vista de la agenda':'Escolher vista da agenda');pagination.setAttribute('role','group');label.after(pagination);
  let index=0,position=0,last=0,raf=0,paused=reduced.matches,visible=false,ready=false,loading=null;
  const tabs=names.map((name,i)=>{const tab=document.createElement('button');tab.type='button';tab.setAttribute('aria-label',name);tab.title=name;tab.className='agenda-step';tab.addEventListener('click',()=>select(i));pagination.append(tab);return tab;});
  stage.classList.add('agenda-real-capture');
  function show(i){
    index=i;shot.src=frames[i];shot.alt=names[i];stage.dataset.agendaPhase=keys[i];stage.style.setProperty('--agenda-focus-origin',focus[i]);
    label.textContent=names[i]+' · '+(es?'Datos ficticios':'Dados fictícios');tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(j===i)));
  }
  function controls(){
    const text=position>=total?(es?'Reproducir':'Reproduzir'):paused?(es?'Reproducir':'Reproduzir'):'Pausar';
    pause.textContent=text;pause.setAttribute('aria-label',text);
  }
  function sync(){
    controls();if(raf)cancelAnimationFrame(raf);raf=0;last=0;
    if(ready&&visible&&!document.hidden&&!paused){raf=requestAnimationFrame(tick);}else stage.classList.remove('agenda-focus');
  }
  function tick(now){
    if(last)position=Math.min(total,position+Math.min(now-last,160));last=now;
    const frame=Math.min(frames.length-1,Math.floor(position/duration));
    line.style.transform='scaleX('+(position/total)+')';
    if(frame!==index){stage.classList.remove('agenda-focus');show(frame);}
    const fraction=position%duration;
    stage.classList.toggle('agenda-focus',!reduced.matches&&position<total&&['grouped','professionals','detail'].includes(keys[index])&&fraction>1900&&fraction<3700);
    if(position>=total){paused=true;sync();return;}
    raf=requestAnimationFrame(tick);
  }
  function prepare(){
    if(loading)return loading;
    loading=Promise.all(frames.map(src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src=src;}))).then(()=>{ready=true;sync();}).catch(()=>{paused=true;controls();pause.hidden=true;repeat.hidden=true;});
    return loading;
  }
  function select(i){position=i*duration;paused=true;stage.classList.remove('agenda-focus');show(i);line.style.transform='scaleX('+(position/total)+')';prepare();sync();}
  function restart(play){position=0;line.style.transform='scaleX(0)';stage.classList.remove('agenda-focus');show(0);paused=!play;prepare();sync();}
  button.addEventListener('click',()=>restart(!reduced.matches));
  pause.addEventListener('click',()=>{if(position>=total){restart(true);return;}paused=!paused;prepare();sync();});
  repeat.addEventListener('click',()=>restart(true));
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>restart(!reduced.matches));
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.3;if(visible)prepare();sync();},{threshold:[0,.3]}).observe(stage);
  else{visible=true;prepare();}
  show(0);controls();
})();
