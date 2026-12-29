
// Integrate at bounded substeps; identical time samples for the pieces of a single rig.
export function pendant({pivot,solid,beam},x,y,z,length){
  let theta=.07,speed=0,last=0
  function swing(time){
    let dt=Math.min(time-last,.1)
    last=time
    while(dt>0){
      const step=Math.min(dt,1/120)
      const wind=.33*Math.sin(time*1.63+z)+.19*Math.sin(time*3.1+x)
      speed+=step*(wind-9.81/length*Math.sin(theta)-.81*speed)
      theta+=speed*step
      if(Math.abs(theta)>.44){theta=Math.sign(theta)*.44;speed*=-.41}
      dt-=step
    }
    return theta
  }
  swing.hit=()=>{speed=theta>0?-2.4:2.4}
  solid('drum',x,y,z,.33,.17,.33,.33,1)
  pivot([x,y,z],'z',swing,()=>{
    beam([x,y,z],[x,y-length,z],.037,.26)
    const base=y-length
    solid('drum',x,base,z,.55,.65,.55,1,4)
    for(const s of [-1,1])solid('drum',x,base+s*.34,z,.71,.117,.71,.39,1)
    for(let j=0;j<6;j++)solid('rod',x+.302*Math.cos(j*1.047),base,z+.302*Math.sin(j*1.047),.04,.72,.04,.42,1)
  })
}
