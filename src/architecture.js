import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {concrete} from './materials.js'
import {stations,relief} from './rooms.js'
import {island} from './island.js'
import {pendant} from './landscape.js'
import {facilities} from './harbour.js'
import {irradiance} from './irradiance.js'

export const spacing=32

// The central causeway stays open across the full length of the site.
export function buildSite(renderer,uniforms,scale,small,narrow,interior){
  const site=new T.Group()
  const stretch=new T.Matrix4().makeScale(scale,1,1),inverseScale=stretch.clone().invert()
  const material=concrete(uniforms,small)
  const batches=new Map()
  function place(shape,matrix,tone,surface){
    if(!batches.has(shape))batches.set(shape,[])
    batches.get(shape).push({matrix,tone,surface})
  }
  function box(x,y,z,w,h,d,grade=.86,surface=0){
    place('box',new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),grade,surface)
  }
  // One instanced draw per primitive and room. Keep the promenade visible between rooms.
  function flush(station,submerged=false){
    for(const [shape,instances] of batches){
      const geometry=shape==='box'?new T.BoxGeometry():shape==='rock'?new T.DodecahedronGeometry(.5):
        shape==='panel'||shape==='ashlar'?relief(shape,small):new T.CylinderGeometry(.5,.5,1,shape==='rod'?8:48)
      const mesh=new T.InstancedMesh(geometry,material,instances.length)
      const codes=new Float32Array(instances.length*2)
      instances.forEach(({matrix,tone,surface},i)=>{
        codes[2*i]=tone;codes[2*i+1]=surface
        mesh.setMatrixAt(i,matrix)
      })
      geometry.setAttribute('finish',new T.InstancedBufferAttribute(codes,2))
      mesh.userData.station=station
      if(submerged)mesh.layers.set(1)
      site.add(mesh)
    }
    batches.clear()
  }
  if(!interior){
  const path=1.72*Math.sqrt(scale)
  for(let j=-2;j<96;j++){
    const z=-j*1.8
    box(0,-.29,z,path*2,.43,1.8,.26,1)
    for(const s of [-1,1]){
      box(s*(path-.13)/2,-.04,z,path-.15,.08,1.782,.87+.045*Math.cos(j+s),6)
      box(s*(path-.038),-.047,z,.075,.125,1.79,.46,1)
      for(let i=0;i<7;i++)box(s*(path-.096),-.023,z-.76+i*.254,.051,.049,.031,.56,1)
      if(j%3===0)box(s*(path-.17),.004,z,.033,.008,.62,2,1)
    }
  }
  flush(null)
  island({box,place,flush},scale,spacing)
  }

  const up=new T.Vector3(0,1,0)
  for(const [station,build] of (interior?[interior]:stations).entries()){
    const z0=-station*spacing
    const profiles=[]
    // Sections are drawn as (x,height), (x,depth) or (depth,height).
    // Extrusion gives every reveal a real soffit, jambs and a back face.
    function section(plane,offset,thickness,outline,tone,finish=0,openings=[]){
      const path=coords=>coords.map(([x,y])=>new T.Vector2(x,y))
      const shape=new T.Shape(path(outline))
      for(const hole of openings)shape.holes.push(new T.Path(path(hole)))
      const g=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false})
      g.translate(0,0,offset-thickness/2)
      if(plane==='xz')g.rotateX(Math.PI/2).translate(0,2*offset,0)
      if(plane==='zy')g.rotateY(-Math.PI/2).translate(2*offset,0,0)
      g.scale(scale,1,1).translate(0,0,z0)
      const codes=new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)
      for(let i=0;i<codes.count;i++)codes.setXY(i,tone,finish)
      g.setAttribute('finish',codes)
      profiles.push(g)
    }
    const at=([x,y,z])=>new T.Vector3(x*scale,y,z0+z)
    // Scale the endpoints before orienting braces so joints still meet in portrait.
    function beam(a,b,width,tone=.3,surface=1,depth=0){
      const start=at(a),end=at(b),v=end.clone().sub(start)
      const size=new T.Vector3(width,v.length()+width*.035,depth||width)
      const q=new T.Quaternion().setFromUnitVectors(up,v.normalize())
      place(depth?'box':'rod',new T.Matrix4().compose(start.lerp(end,.5),q,size),tone,surface)
    }
    function solid(shape,x,y,z,w,h,d,tone,surface=0,rx=0,ry=0,rz=0){
      const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
      matrix.scale(new T.Vector3(w,h,d)).premultiply(new T.Matrix4().makeScale(scale,1,1))
      place(shape,matrix.setPosition(at([x,y,z])),tone,surface)
    }
    function pivot(point,axis,angle,draw,lift){
      flush(station)
      const origin=at(point),start=site.children.length
      draw();flush(station)
      for(const mesh of site.children.slice(start)){
        mesh.userData.hit=angle.hit
        const v=new T.Vector3()
        mesh.matrixAutoUpdate=false
        mesh.userData.animate=time=>{
          mesh.rotation[axis]=angle(time)
          const m=mesh.matrix.makeRotationFromQuaternion(mesh.quaternion).multiply(inverseScale).premultiply(stretch)
          v.copy(origin).applyMatrix4(m).negate().add(origin)
          if(lift)v.y+=lift(time)
          m.setPosition(v);mesh.matrixWorldNeedsUpdate=true
        }
      }
    }
    function slide(sign,draw){
      flush(station)
      const start=site.children.length
      draw();flush(station)
      for(const mesh of site.children.slice(start))mesh.userData.open=t=>{mesh.position.x=sign*1.276*scale*t}
    }
    const rig={small,narrow,beam,solid,pivot,section,slide,box:(x,y,z,w,h,d,tone,surface)=>box(x*scale,y,z0+z,w*scale,h,d,tone,surface)}
    const socket=build(rig)
    if(!interior){
      facilities(rig,station)
      pendant({pivot,beam,solid},...socket)
    }
    flush(station)
    if(profiles.length){
      const mesh=new T.InstancedMesh(mergeGeometries(profiles),material,1)
      mesh.userData.station=station
      site.add(mesh)
    }
  }
  irradiance(site,uniforms,!!interior,small)
  bake(renderer,site,uniforms,small,!!interior)
  reflections(renderer,site,uniforms,small,!!interior)
  return site
}

// Capture local architecture, without recursively sampling reflective surfaces.
function reflections(renderer,site,uniforms,small,inside){
  const pass=new T.Scene(),targets=[]
  pass.background=new T.Color(.78,.87,.91)
  pass.overrideMaterial=new T.ShaderMaterial({
    vertexShader:`attribute vec2 finish; varying vec3 value;
      void main(){
        vec3 n=normalize(transpose(inverse(mat3(instanceMatrix)))*normal);
        vec3 albedo=finish.y>7.5?vec3(.86,.57,.36):finish.y>6.5?vec3(1.,.76,.51):finish.y==2.?vec3(.57,.81,.82):vec3(.97,.95,.9);
        value=albedo*finish.x*(vec3(.29,.326,.361)+vec3(.73,.68,.59)*max(dot(n,normalize(vec3(-.94,1.,.29))),0.)+.13*n.y);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,fragmentShader:`varying vec3 value;void main(){gl_FragColor=vec4(value,1.);}`
  })
  pass.add(site)
  for(let i=0;i<(inside?1:6);i++){
    const target=new T.WebGLCubeRenderTarget(small?128:256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    targets.push(target)
    const camera=new T.CubeCamera(.16,37,target)
    camera.position.set(0,3,inside?-3:-spacing*i-7)
    for(const mesh of site.children)mesh.visible=mesh.userData.station===null||mesh.userData.station===i
    camera.update(renderer,pass)
  }
  for(const mesh of site.children)mesh.visible=true
  pass.remove(site);pass.overrideMaterial.dispose()
  uniforms.localEnv={value:targets[0].texture}
  site.userData.probes=targets.map(t=>t.texture)
  site.children[0].addEventListener('dispose',()=>targets.forEach(t=>t.dispose()))
}

// Static sun depth only needs one pass per layout, not one per frame.
function bake(renderer,site,uniforms,small,inside){
  const width=Math.min(small?768:2048,Math.floor(renderer.capabilities.maxTextureSize/(inside?1:3))),height=width*(inside?1:3)
  const target=new T.WebGLRenderTarget(width,height,{depthTexture:new T.DepthTexture(width,height)})
  const light=inside?new T.OrthographicCamera(-21,21,21,-21,1,260):new T.OrthographicCamera(-72,72,134,-134,1,260)
  light.up.set(0,0,-1)
  const focus=new T.Vector3(0,inside?3:0,inside?-9:-90)
  light.position.set(-94,100,29).add(focus)
  light.lookAt(focus)
  const depth=new T.MeshBasicMaterial()
  const pass=new T.Scene()
  pass.add(site);pass.overrideMaterial=depth
  renderer.setRenderTarget(target)
  renderer.render(pass,light)
  uniforms.shadowTex={value:target.depthTexture}
  uniforms.lightMatrix={value:new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)}
  // Four inclined depth views share one atlas. Geometry below an overhang sees less sky.
  const span=small?384:inside?768:1024,rows=inside?span:span*2
  const sky=new T.WebGLRenderTarget(span*2,rows*2,{depthTexture:new T.DepthTexture(span*2,rows*2)})
  const views=[],dirs=[]
  sky.scissorTest=true
  depth.side=T.DoubleSide
  for(let i=0;i<4;i++){
    const dx=i%2?1:-1,dz=i>1?1:-1
    const cam=inside?new T.OrthographicCamera(-21,21,21,-21,1,320):new T.OrthographicCamera(-76,76,136,-136,1,320)
    cam.up.set(0,0,-1)
    cam.position.set(dx*86,119,dz*50).add(focus)
    cam.lookAt(focus)
    sky.viewport.set((i%2)*span,Math.floor(i/2)*rows,span,rows)
    sky.scissor.copy(sky.viewport)
    renderer.setRenderTarget(sky)
    renderer.render(pass,cam)
    dirs.push(cam.position.clone().sub(focus).normalize())
    views.push(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  renderer.setRenderTarget(null)
  uniforms.skyDepth={value:sky.depthTexture}
  uniforms.skyMatrices={value:views}
  uniforms.skyDirs={value:dirs}
  pass.remove(site);depth.dispose()
  site.children[0].addEventListener('dispose',()=>{target.dispose();sky.dispose()})
}
