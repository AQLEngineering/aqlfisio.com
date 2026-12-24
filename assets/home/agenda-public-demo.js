(() => {
 const find = selector => document.querySelector(selector);
 const scene=find('.scene'), pause=find('#pause'), repeat=find('#repeat'), button=find('#features button');
 if(!scene||!pause||!repeat||!button)return;
 const lang=document.documentElement.lang.startsWith('es')?'es':'pt', reduced=matchMedia('(prefers-reduced-motion: reduce)'), duration=9000;
 let paused=reduced.matches, visible=false, animations=[];
 const line=document.createElement('i');button.append(line);
   // All tracks share a clock so that pause, resume and offscreen playback stay aligned.
  function track(target, frames) {
    const element = typeof target === 'string' ? scene.querySelector(target) : target
    const animation = element.animate(frames.map(([offset, props, easing]) => ({
      offset, ...props, easing: easing || 'cubic-bezier(.33,0,.16,1)'
    })), {duration, fill:'both'})
    animation.pause()
    animations.push(animation)
    return animation
  }
  function show(target, start, end=.955) {
    track(target, [[0,{opacity:0}], [start,{opacity:0,translate:'0 1.3cqw'}],
      [start+.045,{opacity:1,translate:'0 0'}], [end,{opacity:1}], [Math.min(end+.045,1),{opacity:0}], [1,{opacity:0}]])
  }
  function cursor(points) {
    const frames = []
    points.forEach(([at,x,y,click]) => {
      frames.push([at,{left:x+'%',top:y+'%',scale:1}])
      if (!click) return
      frames.push([at+.012,{scale:.77}],[at+.035,{scale:1,left:x+'%',top:y+'%'}])
      const ring = document.createElement('div')
      ring.className = 'ripple'
      ring.style.cssText = 'left:'+x+'%;top:'+y+'%;margin:-4cqw'
      scene.append(ring)
      track(ring, [[0,{opacity:0}],[at-.001,{opacity:0,scale:.1}],[at,{opacity:1,scale:.1}],[at+.07,{opacity:0,scale:1.2}],[1,{opacity:0}]])
    })
    track('.pointer',frames)
    track('.pointer',[[0,{opacity:0}],[.05,{opacity:1}],[.73,{opacity:1}],[.8,{opacity:0}],[1,{opacity:0}]])
  }

 function agenda() {
    scene.innerHTML = '<div class="slot">+</div><div class="visit">INÊS SILVA<span>12:10 · Gab. 1</span></div>'+
      '<div class="panel booking"><strong>Nova marcação</strong><div class="label">Utente</div><div class="field"><span class="typed">Inês Silva</span></div>'+
      '<div class="label">Fisioterapia · Afonso Pereira</div><div class="field">9 dez · 12:10 – 13:00</div><div class="submit">Marcar consulta</div></div>'
    show('.slot',.06,.22)
    show('.booking',.21,.69)
    show('.visit',.71)
    track('.typed',[[0,{opacity:0}],[.33,{opacity:1,clipPath:'inset(0 100% 0 0)'},'steps(10)'],[.51,{clipPath:'inset(0 0% 0 0)'}]])
    return [[0,65,35],[.19,34,60,true],[.32,54,38],[.52,59,38],[.665,67,67,true],[.82,37,61]]
  }
 function agendaEs() {
    scene.innerHTML = '<div class="slot">+</div><div class="visit">INÊS SILVA<span>12:10 · Gab. 1</span></div>'+
      '<div class="panel booking"><strong>Nueva cita</strong><div class="label">Paciente</div><div class="field"><span class="typed">Inês Silva</span></div>'+
      '<div class="label">Fisioterapia · Afonso Pereira</div><div class="field">9 dic · 12:10 – 13:00</div><div class="submit">Reservar cita</div></div>'
    show('.slot',.06,.22)
    show('.booking',.21,.69)
    show('.visit',.71)
    track('.typed',[[0,{opacity:0}],[.33,{opacity:1,clipPath:'inset(0 100% 0 0)'},'steps(10)'],[.51,{clipPath:'inset(0 0% 0 0)'}]])
    return [[0,65,35],[.19,34,60,true],[.32,54,38],[.52,59,38],[.665,67,67,true],[.82,37,61]]
  }
 function sync(){
   const running=visible&&!document.hidden&&!paused;
   for(const a of animations){if(running&&a.playState==='paused')a.play();else if(!running&&a.playState==='running')a.pause();}
   pause.textContent=paused?(lang==='es'?'Reproducir':'Reproduzir'):(lang==='es'?'Pausar':'Pausar');
 }
 function select(){
   for(const a of animations){a.onfinish=null;a.cancel();}
   animations=[];
   const path=lang==='es'?agendaEs():agenda();
   scene.insertAdjacentHTML('beforeend','<div class="toast"><b>✓</b>'+(lang==='es'?'Cita reservada · 12:10':'Consulta marcada · 12:10')+'</div><svg class="pointer" viewBox="0 0 32 40"><path fill="#10223d" stroke="white" stroke-width="2" d="M2 2L28 21L17 22L17 38L11 25L3 33Z"/></svg>');
   cursor(path);show('.toast',.755);
   track(scene,[[0,{opacity:0}],[.045,{opacity:1}],[.95,{opacity:1}],[1,{opacity:0}]]);
   const clock=track(line,[[0,{transform:'scaleX(0)'},'linear'],[1,{transform:'scaleX(1)'}]]);
   clock.onfinish=()=>{if(reduced.matches)paused=true;select();};
   sync();
 }
 button.onclick=()=>{paused=reduced.matches;select();};
 pause.onclick=()=>{paused=!paused;sync();};
 repeat.onclick=()=>{paused=false;select();};
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',()=>{paused=reduced.matches;select();});
 new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.3;sync();},{threshold:[0,.3]}).observe(find('.stage'));
 select();
})();
