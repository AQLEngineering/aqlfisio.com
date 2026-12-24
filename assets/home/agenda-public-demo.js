// Actual captured screens from the public, fictitious agenda demo. This is a visual example, not an app session.
(() => {
  const shot=document.querySelector('#shot'), stage=document.querySelector('.stage'), button=document.querySelector('#features button'), pause=document.querySelector('#pause'), repeat=document.querySelector('#repeat'), label=document.querySelector('#agenda-view-label');
  if(!shot||!stage||!button||!pause||!repeat||!label)return;
  const es=document.documentElement.lang.startsWith('es'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const initial=shot.getAttribute('src'), grouped=shot.dataset.groupedFrame;
  if(!initial||!grouped){pause.hidden=true;repeat.hidden=true;return;}
  const frames=[initial,grouped], names=es?['Vista diaria por profesional','Agrupada por terapia']:['Vista diária por profissional','Agrupada por terapia'];
  const line=document.createElement('i');button.append(line);
  const duration=10000;
  let index=0,position=0,last=0,raf=0,paused=reduced.matches,visible=false,ready=false,loading=null;
  function show(i){
    if(i===index&&shot.getAttribute('src')===frames[i])return;
    index=i;shot.src=frames[i];shot.alt=names[i];stage.dataset.agendaPhase=['day','grouped'][i];
    label.textContent=names[i]+' · '+(es?'Datos ficticios':'Dados fictícios');
  }
  function controls(){
    const text=paused?(es?'Reproducir':'Reproduzir'):'Pausar';
    pause.textContent=text;pause.setAttribute('aria-label',text);
  }
  function sync(){
    controls();
    if(raf)cancelAnimationFrame(raf);
    raf=0;last=0;
    if(ready&&visible&&!document.hidden&&!paused)raf=requestAnimationFrame(tick);
  }
  function tick(now){
    if(last)position=(position+Math.min(now-last,160))%duration;
    last=now;line.style.transform='scaleX('+(position/duration)+')';
    show(position<4500?0:1);
    raf=requestAnimationFrame(tick);
  }
  function prepare(){
    if(loading)return loading;
    loading=new Promise((resolve,reject)=>{
      const img=new Image();img.onload=()=>resolve();img.onerror=reject;img.src=grouped;
    }).then(()=>{ready=true;sync();}).catch(()=>{paused=true;controls();pause.hidden=true;repeat.hidden=true;});
    return loading;
  }
  function restart(play){
    position=0;line.style.transform='scaleX(0)';show(0);paused=!play;prepare();sync();
  }
  button.addEventListener('click',()=>restart(!reduced.matches));
  pause.addEventListener('click',()=>{paused=!paused;prepare();sync();});
  repeat.addEventListener('click',()=>restart(true));
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>restart(!reduced.matches));
  new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.3;if(visible&&!reduced.matches)prepare();sync();},{threshold:[0,.3]}).observe(stage);
  stage.dataset.agendaPhase='day';shot.alt=names[0];controls();
})();
