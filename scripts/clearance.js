import assert from 'node:assert/strict'
import * as T from 'three'
import {buildSite,spacing} from '../src/architecture.js'
import {doorX} from '../src/rooms.js'
import {chambers} from '../src/chambers.js'

export function clearance(){
  const update=T.CubeCamera.prototype.update
  T.CubeCamera.prototype.update=()=>{}
  try{
    const renderer={capabilities:{maxTextureSize:8192},render(){},setRenderTarget(){}}
    for(const scale of [.998,.34]){
      const small=scale<.5
      for(const [name,room] of Object.entries({outside:null,...chambers})){
        const model=buildSite(renderer,{},room?1:scale,small,small,room),objects=model.children
        console.log(small?'mobile':'desktop',name,objects.length,'batches',objects.reduce((v,o)=>v+o.count,0),'instances',objects.reduce((v,o)=>v+o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),'triangles')
        if(room)continue
        for(let i=1;i<6;i++)for(const open of [0,1]){
          const section=objects.filter(m=>m.userData.station===i||m.userData.station===null)
          for(const o of section){o.userData.open?.(open);o.userData.animate?.(0);o.updateMatrixWorld()}
          for(const k of [-1,0,1])for(const j of [-1,0,1]){
            const pt=new T.Vector3((doorX[i]+k*.82+.03)*scale,1.69+j*.91,-i*spacing-7.45)
            const hit=new T.Raycaster(pt,new T.Vector3(0,0,-1),0,3.59).intersectObjects(section,false)[0]
            assert(open?!hit:hit?.object.userData.open,`door ${i}, scale ${scale}, open ${open}, ${k},${j}: ${hit?.distance}`)
          }
        }
      }
    }
  }finally{T.CubeCamera.prototype.update=update}
}
