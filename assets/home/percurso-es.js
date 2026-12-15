(() => {
  const find = selector => document.querySelector(selector)
  const tabs = [...document.querySelectorAll('#features button')]
  const scene = find('.scene'), shot = find('#shot'), pause = find('#pause')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const duration = 9000
  let paused = reduced.matches, visible = false, active = 0, animations = []
  const labels = ['la agenda', 'la historia clínica', 'los ejercicios']
  const images = tabs.map(tab => {
    const image = new Image()
    image.src = '/assets/' + tab.dataset.image + '.webp'
    tab.append(document.createElement('i'))
    return image
  })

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
      '<div class="panel booking"><strong>Nueva cita</strong><div class="label">Paciente</div><div class="field"><span class="typed">Inês Silva</span></div>'+
      '<div class="label">Fisioterapia · Afonso Pereira</div><div class="field">9 dic · 12:10 – 13:00</div><div class="submit">Reservar cita</div></div>'
    show('.slot',.06,.22)
    show('.booking',.21,.69)
    show('.visit',.71)
    track('.typed',[[0,{opacity:0}],[.33,{opacity:1,clipPath:'inset(0 100% 0 0)'},'steps(10)'],[.51,{clipPath:'inset(0 0% 0 0)'}]])
    return [[0,65,35],[.19,34,60,true],[.32,54,38],[.52,59,38],[.665,67,67,true],[.82,37,61]]
  }
  function exercises() {
    scene.innerHTML = '<div class="outline"></div><div class="panel plan"><strong>Sentarse y levantarse</strong>'+
      '<div class="label">2 series de 8 repeticiones</div><div class="progress"><i></i><i></i></div>'+
      '<div class="set"><b>✓</b>1.ª serie completada</div><div class="set"><b class="done">✓</b>2.ª serie</div>'+
      '<div class="submit">Registrar serie</div></div>'
    show('.outline',.12)
    show('.plan',.22,.84)
    show('.done',.59,.84)
    track('.progress i:last-child',[[0,{background:'#e6eef1'}],[.58,{background:'#e6eef1'}],[.65,{background:'#2370c9'}],[1,{background:'#2370c9'}]])
    track('.submit',[[.59,{opacity:1}],[.65,{opacity:0}],[1,{opacity:0}]])
    return [[0,30,55],[.19,69,44,true],[.42,35,47],[.575,25,62,true],[.78,46,56]]
  }

  let dictation, finished=false
  function sync() {
    const running = visible && !document.hidden && !paused
    dictation?.sync(running)
    for (const animation of animations) {
      if (running && animation.playState === 'paused') animation.play()
      else if (!running && animation.playState === 'running') animation.pause()
    }
    pause.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor"><path d="'+
      (paused?'M5 2L18 10L5 18Z':'M4 3H8V17H4ZM12 3H16V17H12Z')+'"/></svg>'+(paused?'Reproducir':'Pausar')
  }

  function select(index, sound=false) {
    finished=false
    dictation?.destroy()
    dictation = null
    find('#voice').hidden = index !== 1
    scene.classList.toggle('dictating',index===1)
    active = index
    animations.forEach(a => { a.onfinish=null; a.cancel() })
    animations = []
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===active))
    shot.src = images[index].src
    shot.alt = tabs[index].querySelector('span').textContent
    find('#guide').href = '/es/'+tabs[index].dataset.page+'/'
    find('#guide').textContent = 'Explorar '+labels[index]+' →'
    if(index===1){
      dictation = createDictation(scene, tabs[index].querySelector('i'), sound, () => {
        if(sound || reduced.matches || location.hash==='#ditado'){
          finished=true
          paused=true
          dictation.mute()
          sync()
          return
        }
        select(2)
      })
      sync()
      return
    }
    const path = index===0 ? agenda() : exercises()
    const result = ['Cita reservada · 12:10',null,'Ejercicio completado · 2 de 2 series'][index]
    scene.insertAdjacentHTML('beforeend','<div class="toast"><b>✓</b>'+result+'</div>'+
      '<svg class="pointer" viewBox="0 0 32 40"><path fill="#10223d" stroke="white" stroke-width="2" stroke-linejoin="round" d="M2 2L28 21L17 22L24 35L17 38L11 25L3 33Z"/></svg>')
    cursor(path)
    show('.toast',index === 2 ? .69 : .755)
    track(scene,[[0,{opacity:0}],[.045,{opacity:1}],[.95,{opacity:1}],[1,{opacity:0}]])
    const clock = track(tabs[index].querySelector('i'),[[0,{transform:'scaleX(0)'},'linear'],[1,{transform:'scaleX(1)'}]])
    clock.onfinish = () => {
      if (reduced.matches) paused=true
      select(paused?index:(index+1)%tabs.length)
    }
    sync()
  }
  tabs.forEach((tab,index)=>tab.onclick=()=>{if(finished)paused=reduced.matches;select(index)})
  pause.onclick=()=>{paused=!paused;if(finished)select(1);else sync()}
  find('#repeat').onclick=()=>{paused=false;select(active,dictation?.audible)}
  find('#voice').onclick=()=>{
    if(dictation?.audible) dictation.mute()
    else { paused=false;select(1,true) }
  }
  find('#try-lia').onclick=event=>{
    event.preventDefault()
    paused=false
    select(1,true)
    find('.stage').scrollIntoView({block:'center'})
  }
  function showDictation(){
    if(location.hash==='#ditado'){
      select(1)
      find('.stage').scrollIntoView({block:'center'})
    }
  }
  window.addEventListener('hashchange',showDictation)
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{paused=reduced.matches;select(active)})
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.3
    sync()
  },{threshold:[0,.3]}).observe(find('.stage'))
  select(0)
  showDictation()
})()
