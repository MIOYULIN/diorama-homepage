import * as T from 'three'

// One static diffuse bounce. Only the compact volume crosses the API boundary.
const kernel=`
@group(0) @binding(0) var<storage,read> solids:array<u32>;
@group(0) @binding(1) var<storage,read_write> light:array<u32>;
const size=vec3u(WIDTH,HEIGHT,LENGTH);
fn idx(p:vec3u)->u32{return p.x+size.x*(p.y+size.y*p.z);}
@compute @workgroup_size(4,4,4)
fn bake(@builtin(global_invocation_id) id:vec3u){
  var irradiance=vec3f(0);
  var visibility=0.;
  for(var i=0u;i<RAYS;i++){
    let y=2.*(f32(i)+.5)/f32(RAYS)-1.;
    let xz=sqrt(1.-y*y);
    let a=f32(i)*2.399963;
    let ray=vec3f(xz*cos(a),y,xz*sin(a));
    var sky=max(y,0.);
    for(var j=1u;j<=14u;j++){
      let p=vec3i(round(vec3f(id)+ray*f32(j)));
      if(any(p<vec3i(0))||any(p>=vec3i(size))){break;}
      let value=solids[idx(vec3u(p))];
      if(value!=0u){
        let surface=unpack4x8unorm(value);
        let gain=select(.19+max(-ray.y,0.)*.42,2.4,surface.w>.9);
        irradiance+=surface.rgb*gain/(1.+.034*f32(j*j));
        sky=0.;break;
      }
    }
    visibility+=sky;
  }
  light[idx(id)]=pack4x8unorm(vec4f(irradiance*2.,visibility*4.)/f32(RAYS));
}`

let request
async function prepare(){
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
  if(!adapter)return null
  const device=await adapter.requestDevice()
  device.lost.then(()=>{request=null})
  return device
}

// Voxelise static construction, excluding moving machinery and open profiles.
function occupancy(model,origin,step,w,h,d){
  const field=new Uint32Array(w*h*d),m=new T.Matrix4(),bounds=new T.Box3(),zero=new T.Vector3()
  for(const o of model.children){
    if(o.userData.animate||o.userData.open||o.layers.mask!==1||o.count===1)continue
    const g=o.geometry,finish=g.attributes.finish
    if(!g.boundingBox)g.computeBoundingBox()
    for(let i=0;i<o.count;i++){
      const code=finish.getY(i),tone=Math.min(1,finish.getX(i))
      if(code===2)continue
      o.getMatrixAt(i,m);bounds.copy(g.boundingBox).applyMatrix4(m)
      const {min,max}=bounds
      min.sub(origin).divideScalar(step).floor().max(zero)
      max.sub(origin).divideScalar(step).floor()
      const [r,gc,b]=code===4?[255,213,149]:code===7||code===8?[238,156,94]:code===9?[125,181,174]:[201,191,177]
      const color=(tone*r|0)|(tone*gc<<8)|(tone*b<<16)|((code===4?255:128)<<24)
      for(let z=min.z;z<=max.z&&z<d;z++)for(let y=min.y;y<=max.y&&y<h;y++){
        const row=w*(y+h*z)
        if(max.x>=0&&min.x<w)field.fill(color,row+min.x,row+Math.min(w,max.x+1))
      }
    }
  }
  return field
}
async function trace(device,data,w,h,d,rays){
  const size=data.byteLength,U=GPUBufferUsage
  const input=device.createBuffer({size,usage:U.STORAGE|U.COPY_DST})
  const output=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC})
  const staging=device.createBuffer({size,usage:U.COPY_DST|U.MAP_READ})
  try{
    const code=kernel.replace('WIDTH',w+'u').replace('HEIGHT',h+'u').replace('LENGTH',d+'u').replaceAll('RAYS',rays+'u')
    const module=device.createShaderModule({code})
    const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'bake'}})
    device.queue.writeBuffer(input,0,data)
    const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[input,output].map((buffer,binding)=>({binding,resource:{buffer}}))}))
    pass.dispatchWorkgroups(w/4,h/4,d/4);pass.end()
    encoder.copyBufferToBuffer(output,0,staging,0,size);device.queue.submit([encoder.finish()])
    await staging.mapAsync(GPUMapMode.READ)
    return new Uint8Array(staging.getMappedRange().slice(0))
  }finally{for(const buffer of [input,output,staging])buffer.destroy()}
}

export function irradiance(model,uniforms,inside,small){
  const step=small?1:.5,w=32/step,h=16/step,d=(inside?32:192)/step
  const origin=new T.Vector3(-16,-1,4-d*step)
  let tex=new T.Data3DTexture(new Uint8Array(4),1,1,1)
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  uniforms.indirect={value:tex};uniforms.gridOrigin={value:origin}
  uniforms.gridSize={value:new T.Vector3(w,h,d).multiplyScalar(step)}
  let disposed=false
  model.children[0].addEventListener('dispose',()=>{disposed=true;tex.dispose()})
  if(!uniforms.invalidate)return
  document.documentElement.dataset.lighting='probes'
  request??=prepare().catch(()=>null)
  request.then(async device=>{
    if(!device||disposed)return
    const bytes=await trace(device,occupancy(model,origin,step,w,h,d),w,h,d,small?12:32)
    if(disposed||!bytes.some(v=>v))return
    tex.dispose();tex=new T.Data3DTexture(bytes,w,h,d)
    tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
    uniforms.indirect.value=tex
    document.documentElement.dataset.lighting='webgpu'
    uniforms.invalidate.value()
  }).catch(e=>console.warn('Irradiance unavailable',e))
}
