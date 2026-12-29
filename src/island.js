import * as T from 'three'

export const center=-92, length=224
export const bankScale=scale=>Math.max(.71,scale)

// Two continuous streets bridge the inlet cuts. All heights refer to the walk at y=0.
export function island({box,place,flush},scale,spacing){
  const unit=bankScale(scale),sides=[-1,1]
  const slab=(x,y,z,w,h,d,tone,finish)=>box(x*unit,y,z,w*unit,h,d,tone,finish)
  function solid(shape,x,y,z,w,h,d,tone,finish=0,angle=0){
    const matrix=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w*unit,h,d*unit))
    place(shape,matrix.setPosition(x*unit,y,z),tone,finish)
  }
  slab(0,-3.6,center,98,6.5,length,.46,5)
  slab(0,-7.03,center,97.5,.36,length-.5,.12,1)
  slab(0,-7.64,center,96,1,length-2,.76)
  flush(null,true)
  for(const s of sides){
    slab(s*48.86,-.31,center,.28,.24,length,.8,1)
    slab(0,-.31,center+s*(length/2-.14),98,.24,.28,.8,1)
  }
  flush(null)

  function rail(x,z,span,y,across=false){
    for(const h of [.44,.96])slab(x,y+h,z,across?span:.08,.08,across?.08:span,.18,1)
    const n=Math.ceil(span/2.6)
    for(let i=0;i<=n;i++){
      const p=span*(i/n-.5)
      slab(x+(across?p:0),y+.47,z+(across?0:p),.084,.96,.084,.26,1)
    }
  }
  function crossing(s,z){
    const start=1.72*Math.sqrt(scale)/unit-.04,end=17
    slab(s*(start+end)/2,-.19,z,end-start,.37,2.72,1.06)
    for(const dz of sides){
      slab(s*(start+end)/2,-.28,z+dz*1.36,end-start,.36,.1,.18,1)
      rail(s*11,z+dz*1.32,11.96,0,true)
      slab(s*11,.04,z+dz*1.24,11.96,.05,.06,1,4)
    }
    for(let j=0;j<6;j++)slab(s*(17.1+j*.2),j*.12-.03,z,.21,.29,2.76,.85)
    for(const x of [6,14])slab(s*x,-.62,z,.45,.84,2.41,.37)
  }
  function block(s,x,z,w,d,floors,tone,kind){
    const h=2.85*floors,roof=h+.72
    slab(x,.7+h*.5,z,w-1.58,h,d-1.63,tone)
    for(let j=0;j<floors;j++){
      const y=.72+2.85*j
      slab(x,y+.17,z,w,.34,d,tone)
      slab(x,y+1.48,z,w-.78,1.83,d-.78,.36,2)
      for(const a of sides){
        slab(x+a*(w/2-.2),y+2.25,z,.95,.14,d-.04,.51,1)
        for(let t=0;t<4;t++)slab(x+(t-1.5)*(w-.46)/4,y+.46,z+a*(d/2-.19),(w-.58)/4,.28,.52,tone,6)
      }
      slab(x,y+2.49,z,w-.12,.23,d-.12,.21,1)
    }
    for(const a of sides){
      const edge=x+a*(w/2-.08)
      for(let j=0;j<=6;j++)slab(edge,.72+h/2,z+(d-.28)*(j/6-.5),.74,h,j%3?.14:.41,tone,j%3?1:9)
      for(let j=-2;j<=2;j++)slab(x+j*w*.19,.72+h/2,z+a*(d/2-.06),.15,h,.16,.26,1)
      slab(x,roof+.49,z+a*(d/2-.06),w,.47,.12,tone)
    }
    const door=x-s*w/2
    slab(door-s*.76,3.18,z,1.9,.19,3.88,1.1)
    slab(door-s*.09,1.89,z,.19,2.34,2.42,.12,1)
    slab(door-s*.2,1.89,z,.05,2.33,.06,1,4)
    slab(x,roof+.14,z,w+.26,.34,d+.26,1.06)
    slab(x,roof+.33,z,w-.51,.09,d-.52,.45,1)
    if(kind===0){
      for(let j=-2;j<=2;j++)slab(x,roof+.56,z+j*(d-2)/5,w*.82,.38,.88,.27,2)
    }else if(kind===1){
      slab(x,roof+1.03,z,w*.68,1.48,d*.65,.25)
      slab(x,roof+1.85,z,w*.76,.2,d*.74,1.1)
      solid('rod',x,roof+3.32,z,.13,3.8,.13,.2,1)
      for(let j=0;j<3;j++)slab(x,roof+3.6+j*.59,z,1.9-j*.4,.11,.11,.36,1)
    }else for(const dz of sides){
      solid('drum',x,roof+.78,z+dz*d*.21,2.8,.86,2.8,.76,1)
      solid('drum',x,roof+1.22,z+dz*d*.21,2.38,.08,2.38,.21,1)
      solid('drum',x,roof+1.32,z+dz*d*.21,.62,.18,.62,.92,1)
    }
  }
  for(let i=0;i<6;i++){
    const z=-i*spacing
    for(const s of sides){
      const east=s>0,k=i+(east?6:0),inlet=[14,12,16,14,13,16,12,15,14,13,16,15][k]
      const outer=35+Math.sin(k*3.56)*2
      slab(s*(outer+inlet)/2,-.14,z-11,outer-inlet,1.68,24,.66)
      slab(s*(inlet+18)/2,.69,z-11,18-inlet,.06,24,.99)
      slab(s*21,.33,z-10,5.8,.78,32,.34,1)
      for(const edge of [18.2,23.8])slab(s*edge,.75,z-10,.17,.11,32,1.15)
      for(let j=0;j<8;j++)slab(s*21,.729,z+4-j*4,.09,.012,1.66,1,4)
      for(let j=0;j<3;j++){
        const p=z+1-j*10
        slab(s*23.61,2.21,p,.1,3.02,.1,.19,1)
        slab(s*23.1,3.74,p,1.16,.12,.23,.21,1)
        slab(s*23.11,3.66,p,.97,.04,.16,2,1)
      }
      for(let j=0;j<4;j++)slab(s*21,.735,z+1.6+j*.43,4.75,.01,.23,1.13)
      rail(s*inlet,z-12,19,.72)
      crossing(s,z+2.52)
      const levels=[4,2,1,5,2,1,1,3,2,1,4,2][k]
      block(s,s*29,z-5,8.1,10.8,levels,east?.86:.49,k%3)
      if([1,6,9].includes(k)){
        for(const dx of [26.5,31.6]){
          solid('drum',s*dx,2.82,z-16,4.29,4.21,4.29,1.06,1)
          for(const y of [1.1,4.63,4.97])solid('drum',s*dx,y,z-16,4.44,.13,4.44,.25,1)
          solid('drum',s*dx,5.11,z-16,1.29,.28,1.29,.43,1)
          place('rod',new T.Matrix4().makeRotationX(Math.PI/2).scale(new T.Vector3(.32,4.4,.32)).setPosition(s*dx*unit,1.35,z-19.82),.65,1)
        }
        place('rod',new T.Matrix4().makeRotationZ(Math.PI/2).scale(new T.Vector3(.32,5.1*unit,.32)).setPosition(s*29.05*unit,1.35,z-22),.65,1)
      }else if([2,4,8,11].includes(k)){
        for(let j=0;j<4;j++)slab(s*(29+j*.49),.79+j*.28,z-17,10-j,.32,10-j*.54,.79-j*.12)
        for(let j=-2;j<=2;j++){
          slab(s*29,2.38,z-17+j*1.29,5.8,1.22,1.12,.43,1)
          for(let k=0;k<6;k++)slab(s*29,3,z-17+j*1.29+k*.17-.42,5.96,.13,.086,.84,1)
        }
      }else block(s,s*28.6,z-17,7.9,9.46,1+k%3,.99,(k+1)%3)
      slab(s*(inlet-.8),.52,z-11,2.86,.38,6.2,.98)
      for(let j=0;j<10;j++){
        const p=z-.3-2.34*j
        slab(s*(outer+.1),.1,p,1.37,1.9,2.27,.71+.11*Math.sin(p),6)
        slab(s*(outer+.55),.59,p,.74,1.36,.49,.31,1)
        slab(s*(outer+.66),1.32,p,.59,.16,.64,.79,8)
      }
      for(let j=0;j<3;j++)slab(s*(inlet+.61+j*.19),1.16,z-6,.16,.11,3,.24,1)
      for(const dz of sides)slab(s*(inlet+.78),.93,z-6+dz,.5,.44,.19,.5)
      for(let j=0;j<9;j++){
        const p=z+3-j*3.6,b=2.7+2.1*Math.cos(p*.083+s*2.4)+1.46*Math.sin(p*.47)
        solid('rock',s*(outer+1.48),-.42,p,6.9,Math.max(2,b*1.83),6.72,.64+.18*Math.sin(p),0,j)
        solid('rock',s*(outer+5.8),-.55,p,4.7,Math.max(1,b*1.23),4.76,.38+.21*Math.cos(p),0,p)
      }
      for(const h of [1.28,1.83]){
        place('rod',new T.Matrix4().makeRotationX(Math.PI/2).scale(new T.Vector3(.37,32,.37)).setPosition(s*34*unit,h,z-10),.67,h>1.5?8:1)
        for(let j=0;j<8;j++)slab(s*34,h,z+4-j*4,.54,.5,.11,.24,1)
      }
    }
    flush(i)
  }
  for(const s of sides){
    const z=s>0?8:-186
    slab(0,.24,z,47.8,.94,4,.53)
    for(const offset of sides)rail(offset*12.4,z+s*1.97,19,.71,true)
    for(let j=0;j<6;j++)slab(0,.62-.122*j,z-s*(2.18+j*.36),4,.22,.38,1.12)
    for(let j=0;j<12;j++)slab(j*3.6-20,.72,z,1.74,.023,.1,1.19)
    slab(s*21,.34,-184,5.8,.72,3.98,.34)
    for(let j=0;j<17;j++)solid('rock',s*(j+1)*2.36,-.78,-197+Math.sin(j*.28)*3,4.8,3.1+j%5,4.47,.52+.07*(j%4),0,j)
  }
  slab(0,-.24,-176.4,3.45,.48,12.8,.94)
  for(let j=0;j<5;j++){
    slab(-30+j*4,-.12,8,1.36,.49,8.4,.84)
    solid('rod',-30+j*4,.26,12,.23,1.56,.23,.25,1)
  }
  slab(-25,-.1,4,13,.49,1.28,.89)
  flush(null)
}
