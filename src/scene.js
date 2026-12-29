import * as T from 'three'
import {buildSite,spacing} from './architecture.js'
import {grainMap,palette,pool,sky} from './materials.js'
import {controls} from './controls.js'
import {center,length,bankScale} from './island.js'
import {doorX} from './rooms.js'
import {chamber} from './interior.js'
import {site} from './config/site.js'

function release(group){
  group?.traverse(obj=>{
    if(obj.isInstancedMesh)obj.dispose()
    obj.geometry?.dispose()
    obj.material?.dispose()
  })
  group?.removeFromParent()
}

export function createWorld(canvas,{reducedMotion=false,onLost,poster=false,pins=[],portals=[],initial=0,report=()=>{},saved}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:poster})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,1600)
  const reflected=camera.clone(),mirror=new T.WebGLRenderTarget(1,1)
  let seed=29
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const uniforms={grain:{value:grainMap(random,renderer.capabilities.getMaxAnisotropy())},time:{value:0},mirror:{value:mirror.texture},resolution:{value:new T.Vector2()}}
  const lamps=new Float32Array(6),levels=new Float32Array(6)
  const ripple=new T.Vector3(0,0,-10),ray=new T.Raycaster()
  Object.assign(uniforms,{lamps:{value:levels},allLit:{value:0},interval:{value:spacing},ripple:{value:ripple}})
  uniforms.aerial={value:0}
  if(!poster)uniforms.invalidate={value:redraw}
  const water=pool(uniforms)
  water.position.z=center
  let overhead=false,flight=0
  const point=new T.Vector3(),orbit=new T.Object3D(),axis=new T.Vector3(),inverse=new T.Quaternion()
  scene.add(sky(uniforms),water)
  let buildings,scale,small,progress=initial,destination=initial,travel=null,zoom=1
  let paused=false,disposed=false,frame=0,last=0,dirty=true
  const pointer=new T.Vector2(),pan=new T.Vector2(),view=new T.Vector2(),target=new T.Vector2()
  let transit=null
  const ease=T.MathUtils.smootherstep
  function passage(reverse,done){
    if(transit)return
    const i=Math.round(progress),room=chamber(renderer,Object.keys(site.nav)[i],small)
    const buffer=new T.WebGLRenderTarget(canvas.width,canvas.height,{samples:small?0:4})
    const screen=new T.Mesh(new T.PlaneGeometry(2.52*scale,2.91),new T.ShaderMaterial({
      uniforms:{image:{value:buffer.texture},size:uniforms.resolution},
      vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D image;uniform vec2 size;void main(){gl_FragColor=texture2D(image,gl_FragCoord.xy/size);}`
    }))
    screen.position.set(doorX[i]*scale,1.69,-spacing*i-11.04);scene.add(screen)
    transit={reverse,done,room,screen,buffer,value:reverse?1:0,clear(){release(screen);room.dispose();buffer.dispose()}}
    redraw()
  }
  function throughDoor(i){
    const {room,screen,buffer,value:p}=transit
    const align=ease(p,0,.49),step=ease(p,.55,.957),opening=ease(p,.354,.718)
    canvas.dataset.door=p.toFixed(3);canvas.dataset.open=opening.toFixed(3)
    camera.position.lerp(point.set(doorX[i]*scale,1.69,-spacing*i-7.48),align)
    camera.position.z-=step*3.69
    camera.rotation.x*=1-align;camera.rotation.y*=1-align
    camera.fov=T.MathUtils.lerp(camera.fov,52,align);camera.updateProjectionMatrix()
    const inside=step>.935
    if(opening>0){
      renderer.setRenderTarget(inside?null:buffer)
      room.draw(canvas.width,canvas.height,0,ease(p,.47,1))
      renderer.setRenderTarget(null)
    }
    screen.visible=opening>0
    for(const m of buildings.children)if(m.userData.station===i)m.userData.open?.(opening)
    return inside
  }
  function decorate(){
    const theme=palette()
    for(const [key,value] of Object.entries(theme))uniforms[key]={value}
    redraw()
  }
  let quality=0,frames=0,elapsed=0
  function resolution(w,h){
    const cap=small?2.25:2.5
    const peak=Math.min(devicePixelRatio,cap,Math.sqrt((small?2200000:8300000)/(w*h)))
    const ratio=Math.min(peak,Math.max(Math.min(devicePixelRatio,1.25),peak*[1,.84,.68][quality]))
    renderer.setDrawingBufferSize(w,h,ratio)
    renderer.getDrawingBufferSize(uniforms.resolution.value)
    const reflection=(small?.85:1.18)-quality*.14
    mirror.setSize(Math.ceil(w*reflection),Math.ceil(h*reflection))
    dirty=true
  }
  function resize(){
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    const a=w/h
    small=w<801&&matchMedia('(pointer:coarse)').matches
    resolution(w,h)
    camera.aspect=a
    camera.fov=a<1.03?62:54
    camera.updateProjectionMatrix()
    scale=T.MathUtils.clamp(a*Math.tan(camera.fov*Math.PI/360)/.817,.32,1.7)
    water.scale.set(98*bankScale(scale),length,1)
    release(buildings)
    buildings=buildSite(renderer,uniforms,scale,small,a<1.03)
    scene.add(buildings);decorate()
  }

  function survey(t,narrow){
    orbit.rotation.set(-(narrow?1.05:.77)+view.y,(narrow?.074:1.24)+view.x*(narrow?.55:1.3),0,'YXZ')
    inverse.copy(orbit.quaternion).invert()
    // Fit all eight corners, including the exposed section and the tallest antenna.
    const slope=Math.tan(13*Math.PI/180)
    let distance=0
    for(const x of [-.5,.5])for(const y of [-11,15])for(const z of [-.5,.5]){
      point.set(x*water.scale.x,y,z*length).applyQuaternion(inverse)
      distance=Math.max(distance,point.z+Math.max(Math.abs(point.x)/camera.aspect/.92,Math.abs(point.y)/.78)/slope)
    }
    // Pull back along the viewing axis so the walk stays in frame during ascent.
    axis.set(0,0,-9).applyQuaternion(camera.quaternion).add(camera.position)
    axis.lerp(point.set(0,3,center),t)
    camera.quaternion.slerp(orbit.quaternion,t)
    camera.position.set(0,0,T.MathUtils.lerp(9,distance,t*t)).applyQuaternion(camera.quaternion).add(axis)
    camera.position.y+=Math.sin(Math.PI*t)*14
  }
  function draw(){
    const start=1-T.MathUtils.smoothstep(progress,0,1),end=T.MathUtils.smoothstep(progress,4,5)
    const narrow=camera.aspect<1.03
    const stationId=Math.round(progress)
    uniforms.localEnv.value=buildings.userData.probes[stationId]
    const y=T.MathUtils.lerp(narrow?4.08:3.4,narrow?1.95:2.48,start+end)
    const turn=Math.sin(progress*Math.PI),lift=turn*turn,time=uniforms.time.value
    const t=T.MathUtils.smootherstep(flight,0,1)
    uniforms.aerial.value=t
    if(t>0)camera.layers.enable(1);else camera.layers.disable(1)
    camera.fov=T.MathUtils.lerp((narrow?62:54)+lift*4,26,t)
    // The low arch at the steps leaves a smaller clearance than the roof of the gallery.
    const underpass=1-T.MathUtils.smoothstep(Math.abs(progress-3.54),.07,.34)
    const height=T.MathUtils.lerp(y+lift*(narrow?.16:.52+.26*Math.sin(progress*2)),2.65,underpass)
    const stop=Math.floor(progress),mix=T.MathUtils.smootherstep(progress-stop,0,1)
    const framing=values=>T.MathUtils.lerp(values[stop],values[Math.min(5,stop+1)],mix)
    const distance=framing([.82,1.95,3.94,4.06,1.92,3.18])
    camera.position.set(turn*(narrow?.28:.93)*(1-underpass),height,distance-progress*spacing)
    camera.rotation.order='YXZ'
    camera.rotation.set(framing([narrow?.177:.134,.048,.017,.074,.044,.194])+view.y-.042*lift,view.x+turn*.082,.025*turn*lift)
    camera.fov/=T.MathUtils.lerp(zoom,1,t)
    camera.updateProjectionMatrix()
    if(t)survey(t,narrow)
    camera.updateMatrixWorld()
    if(transit&&throughDoor(stationId))return
    report(stationId,!!travel,flight,zoom,view.x,view.y)
    portals.forEach((el,i)=>{
      const s=i+1
      el.hidden=overhead||t>0||!!travel||!!transit||stationId!==s
      if(el.hidden)return
      point.set(doorX[s]*scale,1.98,-s*spacing-10.75)
      point.project(camera)
      el.hidden=Math.abs(point.x)>1-145/canvas.clientWidth||point.y<Math.max(-.58,-1+(canvas.clientHeight<=530?158:305)/canvas.clientHeight)||point.y>Math.min(.72,1-198/canvas.clientHeight)||point.z>1||point.z< -1
      el.style.left=(1+point.x)*50+'%';el.style.top=(1-point.y)*50+'%'
    })
    if(overhead)pins.forEach((pin,i)=>{
      pin.hidden=t<1
      if(pin.hidden)return
      point.set(0,9,-i*spacing-9).project(camera)
      pin.style.left=(1+point.x)*50+'%';pin.style.top=(1-point.y)*50+'%'
    })
    for(const mesh of buildings.children){
      const station=mesh.userData.station
      mesh.visible=t>0||station===null||Math.abs(station-stationId)<3
      if(mesh.visible)mesh.userData.animate?.(time)
    }
    if((dirty||!small||!quality||frames%3===0)&&t<.99){
      reflected.copy(camera)
      reflected.layers.disable(1)
      reflected.position.y=-.62-camera.position.y
      reflected.rotation.x*=-1
      water.visible=false
      renderer.setRenderTarget(mirror);renderer.render(scene,reflected)
      renderer.setRenderTarget(null)
      water.visible=true
    }
    dirty=false
    renderer.render(scene,camera)
  }

  function redraw(){
    dirty=true
    if(!poster&&!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function tick(now){
    frame=0
    if(disposed||document.hidden)return
    const run=!paused&&!reducedMotion
    const dt=Math.min(90,now-last)
    if(dirty||dt>=(small?31:15)){
      // Hysteresis keeps the render target stable across short frame spikes.
      if(small&&run&&last&&!transit){
        elapsed+=dt
        if(++frames>=60){
          const avg=elapsed/frames
          const next=quality+(avg>(small?46:32)?1:avg<(small?35:20)?-1:0)
          if(next>=0&&next<=2&&next!==quality){
            quality=next;resolution(canvas.clientWidth,canvas.clientHeight)
          }
          frames=elapsed=0
        }
      }
      last=now
      if(transit){
        transit.start??=now
        const u=reducedMotion?1:Math.min(1,(now-transit.start)/(transit.reverse?1120:1550))
        transit.value=transit.reverse?1-u:u
        draw()
        if(u<1){frame=requestAnimationFrame(tick);return}
        const {clear,done,reverse}=transit
        clear();transit=null;done()
        if(!reverse)return
        delete canvas.dataset.door;delete canvas.dataset.open
      }
      const blend=run?1-Math.exp(-dt*.012):1
      target.copy(pan)
      if(run){
        target.add(pointer)
        uniforms.time.value+=dt*.001
      }
      if(flight!==Number(overhead)){
        flight=run?T.MathUtils.clamp(flight+(overhead?dt:-dt)/1320,0,1):Number(overhead)
        dirty=true
      }
      if(travel){
        travel.start??=now
        const u=!run?1:Math.min(1,(now-travel.start)/travel.duration)
        progress=T.MathUtils.lerp(travel.from,destination,.5-.5*Math.cos(u*Math.PI))
        if(u===1)travel=null
        dirty=true
      }
      if(view.distanceTo(target)>.00005){view.lerp(target,blend);dirty=true}
      for(let i=0;i<levels.length;i++){
        const diff=lamps[i]-levels[i]
        if(!diff)continue
        levels[i]=Math.abs(diff)<.002?lamps[i]:levels[i]+diff*(run?1-Math.exp(-dt*.005):1)
        dirty=true
      }
      uniforms.allLit.value=T.MathUtils.smootherstep(Math.min(...levels),.6,1)
      draw()
    }
    if(run||travel)frame=requestAnimationFrame(tick)
  }
  const listeners=new AbortController()
  function dispose(){
    if(disposed)return
    disposed=true;listeners.abort();cancelAnimationFrame(frame)
    transit?.clear();transit=null;release(scene);uniforms.grain.value.dispose();mirror.dispose();renderer.dispose()
  }
  resize()
  if(saved?.station===initial&&[saved.x,saved.y,saved.zoom].every(Number.isFinite)){pan.set(saved.x,saved.y);view.copy(pan);zoom=saved.zoom}
  if(poster)draw()
  else{
    const options={signal:listeners.signal}
    window.addEventListener('resize',resize,options)
    document.addEventListener('visibilitychange',()=>{
      cancelAnimationFrame(frame);frame=0;redraw()
    },options)
    canvas.addEventListener('webglcontextlost',()=>{dispose();onLost()},options)
  }
  function rotate(x,y){
    pan.x=T.MathUtils.clamp(pan.x+x,-.98,.98)
    pan.y=T.MathUtils.clamp(pan.y+y,-.5,.58)
    redraw()
  }
  function splash(x,y){
    if(x===undefined){
      ripple.set(-2.5*Math.sqrt(scale),-spacing*progress-8.4,uniforms.time.value)
    }else{
      ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera)
      const solid=ray.intersectObject(buildings,true)[0]
      if(solid?.object.userData.hit){solid.object.userData.hit();redraw();return 'pendant'}
      const hit=ray.intersectObject(water,false)[0]
      if(!hit||hit.distance>32)return false
      if(solid&&solid.distance<hit.distance)return false
      ripple.set(hit.point.x,hit.point.z,uniforms.time.value)
    }
    redraw()
    return true
  }
  return {
    passage,
    snapshot(){return {station:Math.round(progress),x:pan.x,y:pan.y,zoom}},
    ...(poster?{renderPoster(i){progress=i;draw()},renderDoor(i,t){
      progress=i
      if(!transit)passage(false,()=>{})
      transit.value=t;draw()
      if(t===1){transit.clear();transit=null;for(const m of buildings.children)m.userData.open?.(0)}
    }}:{}),
    drag(dx,dy){rotate(dx*(overhead?1:1.75/zoom),dy*(overhead?.48:1.2/zoom))},
    magnify(factor){if(!overhead){zoom=T.MathUtils.clamp(zoom*factor,.8,6);redraw()}},
    go(index){
      zoom=1;pan.set(0,0);pointer.set(0,0);overhead=false
      destination=index
      travel=index===progress?null:{from:progress,duration:1320}
      redraw()
    },
    splash,redraw,
    survey(value){overhead=value;pan.set(0,0);redraw()},
    light(index,value){lamps[index]=Number(value);redraw()},
    setTheme:decorate,dispose,rotate,
    pause(value){paused=value;redraw()},
    reduce(value){reducedMotion=value;redraw()},
    aim(x,y){if(!overhead)pointer.set(-x*.043/zoom,y*.024/zoom)},
    nudge(key){
      if(!key)pan.set(0,0)
      rotate(({ArrowLeft:.046,ArrowRight:-.046})[key]||0,({ArrowUp:.04,ArrowDown:-.04})[key]||0)
    }
  }
}
export function start(){controls(createWorld)}
export function renderInterior(canvas,i){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setDrawingBufferSize(w,h,1)
  const room=chamber(renderer,Object.keys(site.nav)[i],false)
  room.draw(w,h,0);room.dispose();renderer.dispose()
}
