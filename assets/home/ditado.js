// Timeline for a fictional example. Only the scripted phrases are read aloud.
function createDictation(scene, progress, withVoice, finish) {
  const script = [
    ['Dor no joelho direito, cinco em dez.', 2858],
    ['E na face anterior da coxa direita.', 2417],
    ['Flexão do joelho até noventa graus.', 2498],
    ['Dificuldade ao levantar da cadeira.', 2393],
    ['Plano para casa. Marcha sentado.', 2904],
    ['E sentar e levantar.', 1767]
  ]
  const audio = new Audio('/assets/home/ditado.mp3')
  audio.preload='none'
  const voice = document.querySelector('#voice')
  const review = 7500
  const exerciseHold = 2600
  const total = script.reduce((sum,[,ms])=>sum+ms,review+exerciseHold)
  let frame, last=0, step=0, elapsed=0, previous=0, running=false, disposed=false
  let audible=withVoice, status='', position=0
  scene.innerHTML = `
    <div class="record">
      <div class="head"><img src="/aql-fisio-mark.svg" alt="">LIA · Ditado clínico <span>Simulação</span></div>
      <div class="anatomy"><img src="/assets/home/corpo.webp" alt=""><i class="knee"></i><i class="thigh"></i></div>
      <div class="paper">
        <div class="listening"><div class="bars"></div><b>A transcrever</b></div>
        <div class="lines"></div>
        <div class="prescription"><div><i></i>Marcha sentado</div><div><i></i>Sentar e levantar</div></div>
        <div class="soap">
          <strong>Nota SOAP</strong><small>Para validação clínica</small>
          <div><b>S</b>Dor no joelho direito (5/10) e na face anterior da coxa direita.</div>
          <div><b>O</b>Flexão do joelho até 90°.</div>
          <div><b>A</b>Dificuldade ao levantar da cadeira.</div>
          <div><b>P</b>Marcha sentado e sentar e levantar em casa.</div>
        </div>
      </div>
    </div>`
  const get = selector=>scene.querySelector(selector)
  const bars=Array.from({length:15},()=>get('.bars').appendChild(document.createElement('i')))
  const lines=script.map(([text])=>{
    const line=document.createElement('span')
    line.textContent=text+' '
    get('.lines').append(line)
    return line
  })
  const features=[
    ['.knee',0,.52],['.thigh',1,.84],['.prescription div:first-child',4,.85],
    ['.prescription div:last-child',5,.7],['.soap',6,0]
  ].map(([selector,...time])=>[get(selector),...time])
  function render(){
    const fraction=step===script.length ? elapsed/review : Math.min(1,elapsed/Math.max(1,script[step][1]-400))
    progress.style.transform='scaleX('+Math.min(1,position/total)+')'
    lines.forEach((line,i)=>{
      line.hidden=i>step
      if(i===step){
        const words=script[i][0].split(' ')
        const phrase=words.slice(0,Math.min(words.length,1+Math.floor(fraction*words.length))).join(' ')+' '
        if(line.textContent!==phrase) line.textContent=phrase
      } else if(i<step && line.textContent!==script[i][0]+' ') line.textContent=script[i][0]+' '
    })
    for(const [el,i,t] of features) el.classList.toggle('shown',step>i || (step===i && fraction>=t))
    bars.forEach((bar,i)=>bar.style.height=(20+75*Math.abs(Math.sin(elapsed*.008+i*1.41)*Math.cos(i*.47+elapsed*.002)))+'%')
  }
  function updateButton(){
    voice.textContent=audible?'Silenciar':status || 'Ouvir ditado'
    voice.setAttribute('aria-pressed',String(audible))
  }
  function mute(message=''){
    audio.pause()
    audible=false
    status=message
    updateButton()
  }
  function tick(now){
    if(disposed||!running)return
    if(audible && !audio.ended) position=audio.currentTime*1000
    else if(last) position+=Math.min(now-last,150)
    last=now
    if(position>=total){finish();return}
    const limit=script[step]?.[1]||review
    if(step<script.length && position>=previous+limit+(step===script.length-1 ? exerciseHold : 0)){
      previous+=limit
      step++
      if(step===script.length) previous+=exerciseHold
    }
    elapsed=position-previous
    if(position>=total-review-exerciseHold){
      get('.listening b').textContent='Exercícios identificados'
      get('.bars').hidden=true
    }
    render()
    frame=requestAnimationFrame(tick)
  }
  function sync(play){
    if(play===running)return
    running=play
    last=0
    if(play){
      if(audible && !audio.ended) audio.play().catch(error=>{
        if(!disposed && running && error.name!=='AbortError')mute('Tentar ouvir')
      })
      frame=requestAnimationFrame(tick)
    }else{
      cancelAnimationFrame(frame)
      audio.pause()
    }
  }
  updateButton()
  render()
  return {sync,mute,get audible(){return audible},destroy(){
    disposed=true
    cancelAnimationFrame(frame)
    audio.pause()
    progress.style.removeProperty('transform')
    scene.replaceChildren()
  }}
}
