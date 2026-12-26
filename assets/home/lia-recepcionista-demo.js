// A self-contained, fictitious example. No network or messaging calls.
(() => {
 const demo=document.querySelector('[data-lia-reception-demo]');
 if(!demo)return;
 const chat=demo.querySelector('.lia-reception-chat'),messages=[...chat.querySelectorAll('.lia-reception-message')],events=[...demo.querySelectorAll('[data-clinic-event]')],empty=demo.querySelector('[data-no-clinic-event]'),controls=demo.querySelector('.lia-reception-controls'),pause=demo.querySelector('[data-lia-pause]'),replay=demo.querySelector('[data-lia-replay]');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let count=0,visible=false,playing=!motion.matches,timer=0;
 function render(next){
  count=next;
  messages.forEach((m,i)=>{const reveal=m.hidden&&i<count;m.hidden=i>=count;if(reveal)m.classList.add('revealed');else if(m.hidden)m.classList.remove('revealed')});
  events.forEach(event=>{event.hidden=count<Number(event.dataset.received);const done=count>=Number(event.dataset.done);event.classList.toggle('is-done',done);event.querySelector('[data-pending]').hidden=done;event.querySelector('[data-done-state]').hidden=!done});
  empty.hidden=events.some(e=>!e.hidden);
  chat.scrollTop=chat.scrollHeight;
 }
 function sync(){
  clearTimeout(timer);timer=0;
  if(count===messages.length)playing=false;
  pause.textContent=count===messages.length?demo.dataset.play:playing?demo.dataset.pause:demo.dataset.resume;
  if(playing&&visible&&!document.hidden)timer=setTimeout(()=>{render(count+1);sync()},count===0?300:count===7||count===12?1700:1100);
 }
 function restart(){render(0);playing=true;sync()}
 controls.hidden=false;
 render(motion.matches?messages.length:0);
 if(motion.matches)chat.scrollTop=0;
 pause.addEventListener('click',()=>{if(count===messages.length)restart();else {playing=!playing;sync()}});
 replay.addEventListener('click',restart);
 document.addEventListener('visibilitychange',sync);
 motion.addEventListener('change',()=>{playing=false;render(messages.length);chat.scrollTop=0;sync()});
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.1}).observe(demo);
 else {visible=true;sync()}
 sync();
})();
