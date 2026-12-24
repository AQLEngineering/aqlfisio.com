(() => {
  const visual = document.querySelector('.hero-vortex');
  if (!visual) return;
  const device = visual.querySelector('.device-scene');
  const scene = visual.querySelector('.feature-scene');
  const cards = Array.from(visual.querySelectorAll('.feature-card'));
  const ring = visual.querySelector('.vortex-ring');
  const pause = visual.querySelector('[data-pause]');
  const restart = visual.querySelector('[data-restart]');
  const pageButtons = Array.from(visual.querySelectorAll('[data-feature-select]'));
  const labels={pause:pause.dataset.pauseLabel,resume:pause.dataset.resumeLabel,restart:restart.textContent};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 21500;
  let animations = [], paused = false;
  const easing = 'cubic-bezier(.36,.03,.20,1)';
  const canAnimate=()=>typeof Element.prototype.animate==='function'&&!reduced.matches;
  function pageState(group){
    pageButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.featureSelect===group)));
    scene.setAttribute('aria-hidden',String(!group));
    cards.forEach(card=>card.setAttribute('aria-hidden',String(!group||card.dataset.featurePage!==group)));
  }
  function timeline(el, frames) {
    const animation=el.animate(frames.map(([ms, styles])=>({offset:ms/duration,...styles})), {duration,iterations:Infinity,fill:'both',easing:'linear'});
    animations.push(animation); return animation;
  }
  function setup() {
    animations.forEach(a=>a.cancel()); animations=[];
    visual.classList.remove('vortex-ready','reduced-mode');delete visual.dataset.featureView;pageState(null);
    if(!canAnimate()){
      visual.classList.add('reduced-mode');restart.textContent='Agenda';paused=true;showPage('1');return;
    }
    restart.textContent=labels.restart;
    timeline(device,[[0,{opacity:1,transform:'scale(1) rotate(0deg)'}],[2800,{opacity:1,transform:'scale(1) rotate(0deg)',easing}],[3550,{opacity:0,transform:'scale(.06) rotate(190deg)'}],[18950,{opacity:0,transform:'scale(.06) rotate(-150deg)',easing}],[19900,{opacity:1,transform:'scale(1) rotate(0deg)'}],[21500,{opacity:1,transform:'scale(1) rotate(0deg)'}]]);
    timeline(ring,[[0,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[2850,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[3450,{opacity:.7,transform:'scale(3) rotate(180deg)'}],[3900,{opacity:0,transform:'scale(.1) rotate(240deg)'}],[11500,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[12000,{opacity:.42,transform:'scale(2) rotate(160deg)'}],[12400,{opacity:0,transform:'scale(.1) rotate(260deg)'}],[18400,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[18950,{opacity:.5,transform:'scale(2) rotate(170deg)'}],[19900,{opacity:0,transform:'scale(.1) rotate(280deg)'}],[21500,{opacity:0,transform:'scale(.1) rotate(280deg)'}]]);
    const timings=[3650,4710,5620,6380,6990,7480,7870,8160,8370,12150,12560,12920,13230,13510,13770,14000,14200,14380];
    const corners=[[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]];
    const origins=[...corners,...corners];
    const still='translate(0,0) rotate(0deg) scale(1)';
    cards.forEach((card,i)=>{
      const start=timings[i],end=start+510,second=i>=9;
      const [x,y]=origins[i];
      const from='translate('+(-x*72)+'%, '+(-y*70)+'%) rotate('+((i%2?1:-1)*15)+'deg) scale(.05)';
      const out='translate('+(-x*100)+'%, '+(-y*100)+'%) rotate('+((i%2?1:-1)*100)+'deg) scale(.05)';
      timeline(card,[[0,{opacity:0,transform:from}],[start,{opacity:0,transform:from,easing}],[end,{opacity:1,transform:still}],[second?18100+(i-9)*30:11300+i*30,{opacity:1,transform:still,easing}],[second?18900:12100,{opacity:0,transform:out}],[21500,{opacity:0,transform:out}]]);
    });
    visual.classList.add('vortex-ready');paused=false;pause.textContent=labels.pause;pause.setAttribute('aria-pressed','false');
    if(document.hidden)animations.forEach(a=>a.pause());
  }
  function showPage(group){
    pageState(group);
    if(!canAnimate()){visual.dataset.featureView=group;return;}
    paused=true;animations.forEach(a=>{a.pause();a.currentTime=group==='1'?10000:16500});
    pause.textContent=labels.resume;pause.setAttribute('aria-pressed','true');
  }
  pageButtons.forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.featureSelect)));
  pause.addEventListener('click',()=>{
    if(!canAnimate())return;
    paused=!paused;animations.forEach(a=>paused?a.pause():a.play());
    if(!paused)pageState(null);
    else{const t=Number(animations[0]?.currentTime||0)%duration;pageState(t>=8880&&t<11300?'1':t>=14890&&t<18100?'2':null);}
    pause.textContent=paused?labels.resume:labels.pause;pause.setAttribute('aria-pressed',String(paused));
  });
  restart.addEventListener('click',()=>{if(!canAnimate()){delete visual.dataset.featureView;pageState(null);return;}setup();});
  document.addEventListener('visibilitychange',()=>animations.forEach(a=>document.hidden||paused?a.pause():a.play()));
  reduced.addEventListener('change',setup);
  setup();
})();
