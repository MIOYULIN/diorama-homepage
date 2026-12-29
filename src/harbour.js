const steel=1,glass=2,lamp=4,stone=6,wood=7,oxide=8,enamel=9
const tau=Math.PI*2

// Each loading apron is assembled around a low quay, clear of the entrance sightline.
function quay({box,solid,beam},s,z,n){
  const x=s*(n===3?9.67:n===5?9.22:6.37)
  box(x,-.24,z,4.94,.6,2.29,.51,stone)
  for(let j=0;j<7;j++){
    const u=x+(j-3)*.7
    box(u,.094,z,.681,.098,2.31,.83+.06*Math.sin(j),stone)
    box(u,-.118,z+1.21,.627,.44,.17,.33,steel)
    box(u,.04,z+1.32,.591,.08,.072,j%2?.65:.97,j%2?oxide:0)
  }
  for(const k of [-1,1]){
    const u=x+k*1.94
    box(u,.188,z+.72,.5,.09,.45,.24,steel)
    for(const q of [-1,1]){
      solid('rod',u+q*.137,.364,z+.72,.147,.39,.147,.32,steel)
      solid('drum',u+q*.137,.561,z+.72,.213,.073,.213,.84,steel)
    }
    for(let j=0;j<3;j++)solid('rod',u,.247+j*.049,z+.72,.125,.46,.125,.63,wood,0,0,Math.PI/2)
  }
  const a=x-1.84*s
  for(let j=0;j<2;j++){
    const x0=a+s*(.89+1.22*j),h=j?.74:1.07
    box(x0,.143+h/2,z-.11,1.15,h,1.03,j?1.01:.61,j?0:enamel)
    for(const k of [-1,1]){
      box(x0+k*.41,.174+h/2,z-.11,.069,h+.054,1.082,.24,steel)
      box(x0,.158+h/2+k*(h/2-.095),z+.41,1.2,.068,.07,.42,steel)
    }
    for(let k=0;k<5;k++)box(x0,.36+k*.073,z+.409,.44,.026,.023,.32,steel)
    box(x0,.138+h,z-.11,1.21,.066,1.09,.8,steel)
    box(x0,.175+h,z-.11,.36,.1,.09,.28,steel)
  }
  for(const dx of [-.16,.16])beam([a+dx,.14,z-.32],[a+dx,2.43,z-.32],.068,.4)
  for(let j=0;j<4;j++)box(a,.68+j*.31,z-.32,.39,.095,.092,.61,j%2?steel:oxide)
  solid('drum',a,2.52,z-.32,.36,.32,.36,1,lamp)
  for(const y of [2.33,2.71])solid('drum',a,y,z-.32,.46,.064,.46,.43,steel)
  const start=[a,2.37,z-.32],end=[x-s*.89,3.36,z-3.92]
  box(end[0],1.75,end[2],.11,3.59,.11,.31,steel)
  let prev=start
  for(let i=1;i<=14;i++){
    const t=i/14,p=start.map((v,k)=>v+(end[k]-v)*t-(k===1?2.4*t*(1-t):0))
    beam(prev,p,.026,.13);prev=p
    if(i%3===0&&n%2===0)solid('rod',p[0],p[1]-.071,p[2],.087,.122,.087,1,lamp)
  }
}

function ventilator({box,solid,pivot},x,y,z,d){
  box(x,y,z-.37,d*1.15,d*1.15,.62,.42,enamel)
  for(const [k,size,g] of [[-.08,1.08,.29],[.035,1,.73],[.089,.94,.15]])solid('drum',x,y,z+k,d*size,.11,d*size,g,steel,Math.PI/2)
  pivot([x,y,z],'z',t=>t*1.28,()=>{
    for(let j=0;j<9;j++){
      const a=tau*j/9
      solid('box',x+.244*d*Math.cos(a),y+.244*d*Math.sin(a),z+.19,d*.39,d*.113,.044,.61,steel,.27,0,a+.22)
    }
  })
  solid('drum',x,y,z+.25,d*.24,.28,d*.24,.8,oxide,Math.PI/2)
  for(let j=-3;j<=3;j++)box(x+j*.127*d,y,z+.43,.024,d*Math.sqrt(.9-(j*.254)**2),.045,.27,steel)
}

function derrick({box,beam,solid},s,z,top){
  const x=s*11.22
  for(const dx of [-1,1]){
    beam([x+dx*1.61,-.35,z],[x+dx*.54,top,z],.39,.45,steel,.42)
    for(let j=0;j<6;j++){
      const ax=1.61-j*.178
      beam([x+dx*ax,j*top/6,z],[x-dx*(ax-.178),(j+1)*top/6,z],.111,.69,oxide)
    }
    box(x+dx*1.61,.4,z,1.61,1.8,2,.74,stone)
  }
  box(x,top,z,4.8,.45,2.68,.51,steel)
  box(x+s,top+1.09,z,2.08,1.7,1.96,.72,enamel)
  box(x+s,top+1.31,z+1,1.84,.93,.084,.36,glass)
  box(x+s,top+1.98,z,2.35,.148,2.38,1.06)
  const tip=x-s*7.32
  for(const a of [-1,1]){
    for(const h of [.34,1.26])beam([x,top+h,z+a*.46],[tip,top+h+2.1,z+a*.46],.184,.78,oxide)
    for(let k=0;k<12;k++){
      const p=j=>[x-s*.61*j,top+.34+.175*j+.92*(j%2),z+a*.46]
      beam(p(k),p(k+1),.083,.44)
    }
    beam([tip,top+2.6,z+a*.27],[tip,top-.22,z+a*.27],.033,.17)
  }
  solid('drum',tip,top-.26,z,.61,.67,.61,.64,oxide,Math.PI/2)
  box(tip,top-.77,z,.14,.63,.2,.21,steel)
}

export function facilities(r,i){
  const {box,solid,beam,pivot}=r,s=[1,-1,1,1,-1,-1][i]
  quay(r,s,-6.86-(i%3)*.54,i)
  if(i===0||i===3||i===5)derrick(r,s,i===3?-15.19:-23.82,[12,0,0,12.48,0,14][i])
  if(i===1||i===4)ventilator(r,i===1?7.77:8.51,2.04,-10.12,2.25)
  if(i===2)ventilator(r,-9.55,1.85,-10.35,1.83)
  // Screened service tower behind the public volume, including an external service lift.
  const cx=-s*(8.7+i%3),z=-26.6,h=[9.5,13.1,12.6,10.7,12,10.1][i]
  box(cx,h*.5,z,4.35,h,3.92,.52,0)
  for(let j=0;j<h-1;j+=2.44){
    box(cx,j+.84,z+2,4.2,1.08,.16,.36,glass)
    box(cx,j+1.48,z+2,.98*4.62,.14,.78,.79,steel)
    for(let k=0;k<7;k++)box(cx-2+k*.67,j+.87,z+2.14,.052,1.11,.28,.32,steel)
  }
  box(cx,h+.16,z,4.87,.32,4.39,.97)
  for(const dx of [-1,1]){
    const u=cx+dx
    solid('drum',u,h+1,z,1.43,1.66,1.43,.65,steel)
    solid('drum',u,h+1.87,z,1.49,.16,1.49,.28,steel)
    box(cx+s*2.72,h/2,z+dx*.94,.14,h+1.48,.17,.58,steel)
    for(let k=1;k<h;k+=2)beam([cx+s*2.72,k,z+dx*.94],[cx+s*2,k+.43,z+dx*.94],.13,.34)
  }
  pivot([cx,h/2,z],'y',()=>0,()=>{
    box(cx+s*2.72,2,z,1.47,2.22,1.79,.48,oxide)
    box(cx+s*2.72,2.21,z+1,1.28,1.19,.23,.33,glass)
    for(const y of [.82,3.18])box(cx+s*2.72,y,z,1.84,.17,2.23,.24,steel)
  },t=>(h-4)*(.5-.5*Math.cos(t*.37+i)))
}
