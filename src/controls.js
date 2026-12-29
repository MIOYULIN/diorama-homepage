import {site} from './config/site.js'

export function controls(createWorld){
  const root=document.documentElement,$=id=>document.getElementById(id)
  const ids=Object.keys(site.nav),motion=matchMedia('(prefers-reduced-motion: reduce)')
  const pins=[...$('island-map').children],portals=[...document.querySelectorAll('.portal')]
  const field=$('main'),survey=$('survey'),lamp=$('lamp'),play=$('play')
  const lights=new Set(),touches=new Map(),hashIndex=()=>Math.max(0,ids.indexOf(location.hash.slice(1)))
  let stage=hashIndex(),above=false,paused=false,moved=false,world
  const events=new AbortController(),options={signal:events.signal}
  function sync(key,value){if(field.dataset[key]!==value)field.dataset[key]=value}
  function lightState(){
    const lit=lights.has(stage)
    lamp.setAttribute('aria-pressed',String(lit))
    lamp.title=lit?site.play.darken:site.play.light
    lamp.querySelector('span').textContent=lights.size===ids.length?site.play.complete:`${lit?site.play.lit:site.play.light} ${lights.size}/${ids.length}`
  }
  function report(index,travelling,flight,zoom,yaw,pitch){
    root.classList.toggle('travelling',travelling)
    root.classList.toggle('inspecting',zoom>1.15||Math.abs(yaw)>.12||Math.abs(pitch)>.1)
    sync('angle',[yaw,pitch].map(v=>v.toFixed(3)).join(','))
    sync('zoom',zoom.toFixed(2))
    sync('flight',flight.toFixed(3))
    if(root.dataset.stage===String(index))return
    stage=index;root.dataset.stage=index
    $('world-stage-label').textContent=site.numbers[stage]
    $('world-progress-bar').style.transform=`scaleX(${(stage+1)/6})`
    $('figure').textContent=site.stations[index]
    for(const [i,pin] of pins.entries()){
      if(i===stage)pin.setAttribute('aria-current','location');else pin.removeAttribute('aria-current')
    }
    lightState()
  }
  function fallback(){
    events.abort()
    root.dataset.renderer='html'
    root.classList.remove('survey','inspecting','world-ready','travelling','crossing');delete root.dataset.stage
    for(const el of portals)el.hidden=true
    pins.forEach((el,i)=>{el.onclick=null;el.hidden=false;el.href=i?'./'+ids[i]+'.html':'./'})
    field.onpointerdown=field.onpointerup=field.onpointermove=field.onpointercancel=field.oncontextmenu=null
    motion.onchange=null
  }
  if(!$('world-canvas').getContext('webgl2',{antialias:true,alpha:true}))return fallback()
  world=createWorld($('world-canvas'),{initial:stage,pins,portals,report,reducedMotion:motion.matches,onLost:fallback,saved:history.state?.view})
  root.classList.add('world-ready');root.dataset.renderer='webgl2'
  lamp.hidden=$('wave').hidden=false
  function map(open){
    above=open;root.classList.toggle('survey',open)
    survey.setAttribute('aria-pressed',String(open))
    survey.title=open?site.labels.resume:site.labels.survey;survey.setAttribute('aria-label',survey.title)
    pins.forEach(el=>el.hidden=open)
    world.survey(open)
  }
  function go(index,push=true){
    if(root.classList.contains('crossing'))return
    if(above)map(false)
    if(push&&location.hash!=='#'+ids[index])history.pushState(null,'','#'+ids[index])
    world.go(index)
  }
  pins.forEach((el,i)=>{
    el.href='#'+ids[i]
    el.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();go(i)}
  })
  window.addEventListener('hashchange',()=>go(hashIndex(),false),options)
  window.addEventListener('portfolio-theme-change',()=>world.setTheme(),options)
  window.addEventListener('pagehide',e=>{if(!e.persisted)world.dispose()},options)
  function pass(reverse,finish){
    const complete=()=>{root.classList.remove('crossing');finish()}
    if(motion.matches)return complete()
    root.classList.add('crossing')
    try{world.passage(reverse,complete)}catch{complete()}
  }
  function returning(){
    if(stage&&(history.state?.door||document.referrer===portals[stage-1].href)){
      history.replaceState({view:history.state?.view},'')
      pass(true,()=>{if(hashIndex()!==stage)go(hashIndex(),false)})
    }
  }
  returning()
  window.addEventListener('pageshow',e=>{if(e.persisted)returning()},options)
  document.addEventListener('click',e=>{
    const link=e.target.closest('a')
    if(!link||link.hash||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
    const door=link.classList.contains('portal')
    history.replaceState({view:world.snapshot(),door},'')
    if(door){e.preventDefault();pass(false,()=>location.assign(link.href))}
  },options)
  window.addEventListener('blur',()=>{touches.clear()},options)
  survey.onclick=()=>map(!above)
  $('reset').onclick=()=>go(Math.max(0,stage))
  lamp.onclick=()=>{
    if(lights.has(stage))lights.delete(stage);else lights.add(stage)
    world.light(stage,lights.has(stage));lightState()
  }
  $('wave').onclick=()=>world.splash()
  play.hidden=motion.matches
  motion.onchange=()=>{world.reduce(motion.matches);play.hidden=motion.matches}
  play.onclick=()=>{
    paused=!paused;world.pause(paused);play.classList.toggle('paused',paused)
    play.title=paused?site.labels.playLabel:site.labels.pause;play.setAttribute('aria-label',play.title)
  }
  document.addEventListener('keydown',e=>{
    if(root.classList.contains('crossing')||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||!$('mobile-menu').hidden)return
    if(e.key==='Escape')return above?map(false):go(stage)
    if(/^[1-6]$/.test(e.key))return go(+e.key-1)
    if(e.key==='PageUp'||e.key==='PageDown')return go(Math.min(5,Math.max(0,stage+(e.key==='PageUp'?-1:1))))
    if(e.key.startsWith('Arrow')){e.preventDefault();world.nudge(e.key)}
    if(e.key==='+'||e.key==='-')world.magnify(e.key==='+'?1.12:1/1.12)
  },options)
  field.addEventListener('wheel',e=>{e.preventDefault();world.magnify(Math.exp(-e.deltaY*.0012))},{...options,passive:false})
  field.oncontextmenu=e=>e.preventDefault()
  field.onpointerdown=e=>{
    if(e.target.closest('a'))return
    field.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);moved=touches.size>1
  }
  const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  field.onpointermove=e=>{
    const old=touches.get(e.pointerId)
    if(!old){if(e.pointerType==='mouse')world.aim(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5);return}
    if(!moved&&distance(old,e)<4)return
    moved=true;touches.set(e.pointerId,e)
    const other=[...touches.values()].find(p=>p.pointerId!==e.pointerId)
    if(other){
      world.magnify(Math.max(1,distance(other,e))/Math.max(1,distance(other,old)))
      world.drag((e.clientX-old.clientX)/innerWidth*.5,(e.clientY-old.clientY)/innerHeight*.5)
    }else world.drag((e.clientX-old.clientX)/innerWidth,(e.clientY-old.clientY)/innerHeight)
  }
  field.onpointerup=e=>{
    if(touches.delete(e.pointerId)&&!moved&&!above)world.splash(e.clientX/innerWidth,e.clientY/innerHeight)
  }
  field.onpointercancel=e=>touches.delete(e.pointerId)
}
