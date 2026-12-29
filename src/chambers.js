import {bay,skin,truss,pipes} from './rooms.js'
const tau=Math.PI*2,signs=[-1,1],steel=1,glass=2,light=4,stone=6,wood=7,oxide=8,enamel=9
const around=(n,fn)=>{for(let i=0;i<n;i++){const a=i*tau/n;fn(Math.sin(a),Math.cos(a),a,i)}}

function floor({box},finish=stone){
  box(0,-.36,-10,32,.55,36,.36,steel)
  for(let i=-7;i<=7;i++)for(let j=0;j<17;j++){
    box(i*2,-.064,4-j*1.76,1.984,.128,1.742,.78+.091*Math.sin(13*i+j*7),finish)
    if(Math.abs(i)===1)box(i*1.29,.002,4-j*1.76,.049,.012,1.7,.74,steel)
  }
}

function gantry(r){
  const {box,solid,beam,pivot}=r
  floor(r)
  for(let i=0;i<6;i++){
    const z=-2-4*i
    truss(r,-9,9,8.37,z,1.08,12,oxide)
    for(const s of signs){
      box(s*8.48,4,z,.35,8,.38,.52,steel)
      for(const a of signs)box(s*8.48,4,z+a*.23,.59,8,.09,.71,steel)
      beam([s*8.49,5.22,z],[s*5.48,7.79,z],.27,.53,steel,.39)
      box(s*4.33,7.73,z,4.49,.074,.22,1,light)
      box(s*5.1,9.14,z,6.27,.24,3.43,.77,enamel)
    }
  }
  for(const s of signs){
    skin(r,s*8.93,3.71,-12,23.7,7.42,11,6,.8,enamel,-s*Math.PI/2)
    for(let i=0;i<5;i++){
      const z=-4.6-i*3.74
      box(s*6.71,.77,z,2.51,1.54,2.25,.54,steel)
      for(let k=0;k<7;k++)box(s*6.7,.2+k*.18,z+1.13,2.14,.088,.094,.76,k===5?oxide:steel)
      pipes(r,s*6.87,z,5+i%2,3)
    }
    box(s*3.11,7.31,-12,.27,.38,22,.36,steel)
  }
  for(let i=0;i<3;i++)bay(r,0,1.6+3.18*i,-23,18,3.15,12,.81)
  const z=-9
  for(const [y,d,f] of [[.16,5.7,steel],[.46,5.16,oxide],[.77,4.84,steel]])solid('drum',0,y,z,d,.32,d,.66,f)
  pivot([0,1,z],'y',t=>t*.18,()=>{
    for(let i=0;i<6;i++){
      const y=1.22+i*.66,d=2.51+.53*Math.cos(i*1.25)
      solid('drum',0,y,z,d,.68,d,.53,steel)
      solid('drum',0,y+.26,z,d+.31,.11,d+.31,.94,i%2?oxide:steel)
      around(32,(s,c,a,j)=>solid('box',s*d*.51,y-.05,z+c*d*.51,.086,.45,.22,.78,j%4?enamel:steel,0,a))
    }
  })
  pivot([0,6,z],'y',()=>0,()=>{
    box(0,6.98,z,6.94,.39,1.42,.71,oxide)
    for(const s of signs){
      box(s*1.88,5.73,z,.53,2.4,.73,.83,enamel)
      beam([s*1.88,4.57,z],[s*1.25,4.14,z],.32,.42,steel,.53)
    }
  },t=>.18*Math.sin(t))
}

function rotunda(r){
  const {solid,box,beam}=r,z=-9
  floor(r)
  around(60,(s,c,a,i)=>{
    const x=s*9.18,k=z+c*9.18
    solid('box',x,4.67,k,.918,9.34,.31,.69,i%4?wood:stone,0,a+.36)
    if(i%3===0)solid('drum',s*8.59,4.56,z+c*8.59,.28,9.21,.28,.86,stone)
    for(const [h,d,w,f] of [[.28,7.7,.57,stone],[.68,7.98,.41,wood],[6.94,8.4,.49,steel],[9.09,7.8,3.1,stone],[9.42,5.91,.56,oxide]])
      solid('box',s*d,h,z+c*d,d*.106,.33,w,.91,f,0,a)
    beam([x,8.5,k],[s*5.9,9.32,z+c*5.9],.085,.41)
    if(i%5===0&&c<.8){
      const h=4.3+.74*Math.sin(4*a)
      beam([s*6.55,9.12,z+c*6.55],[s*6.55,h,z+c*6.55],.023)
      solid('drum',s*6.55,h,z+c*6.55,.18,1.47,.18,1,light)
    }
  })
  for(let j=0;j<4;j++)solid('drum',0,.12+j*.248,z,6-j*.82,.245,6-j*.82,.93-j*.08,stone)
  for(let j=0;j<68;j++){
    const a=tau*j/68,h=2.48+1.55*Math.sin(2*a)+.45*Math.sin(3*a)
    solid('box',1.48*Math.sin(a),1+h/2,z+1.48*Math.cos(a),.11,h,.41,.68+.18*Math.cos(a),j%8?wood:oxide,0,a+.36)
  }
}

function clockworks(r){
  const {box,solid,pivot,beam}=r
  floor(r,0)
  for(let i=0;i<5;i++){
    const z=-5-i*4
    for(const s of signs){
      skin(r,s*7.1,4.2,z,3.91,8.4,3,6,.78,stone,-s*Math.PI/2)
      box(s*6.66,3.71,z,.77,7.42,.73,.79,stone)
      box(s*6.61,7.49,z,1.2,.34,1.11,.98)
    }
    for(let j=0;j<29;j++){
      const a=Math.PI*(j+.5)/29
      solid('box',6.65*Math.cos(a),7.72+5.47*Math.sin(a),z,.72,.687,.86,.75+.11*Math.sin(j),stone,0,0,a)
    }
  }
  for(let j=0;j<4;j++)bay(r,0,1.69+3.39*j,-22,14,3.36,7,.71,oxide)
  for(const [x,y,z,d,count,dir] of [[-.93,3.11,-9.9,2.67,48,1],[3.34,3.11,-9.9,1.55,28,-1],[-4.64,3.11,-9.9,1,18,-1],[2.06,7.61,-13,3.54,64,-1]]){
    box(x,y*.5,z-.84,.45,y,1,.48,steel)
    solid('drum',x,y,z,.55,2.33,.55,.87,steel,Math.PI/2)
    pivot([x,y,z],'z',t=>dir*t*3/count+(dir<0?Math.PI/count:0),()=>{
      around(count,(s,c,a,i)=>{
        solid('box',s*d+x,y+c*d,z,.148,.32,.37,.79,oxide,0,0,-a)
        solid('box',s*(d-.22)+x,y+c*(d-.22),z,.36,.29,.27,.68,steel,0,0,-a)
        if(i%2===0)solid('rod',s*(d-.23)+x,y+c*(d-.23),z+.16,.081,.069,.081,.95,steel,Math.PI/2)
      })
      around(8,(s,c)=>beam([x,y,z],[x+s*(d-.24),y+c*(d-.24),z],.157,.78,oxide,.21))
      solid('drum',x,y,z,.82,.62,.82,.62,oxide,Math.PI/2)
    })
  }
  for(const s of signs)for(let i=0;i<5;i++){
    const x=s*(5.22+.19*i)
    beam([x,10,-7],[x,2+i*.49,-7],.038,.43)
    solid('drum',x,2+i*.49,-7,.17,1.28,.17,.93,i%2?steel:oxide)
  }
}

function stacks(r){
  const {box,beam,solid}=r
  floor(r,wood)
  for(let i=0;i<7;i++){
    const z=-4-i*3
    for(const s of signs){
      const x=s*5
      box(x,4.75,z,4.31,9.5,.24,.29,wood)
      for(let k=0;k<=3;k++)box(x-2.13+1.42*k,4.75,z+.32,.105,9.5,.68,.63,wood)
      for(let j=0;j<15;j++){
        const y=.13+j*.62
        box(x,y,z+.36,4.36,.096,.76,.78,wood)
        if(i>2&&j%2)continue
        for(let k=0;k<24;k++){
          const u=x-1.94+k*.176,v=Math.sin(k*31+12*j+7*i),h=.432+.085*v
          if(k%8===7)continue
          box(u,y+h/2+.048,z+.366+v*.04,.155,h,.44,.63+.25*v,[wood,oxide,0,enamel][(j+k+i)%4])
          if(i<2)box(u,y+.159,z+.596+v*.04,.111,.027,.023,1.04)
        }
      }
      box(s*3.51,4.49,z,2.34,.19,3,.49,steel)
      beam([x,8.84,z],[0,11,z],.26,.63,wood,.33)
    }
    if(i%2===0){
      beam([0,10.64,z],[0,5.53,z],.026)
      solid('drum',0,5.54,z,1.5,.13,1.5,.39,steel)
      solid('drum',0,5.41,z,1.29,.13,1.29,1,light)
    }
  }
  for(let j=0;j<3;j++)bay(r,0,1.8+3.6*j,-24,12,3.6,7,.88,wood)
  for(let i=0;i<5;i++){
    const z=-6-i*3.6
    box(0,1.01,z,2.91,.13,1.36,.87,wood)
    for(const s of signs){
      box(s*1.26,.48,z,.123,.96,1,.36,steel)
      for(let k=0;k<4;k++)solid('box',s*.93,1.12+k*.079,z,.58,.071,.73,.79,[wood,oxide,0,enamel][k],0,.11*k)
    }
  }
}

function receiver(r){
  const {box,solid,pivot,beam}=r
  floor(r,steel)
  for(const s of signs){
    for(let j=0;j<19;j++){
      const z=-2.26-j*1.12
      box(s*2.34,.028,z,.073,.042,.98,.92,light)
      for(let k=0;k<6;k++)box(s*2.08,.018,z-.44+k*.172,.31,.037,.085,.33,steel)
    }
    for(let j=0;j<6;j++){
      const z=-4-j*3.57
      beam([s*2.66,1.94,z],[s*5.46,5.93,z],.125,.76,steel,.19)
      box(s*4.94,4.71,z,.14,2.82,.24,.92,light)
    }
  }
  for(let i=0;i<6;i++){
    const z=-4-i*3.57
    around(12,(s,c,a)=>{
      if(c<-.54)return
      solid('box',s*6.5,3.63+c*6.5,z,3.52,.43,.41,.66,steel,0,0,-a)
      solid('box',s*6.24,3.63+c*6.24,z,2.75,.056,.14,1,light,0,0,-a)
      solid('box',s*6.87,3.63+c*6.87,z-1.72,3.69,.14,3.56,.46,c>.5?glass:enamel,0,0,-a)
    })
    for(const s of signs){
      box(s*4,1,z,2.86,2,3.5,.42,steel)
      for(let j=0;j<7;j++){
        const k=z+1.46-j*.48
        solid('box',s*3.16,2.32,k,1.45,.16,.454,.52,glass,0,0,s*.47)
        for(let a=0;a<4;a++)box(s*2.528,1.22+a*.12,k,.11,.052,.23,.86,a===1?light:steel)
      }
    }
  }
  for(let i=0;i<3;i++)bay(r,0,1.86+3.71*i,-24,14,3.71,9,.64,steel)
  const z=-10.48,y=3.81
  for(let j=0;j<5;j++)solid('drum',0,.15+.31*j,z,4-.54*j,.31,4-.54*j,.51,j%2?oxide:steel)
  beam([0,1,z],[0,y,z],.32,.52)
  for(let k=0;k<3;k++)pivot([0,y,z],k===2?'x':'y',t=>k*.9+t*(k%2?.31:-.16),()=>{
    const d=1.52+.41*k
    around(72,(s,c,a,i)=>{
      solid('box',s*d,y+c*d,z,d*.09,.112,.145,.82,k===1?oxide:enamel,0,0,-a)
      if(i%3===0)solid('box',s*d,y+c*d,z+.097,.053,.27,.064,.88,i%9?steel:light,0,0,-a)
    })
  })
  solid('drum',0,y,z,.89,1.29,.89,.87,oxide)
  around(18,(s,c)=>beam([0,y,z],[s*1.1,y+c*1.1,z],.043,.81))
}

export const chambers={work:gantry,about:rotunda,journey:clockworks,notes:stacks,contact:receiver}
