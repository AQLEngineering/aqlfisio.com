(() => {
  const visual = document.querySelector('.hero-vortex');
  if (!visual) return;
  const device = visual.querySelector('.device-scene');
  const cards = Array.from(visual.querySelectorAll('.feature-card'));
  const ring = visual.querySelector('.vortex-ring');
  const pause = visual.querySelector('[data-pause]');
  const restart = visual.querySelector('[data-restart]');
  const labels={pause:pause.dataset.pauseLabel,resume:pause.dataset.resumeLabel};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!Element.prototype.animate) return;
  const duration = 14600;
  let animations = [], paused = false;
  const easing = 'cubic-bezier(.36,.03,.20,1)';
  function timeline(el, frames) {
    const animation=el.animate(frames.map(([ms, styles])=>({offset:ms/duration,...styles})), {duration,iterations:Infinity,fill:'both',easing:'linear'});
    animations.push(animation); return animation;
  }
  function setup() {
    animations.forEach(a=>a.cancel()); animations=[];
    // The full-size original image has priority: 2.8 seconds at the start, then a short inward spiral.
    timeline(device,[[0,{opacity:1,transform:'scale(1) rotate(0deg)'}],[2800,{opacity:1,transform:'scale(1) rotate(0deg)',easing}],[3550,{opacity:0,transform:'scale(.06) rotate(190deg)'}],[12100,{opacity:0,transform:'scale(.06) rotate(-150deg)',easing}],[13000,{opacity:1,transform:'scale(1) rotate(0deg)'}],[14600,{opacity:1,transform:'scale(1) rotate(0deg)'}]]);
    timeline(ring,[[0,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[2850,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[3450,{opacity:.7,transform:'scale(3) rotate(180deg)'}],[3900,{opacity:0,transform:'scale(.1) rotate(240deg)'}],[11600,{opacity:0,transform:'scale(.1) rotate(0deg)'}],[12100,{opacity:.5,transform:'scale(2) rotate(170deg)'}],[13000,{opacity:0,transform:'scale(.1) rotate(280deg)'}],[14600,{opacity:0,transform:'scale(.1) rotate(280deg)'}]]);
    // Stagger steadily accelerates. Once all are visible, hold the grid long enough to read.
    const timings=[3650,4710,5620,6380,6990,7480,7870,8160,8370,8520,8630,8730];
    const origins=[[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1],[-.65,1.5],[.65,1.5],[0,2]];
    cards.forEach((card,i)=>{
      const start=timings[i], end=start+510;
      const [x,y]=origins[i];
      const from='translate('+(-x*72)+'%, '+(-y*70)+'%) rotate('+((i%2?1:-1)*15)+'deg) scale(.05)';
      const out='translate('+(-x*100)+'%, '+(-y*100)+'%) rotate('+((i%2?1:-1)*100)+'deg) scale(.05)';
      timeline(card,[[0,{opacity:0,transform:from}],[start,{opacity:0,transform:from,easing}],[end,{opacity:1,transform:'translate(0,0) rotate(0deg) scale(1)'}],[11300+i*30,{opacity:1,transform:'translate(0,0) rotate(0deg) scale(1)',easing}],[12100,{opacity:0,transform:out}],[14600,{opacity:0,transform:out}]]);
    });
    visual.classList.add('vortex-ready');
    paused=false; pause.textContent=labels.pause; pause.setAttribute('aria-pressed','false');
    if(document.hidden) animations.forEach(a=>a.pause());
  }
  pause.addEventListener('click',()=>{paused=!paused;animations.forEach(a=>paused?a.pause():a.play());pause.textContent=paused?labels.resume:labels.pause;pause.setAttribute('aria-pressed',String(paused))});
  restart.addEventListener('click',setup);
  document.addEventListener('visibilitychange',()=>animations.forEach(a=>document.hidden||paused?a.pause():a.play()));
  reduced.addEventListener('change',()=>{if(reduced.matches){animations.forEach(a=>a.cancel());visual.classList.remove('vortex-ready');}else setup()});
  if (!reduced.matches) setup();
})();
