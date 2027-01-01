(() => {
  const $ = id => document.getElementById(id)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const avatar = document.querySelector('[data-pair-mode=chair]')
  const saveData = Boolean(navigator.connection?.saveData)
  const radians = Math.PI / 180
  const clamp = n => Math.min(1,Math.max(0,n))
  const ease = n => (1-Math.cos(Math.PI*clamp(n)))/2
  const standing = '/assets/aql-move-levantar-20261215.webp'
  const seated = '/assets/aql-move-sentar-20261215.webp'
  const preload = new Image()
  preload.src = standing
  const points = Array.from({length:6},()=>{
    const point = document.createElementNS('http://www.w3.org/2000/svg','circle')
    point.setAttribute('r',5)
    $('joints').append(point)
    return point
  })
  // Sagittal plane. Fixed foot and limb lengths, with trunk flexion leading lift-off.
  function pose(t){
    const phase = t%1
    const u = 2*Math.min(phase,1-phase)
    const lift = ease((u-.22)/.73)
    const lean = ease(u/.32)*(1-ease((u-.32)/.64))
    const shin = (3+lean*11)*radians
    const thigh = (88*(1-lift)+2)*radians
    const trunk = (3+lean*34)*radians
    const ankle=[183,333]
    const knee=[ankle[0]+78*Math.sin(shin),ankle[1]-78*Math.cos(shin)]
    const hip=[knee[0]-77*Math.sin(thigh),knee[1]-77*Math.cos(thigh)]
    const shoulder=[hip[0]+98*Math.sin(trunk),hip[1]-98*Math.cos(trunk)]
    const head=[shoulder[0]+6+23*Math.sin(trunk),shoulder[1]-39+10*lean]
    // The avatar's reviewed variant starts with arms forward and relaxes them at the top.
    // Fixed arm lengths in this simplified lateral illustration, not motion capture.
    const arm=(90*(1-lift)+5*lift)*radians
    const elbow=[shoulder[0]+40*Math.sin(arm),shoulder[1]+40*Math.cos(arm)]
    const wrist=[elbow[0]+34*Math.sin(arm),elbow[1]+34*Math.cos(arm)]
    const flexion=180-Math.acos(clampDot(((hip[0]-knee[0])*(ankle[0]-knee[0])+(hip[1]-knee[1])*(ankle[1]-knee[1]))/(77*78)))/radians
    return {ankle,knee,hip,shoulder,head,elbow,wrist,flexion,lift}
  }
  function clampDot(x){return Math.max(-1,Math.min(1,x))}
  function center(node,[x,y]){
    node.setAttribute('cx',x)
    node.setAttribute('cy',y)
  }
  const graphPoint=t=>[50*t,61-pose(t).flexion*.58]
  const curve = Array.from({length:481},(_,i)=>graphPoint(i/60))
  let time=0, last=0, frame=0, playing=!reduced.matches&&!saveData, visible=false
  function draw(){
    const {head,shoulder,hip,knee,ankle,elbow,wrist,flexion,lift}=pose(time)
    const path='M211 349 L183 349 L'+[ankle,knee,hip,shoulder,elbow,wrist].join(' L')
    $('body').setAttribute('d',path)
    $('limbs').setAttribute('d',path+' M'+shoulder+' L'+head)
    center($('head'),head)
    ;[ankle,knee,hip,shoulder,elbow,wrist].forEach((p,i)=>center(points[i],p))
    const towards=(p,len)=>p.map((v,i)=>knee[i]+(v-knee[i])*26/len)
    $('arc').setAttribute('d','M'+knee+' L'+towards(hip,77)+' A26 26 0 0 0 '+towards(ankle,78)+' Z')
    $('degrees').setAttribute('x',knee[0]+22)
    $('degrees').setAttribute('y',knee[1]+4)
    $('angle').textContent=$('degrees').textContent=Math.round(flexion)+'°'
    $('count').textContent=Math.floor(time)+' / 8'
    const tip=graphPoint(time)
    $('trace').setAttribute('d','M'+curve.slice(0,Math.floor(time*60)+1).join(' L')+' L'+tip)
    center($('tip'),tip)
    const image=lift>.5?standing:seated
    if($('reference').getAttribute('src')!==image){
      $('reference').src=image
      $('reference').alt=lift>.5?'De pie':'Posición sentada'
    }
  }
  let rest=0
  function tick(now){
    const delta=last?Math.min(now-last,100):0
    last=now
    // The animation and schematic use the same repetition clock when the exact avatar is available.
    // Angles remain the mathematical illustration, not a sensor measurement or a claim about the avatar's joint angles.
    const duration=Number(avatar?.dataset.duration),clock=Number(avatar?.dataset.time),loops=Number(avatar?.dataset.loops)
    if(avatar?.dataset.visual==='avatar'&&avatar.dataset.loaded==='true'&&duration>0&&Number.isFinite(clock)&&Number.isFinite(loops)){
      time=(loops%8)+Math.min(.99999,Math.max(0,clock/duration));rest=0;draw()
    }else if(time>=8){
      rest+=delta
      if(rest>=1500){time=0;rest=0;draw()}
    }else{
      time=Math.min(8,time+delta/4900)
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(frame)
    last=0
    $('run').textContent=playing?'Ⅱ':'▶'
    $('run').setAttribute('aria-label',playing?'Pausar animación':'Continuar animación')
    if(playing && visible && !document.hidden) frame=requestAnimationFrame(tick)
  }
  $('run').onclick=()=>{playing=!playing;const avatarPlay=avatar?.querySelector('[data-pair-play]');if(avatarPlay&&!avatarPlay.disabled&&avatar.dataset.paused===String(playing))avatarPlay.click();sync()}
  reduced.addEventListener('change',()=>{playing=!reduced.matches&&!saveData;sync()})
  document.addEventListener('visibilitychange',sync)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe($('skeleton'))
  draw()
  sync()

  let completed=0
  $('complete').onclick=()=>{
    completed=(completed+1)%3
    $('complete').textContent=completed===2?'Reiniciar':'Completar serie'
    $('nextSet').textContent=completed===2?'Ejercicio completado':'Serie '+(completed+1)+' de 2 · 8 repeticiones'
    $('summary').textContent=completed+' de 2 series completadas'
    document.querySelector('.meter div').style.width=50*completed+'%'
    document.querySelectorAll('.setRow').forEach((row,i)=>{
      row.classList.toggle('done',completed>i)
      row.querySelector('span').textContent=completed>i?'✓ 8 repeticiones':'Pendiente'
    })
  }
})()
