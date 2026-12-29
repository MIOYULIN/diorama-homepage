import * as T from 'three'
import {site} from './config/site.js'
import {buildSite} from './architecture.js'
import {chambers} from './chambers.js'
import {grainMap,palette,sky} from './materials.js'

const setup={
  work:[2.84,2.93,0,1,.87,.7],about:[2.23,2.46,-.08,1,.92,.78],
  journey:[3.16,3.94,.04,1,.79,.58],notes:[2.19,2.83,-.02,1,.81,.67],contact:[2.98,3.48,.02,.65,.92,1]
}

export function chamber(renderer,id,small,invalidate){
  const [eye,target,angle,...tint]=setup[id],scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.04,200)
  let seed=341
  const uniforms={grain:{value:grainMap(()=>((seed=seed*16807%2147483647)/2147483647),renderer.capabilities.getMaxAnisotropy())},
    time:{value:0},aerial:{value:0},lamps:{value:new Float32Array(6)},interval:{value:32},allLit:{value:0},
    indoor:{value:1},practical:{value:new T.Vector3(...tint)}}
  function theme(){for(const [k,v] of Object.entries(palette()))uniforms[k]={value:v}}
  if(invalidate)uniforms.invalidate={value:invalidate}
  theme()
  const model=buildSite(renderer,uniforms,1,small,false,chambers[id])
  scene.add(sky(uniforms),model)
  return {theme,draw(w,h,time,advance=1,yaw=0,pitch=0){
    uniforms.time.value=time
    for(const m of model.children)m.userData.animate?.(time)
    camera.aspect=w/h
    camera.fov=T.MathUtils.clamp(65/Math.sqrt(camera.aspect),35,77)
    camera.position.set(.69*Math.sin(time*.25)*advance,eye+.064*Math.sin(time*.6),1.2-advance*2.44+Math.max(0,1.22-camera.aspect)*2.68)
    camera.lookAt(0,target,-9)
    camera.rotateY(angle+yaw);camera.rotateX(pitch)
    camera.updateProjectionMatrix();renderer.render(scene,camera)
  },dispose(){
    scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
    uniforms.grain.value.dispose()
  }}
}

export function start(){
  const canvas=document.querySelector('#interior'),strip=canvas.parentElement,button=document.querySelector('#expand')
  const small=matchMedia('(max-width:800px) and (pointer:coarse)').matches
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),root=document.documentElement
  const room=chamber(renderer,strip.dataset.room,small,draw)
  let yaw=0,pitch=0,time=0,frame=0,prev=0,visible=true,active=false,finished=false,quality=1,cost=0,count=0
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,small?2.25:2.5,Math.sqrt((small?2200000:8300000)/(w*h)))*quality)
    draw()
  }
  function draw(){
    if(finished)return
    room.draw(canvas.width,canvas.height,time,1,yaw,pitch)
    if(!frame&&visible&&!motion.matches&&!document.hidden)frame=requestAnimationFrame(run)
  }
  function run(now){
    frame=0
    if(!visible||motion.matches||document.hidden||finished)return
    const dt=now-prev
    if(dt<(small?31:15)){frame=requestAnimationFrame(run);return}
    prev=now;time+=Math.min(80,dt)/1000
    if(small){
      cost+=Math.min(100,dt)
      if(++count===60){
        const next=T.MathUtils.clamp(quality+(cost>2860?-.15:cost<2110?.15:0),.7,1)
        count=cost=0
        if(quality!==next){quality=next;return resize()}
      }
    }
    draw()
  }
  function expand(open){
    root.classList.toggle('expanded',open)
    button.title=open?site.labels.collapseWorld:site.labels.expandWorld
    button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(open))
    resize()
  }
  button.onclick=()=>expand(!root.classList.contains('expanded'))
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('expanded'))expand(false)})
  canvas.onpointerdown=e=>{active=true;canvas.setPointerCapture(e.pointerId)}
  canvas.onlostpointercapture=()=>{active=false}
  canvas.onpointermove=e=>{
    if(!active)return
    yaw=T.MathUtils.clamp(yaw+e.movementX/canvas.clientWidth,-.65,.65)
    pitch=T.MathUtils.clamp(pitch+e.movementY/canvas.clientHeight,-.36,.46);draw()
  }
  const observer=new IntersectionObserver(([v])=>{visible=v.isIntersecting;if(visible)draw()})
  const size=new ResizeObserver(resize)
  resize();observer.observe(strip);size.observe(strip)
  root.dataset.renderer='webgl2';button.hidden=false
  window.addEventListener('portfolio-theme-change',()=>{room.theme();draw()})
  motion.onchange=draw;document.addEventListener('visibilitychange',draw)
  function dispose(){
    finished=true;cancelAnimationFrame(frame);observer.disconnect();size.disconnect();room.dispose();renderer.dispose()
  }
  window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
  canvas.addEventListener('webglcontextlost',()=>{
    root.dataset.renderer='html';button.hidden=true;root.classList.remove('expanded');dispose()
  })
}
