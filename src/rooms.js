import * as T from 'three'

const steel=1,glass=2,light=4,stone=6,wood=7,oxide=8,enamel=9
const sides=[-1,1],tau=Math.PI*2
const arc=(x,y,r,a=0,b=tau,n=64)=>Array.from({length:n+1},(_,i)=>[x+r*Math.cos(a+(b-a)*i/n),y+r*Math.sin(a+(b-a)*i/n)])

// A recessed edge, a chamfer and a displaced front grid share one closed profile.
export function relief(shape,small){
  const rough=shape==='ashlar',n=small?6:12,m=n/2,vertices=[]
  const quad=(a,b,c,d)=>vertices.push(...a,...b,...c,...a,...c,...d)
  const grid=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>{
    const k=i+17*j,edge=i===0||j===0||i===n||j===m
    const depth=rough?.053*Math.sin(k*41.7)+.035*Math.cos(k*2.3):.006*Math.sin(k*43)
    return [(i/n-.5)*.975,(j/m-.5)*.946,.5+depth*(edge?.42:1)]
  }))
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i])
  const rim=[...grid[0].slice(0,n),...grid.slice(0,m).map(row=>row[n]),...grid[m].slice(1).reverse(),...grid.slice(1).reverse().map(row=>row[0])]
  const outer=([x,y],z)=>[x/.975,y/.946,z]
  rim.forEach((a,i)=>{
    const b=rim[(i+1)%rim.length],u=outer(a,.36),v=outer(b,.36)
    quad(a,u,v,b);quad(u,outer(a,-.5),outer(b,-.5),v)
  })
  quad([-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals()
  return g
}

// Horizontal bays are assembled around empty apertures. Sills project beyond both jambs.
function bay({box},x,y,z,w,h,count,tone=.9,finish=0){
  const pitch=w/count
  for(const s of sides){
    box(x,y+s*(h/2-.14),z,w,.28,.65,tone,finish)
    box(x,y+s*(h/2-.305),z+.05,w,.054,.72,.28,steel)
  }
  for(let i=0;i<count;i++){
    const cx=x-w/2+pitch*(i+.5)
    box(cx,y,z-.28,pitch-.17,h-.57,.07,.41+.08*Math.sin(i+x),glass)
    for(const s of sides)box(cx+s*(pitch/2-.105),y,z-.14,.06,h-.55,.22,.22,steel)
    box(cx,y+.19*h,z-.14,pitch-.19,.055,.13,.32,steel)
    box(cx,y,z-.17,.044,h-.59,.105,.18,steel)
    box(cx,y-h/2+.34,z+.12,pitch-.09,.068,.84,.72,steel)
  }
  for(let i=0;i<=count;i++)box(x-w/2+i*pitch,y,z,.158,h-.56,.62,tone,finish)
}

function skin({solid},x,y,z,w,h,cols,rows,tone,finish=0,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle),width=w/cols,height=h/rows
  const part=(shape,u,v,d,a,b,t,g,f)=>solid(shape,x+u*c+d*s,y+v,z-u*s+d*c,a,b,t,g,f,0,angle)
  part('box',0,0,-.16,w,h,.22,.18,steel)
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const u=(i+.5)*width-w/2,v=(j+.5)*height-h/2,r=Math.sin(31*i+4.7*j+x)
    part(finish===stone?'ashlar':'panel',u,v,.009*r,width-.025,height-.022,.164,tone+.044*r,finish)
    if(finish===steel||finish>=oxide){
      part('box',u-width/2+.026,v,.105,.048,height-.024,.085,.55,finish)
      part('box',u,v+height/2-.04,.102,width-.03,.037,.064,.74,steel)
    }
    if(!angle&&finish!==stone)for(const k of sides){
      solid('rod',x+u+k*(width/2-.13),y+v-.31*height,z+.087+.009*r,.082,.025,.082,.22,steel,Math.PI/2)
      solid('rod',x+u+k*(width/2-.13),y+v-.31*height,z+.106+.009*r,.045,.022,.045,.81,steel,Math.PI/2)
    }
  }
}

function truss({beam,box,solid},a,b,y,z,h,n,finish=steel){
  const step=(b-a)/n
  for(const k of sides){
    box((a+b)/2,y+k*h/2,z,b-a,.17,.36,.42,finish)
    for(const t of sides)box((a+b)/2,y+k*h/2+t*.104,z,b-a,.048,.47,.73,steel)
  }
  for(let j=0;j<=n;j++){
    const x=a+step*j,v=y+(j%2?1:-1)*h/2
    if(j<n)beam([x,v,z],[x+step,2*y-v,z],.147,.78,finish,.23)
    box(x,v,z+.21,.37,.38,.058,.36,steel)
    for(const s of sides)solid('rod',x+s*.092,v,z+.263,.085,.06,.085,.89,steel,Math.PI/2)
  }
}

function pipes({solid,box},x,z,h,count){
  for(let i=0;i<count;i++){
    const cx=x+.42*i,d=i%2?.19:.3
    solid('drum',cx,h/2,z,d,h,d,.73,i%3?steel:oxide)
    for(let j=0;j<h-1;j+=1.8){
      solid('drum',cx,j+.62,z,d+.085,.095,d+.085,.29,steel)
      box(cx,j+.62,z-.22,.115,.115,.37,.22,steel)
    }
  }
}

function deck({box,beam},s,z,w=8){
  const cx=s*(3+w/2)
  box(cx,-.31,z-5,w,.76,12,.48,stone)
  for(let i=0;i<10;i++)box(cx,.105,z+.38-i*1.2,w+.1,.12,1.18,.82+.05*Math.sin(i),stone)
  for(let i=0;i<3;i++){
    box(s*3.13,.62,z-3-i*3,.2,.89,.22,.37,steel)
    box(s*3.13,.24,z-3-i*3,.42,.12,.45,.25,steel)
  }
  for(const h of [.63,1.08])beam([s*3.13,h,z-3],[s*3.13,h,z-9],.066,.69)
}

export const doorX=[0,4.6,-4.2,-4.6,4.6,-4.6]
function portal(r,x){
  const {box,solid,slide}=r
  for(const y of [.21,3.175]){
    box(x,y,-10.91,3.22,.096,.81,.24,steel)
    for(const dz of [-.14,.14])box(x,y+.034,-10.91+dz,3.14,.045,.065,.84,steel)
  }
  for(const s of sides){
    slide(s,()=>{
      const c=x+s*.63
      box(c,1.69,-10.92,1.25,2.91,.14,.43,glass)
      for(const a of sides){
        box(c+a*.588,1.69,-10.832,.072,2.89,.092,.39,steel)
        box(c,1.69+a*1.245,-10.826,1.12,.368,.096,.74,enamel)
        box(c,1.69+a*1.051,-10.78,1.18,.028,.055,.93,steel)
        for(let k=0;k<9;k++)box(c-.472+k*.118,1.69+a*1.255,-10.768,.053,.183,.032,.39,steel)
      }
      box(x+s*.154,1.37,-10.661,.047,.73,.075,.85,steel)
      for(const h of [1.08,1.66])box(x+s*.154,h,-10.74,.071,.079,.19,.35,steel)
      box(c,1.83,-10.835,1.12,.064,.024,.86,0)
    })
    box(x+s*1.4,1.78,-10.79,.26,3.21,.76,.96,0)
    for(let j=0;j<9;j++){
      const v=.39+j*.33
      solid('panel',x+s*1.41,v,-10.396,.26,.316,.089,.75,j===4?oxide:steel)
      for(const side of sides)solid('rod',x+s*1.41+side*.077,v,-10.345,.037,.028,.037,.94,steel,Math.PI/2)
    }
    box(x+s*1.22,1.87,-10.55,.038,2.62,.052,1,light)
  }
  box(x,3.44,-10.58,3.55,.23,2.22,.5,enamel)
  for(let i=0;i<24;i++)box(x-1.67+.145*i,3.58,-10.58,.046,.087,2.18,.63,steel)
  box(x,3.3,-9.58,3.32,.058,.054,1,light)
  for(let j=0;j<4;j++)box(x,.143-j*.075,-10.34+j*.38,3.25+j*.25,.16,.39,.92,stone)
  return [x+Math.sign(x)*1.39,3.32,-9.82,.98]
}

function entrance(r){
  const {box,section,beam,solid}=r
  for(const s of sides)deck(r,s,-8)
  // Split intake shaft with an open service slot, blade walls and an offset lantern.
  for(const x of [-9.7,-5.29]){
    section('zy',x,1.86,[[-17,0],[-8.5,0],[-8.5,6.3],[-10.6,8.82],[-17,8.82]],.64)
    skin(r,x,3.28,-8.39,1.98,6.26,1,6,.74,0)
    box(x,8.93,-13.85,2.16,.24,6.65,.87,steel)
  }
  pipes(r,-8.38,-9.34,8.51,5)
  skin(r,-4.29,3.2,-12.52,7.8,5.96,5,5,.59,enamel,Math.PI/2)
  for(let i=0;i<4;i++){
    const z=-10-i*1.67
    box(-4.04,3.86,z,.21,4.54,.13,.26,steel)
    box(-3.92,3.86,z,.056,4.46,.059,.74,oxide)
  }
  for(const y of [1.52,6.13])box(-4.01,y,-12.51,.39,.16,7.84,.72,steel)
  for(const y of [2.53,5.74,8.37])truss(r,-9.5,-5.4,y,-9.11,.6,4)
  bay(r,-7.32,10.09,-11.26,6.71,2.28,4,.87,enamel)
  box(-7.32,10.1,-14.19,6.62,2.31,5.17,.45,steel)
  box(-7.32,11.32,-13.82,7.44,.22,6.12,1.11)
  for(let i=0;i<3;i++)solid('rod',-9+i*.4,12.39-i*.3,-12,.086,2.6-i*.6,.086,.34,steel)
  // Tapered control room cantilever on a pair of trestles.
  for(const z of [-10.5,-15.8])for(const s of sides)beam([7.6,.12,z],[7.6+s*3.65,3.16,z],.48,.8,0,.68)
  for(const y of [3.29,6.25]){
    const outline=[[2.86,-10.25],[5.21,-7.56],[12.3,-7.56],[12.3,-18],[2.86,-18]]
    section('xz',y,.34,outline,1.08);section('xz',y-.22,.089,outline,.24,steel)
  }
  bay(r,8.7,4.76,-7.95,6.86,2.65,4,.54,enamel)
  solid('box',4.16,4.76,-9.02,3.55,2.62,.14,.59,glass,0,-.854)
  for(let i=0;i<=6;i++)box(2.94+i*.39,4.76,-10.26+i*.444,.11,2.69,.19,.34,steel)
  box(3.12,4.76,-14.1,.16,2.66,7.65,.37,glass)
  for(let j=0;j<12;j++)box(3.03,4.77,-10.57-.65*j,.38,2.74,.1,.48,steel)
  skin(r,8.6,7.49,-14.33,6.45,2.15,5,2,.76,steel)
  box(8.6,7.44,-16.35,6.41,2.08,3.8,.68)
  for(const s of sides)box(s*4,2.42,-21,1.22,5.72,1.72,.68,stone)
  truss(r,-5,5,5.7,-21,1.05,8,oxide)
  return [4.86,3.02,-9.34,1.33]
}

function gallery(r){
  const {box,section,beam}=r
  for(const s of sides){
    deck(r,s,-9)
    skin(r,s*8.9,1.91,-10.72,5.42,3.48,3,3,.94)
    for(const z of [-11.6,-16.7,-21.8]){
      box(s*7.52,4,z,.71,8.4,.8,.73)
      beam([s*7.52,1,z],[s*3.1,5.54,z],.41,.71,steel,.39)
    }
    skin(r,s*3.93,4.41,-16.31,9.32,1.84,6,2,.6,steel,-s*Math.PI/2)
    for(let j=0;j<3;j++){
      box(s*8.09,3.78+j*2.25,-18.32-j*.77,6.72,.19,10.69-j*1.54,.57,steel)
      box(s*11.22,5+j*2.25,-18.39-j*.77,.25,2.18,9.82-j*1.54,.73)
    }
    box(s*8.09,10.68,-19.95,6.81,.25,7.25,.81,enamel)
    for(let j=0;j<7;j++)box(s*8.09,10.86,-16.7-j*1.06,6.79,.12,.07,.38,steel)
    for(let j=0;j<3;j++)bay(r,s*8.14,4.97+2.25*j,-13.4-j*1.54,6.44,2.22,4,.86)
  }
  pipes(r,-6.7,-9.94,7.3,4)
  for(const z of [-10.21,-15.31,-20.41]){
    truss(r,-8.1,8.1,6.13,z,1.51,10,oxide)
    for(const s of sides)beam([s*8,6.99,z],[s*1.42,8.93,z],.23,.84,steel,.29)
  }
  for(const s of sides){
    section('xy',-15.41,10.84,[[s*8,7],[s*8,7.22],[s*1.43,9.17],[s*1.43,8.94]],.86,enamel)
    box(s*1.45,9.1,-15.41,.21,.42,11.14,.31,steel)
    for(let i=0;i<13;i++)beam([s*8,7.22,-10.09-i*.89],[s*1.44,9.18,-10.09-i*.89],.093,.43)
  }
  return portal(r,doorX[1])
}

function court(r){
  const {section,box,solid}=r
  for(const s of sides)deck(r,s,-9)
  const circle=(rad)=>arc(7.44,3.55,rad).slice(1)
  section('xy',-10.7,.95,[[3.91,0],[11.31,0],[11.31,8.5],[5.6,8.5],[3.91,6.76]],1.03,stone,[circle(2.69)])
  for(const [z,radius,width,finish] of [[-10.27,2.71,.15,steel],[-10.49,2.55,.075,oxide],[-10.84,2.47,.09,steel]])section('xy',z,.33,circle(radius),.47,finish,[circle(radius-width)])
  for(let i=0;i<34;i++){
    const a=tau*i/34,b=a+tau/34-.008
    section('xy',-10.11,.36,[...arc(7.44,3.55,2.74,a,b,4),...arc(7.44,3.55,3.37,b,a,4)],.84+.09*Math.sin(i*11),stone)
  }
  for(let i=0;i<16;i++)solid('box',4.3+.43*i,3.94,-14,.13,7.81,.51,.67,wood,0,.39)
  for(const y of [.41,7.84])box(7.49,y,-15.4,6.65,.32,4.31,.44,steel)
  skin(r,8.29,3.71,-17.43,6.26,7.1,4,6,.74,stone)
  for(const x of [4.92,11.21])box(x,3.91,-15.56,.27,7.57,.42,.53,steel)
  for(let j=0;j<22;j++){
    const a=j*.146-1.52
    solid('box',-8.81+4.71*Math.cos(a),7.21,-13.71+4.71*Math.sin(a),3.01,.18,.093,.46,steel,0,-a)
  }
  for(const y of [3.53,6.96,7.43]){
    const ring=[...arc(-8.81,-13.71,6.22,-1.72,1.64),...arc(-8.81,-13.71,3.19,1.64,-1.72)]
    section('xz',y,.36,ring,y>7?.94:.68,y>7?stone:steel)
  }
  for(let j=0;j<26;j++){
    const a=-1.56+j*.124,c=Math.cos(a),s=Math.sin(a)
    solid('box',-8.81+5.72*c,5.24,-13.71+5.72*s,.097,3.14,.728,.53,glass,0,-a)
    solid('box',-8.81+5.98*c,5.24,-13.71+5.98*s,.56,3.15,.085,.81,wood,0,-a-.22)
    if(j%4===0)solid('drum',-8.81+5.57*c,1.75,-13.71+5.57*s,.51,3.46,.51,.85,stone)
  }
  skin(r,-8.97,1.91,-10.76,5.97,3.42,4,4,.91,stone)
  return portal(r,doorX[2])
}

function steps(r){
  const {section,box,solid,beam,pivot}=r
  for(const s of sides)deck(r,s,-9)
  const arch=(rad,a,b)=>arc(0,1.61,rad,a,b,48)
  for(const z of [-17,-20.56]){
    section('xy',z,.86,[[-9,0],[-4,0],...arch(4,Math.PI,0),[4,0],[9,0],[9,6.49],[-9,6.49]],.86,stone)
    for(let i=0;i<23;i++){
      const a=Math.PI*i/23,b=a+.132
      section('xy',z+.51,.31,[...arc(0,1.61,4,a,b,4),...arc(0,1.61,4.59,b,a,4)],.76+.16*Math.cos(i*4),stone)
    }
  }
  box(0,6.55,-18.78,19,.34,4.88,.41,steel)
  for(const x of [-3.59,3.59])for(let i=0;i<7;i++)box(x,4.73,-17.21-i*.52,.12,.41,.21,.78,oxide)
  for(let i=0;i<21;i++){
    const a=Math.PI*(i+.5)/21
    solid('box',4.014*Math.cos(a),1.61+4.014*Math.sin(a),-18.78,.16,.58,3.1,.55+.13*Math.sin(i),stone,0,0,a)
  }
  truss(r,-9.2,9.2,7.22,-16.51,.77,16)
  for(let j=0;j<34;j++){
    box(5.2,.11+j*.195,-6.61-j*.3,3.54,.26,.309,.95,stone)
    box(5.2,.229+j*.195,-6.446-j*.3,3.58,.04,.047,.45,steel)
    if(j%3===0)for(const x of [3.49,6.91])box(x,.64+j*.195,-6.61-j*.3,.053,.9,.052,.23,steel)
  }
  for(const x of [3.49,6.91]){
    beam([x,1.12,-6.61],[x,7.55,-16.51],.089,.48)
    beam([x,-.2,-6.61],[x,6.23,-16.51],.38,.39,steel,.3)
  }
  skin(r,-7.87,5.61,-10.45,3.82,11.06,2,10,.72,stone)
  skin(r,-5.9,5.61,-13.54,6,11.06,4,10,.8,0,Math.PI/2)
  box(-7.87,5.61,-13.67,3.59,11.04,5.98,.44)
  bay(r,-7.85,11.94,-10.61,4.51,1.74,3,.63,steel)
  box(-7.85,12.89,-13.6,4.96,.27,7.24,.88)
  const x=-7.82,y=7.26,z=-10.09
  for(const [d,radius,f] of [[0,3.69,steel],[.11,3.38,oxide],[.22,3.18,0]])solid('drum',x,y,z+d,radius,.18,radius,f?.41:1.08,f,Math.PI/2)
  for(let i=0;i<60;i++)solid('box',x+1.41*Math.sin(i*tau/60),y+1.41*Math.cos(i*tau/60),z+.33,i%5?.024:.08,i%5?.09:.26,.06,.16,steel,0,0,-i*tau/60)
  for(const [t,w,h,d] of [[0,.122,.86,.42],[1,.07,1.23,.51],[2,.027,1.44,.58]])pivot([x,y,z],'z',time=>-1.1-2*t-time*tau/[43200,3600,60][t],()=>box(x,y+h*.36,z+d,w,h,.041,.19,t===2?oxide:steel))
  return portal(r,doorX[3])
}

function library(r){
  const {box,section,beam,solid}=r
  for(const s of sides){
    deck(r,s,-9)
    box(s*11.42,3.82,-16.27,.23,7.59,13.62,.67,stone)
    for(let j=0;j<2;j++)bay(r,s*7.4,2.05+3.66*j,-22.94,8.13,3.61,5,.57,wood)
    for(let j=0;j<14;j++){
      const z=-12.97-j*.72
      box(s*2.16,4.43,z,.056,1.05,.055,.43,steel)
      box(s*2.16,4.98,z,.095,.08,.74,.73,wood)
    }
    for(let j=0;j<4;j++){
      const z=-9.54-j*3.4
      section('zy',s*7.41,8.27,[[z,7.62],[z,7.89],[z-3.4,9.81],[z-3.4,9.54]],.74,enamel)
      box(s*7.4,8.68,z-3.37,8.09,1.69,.1,.57,glass)
      for(let i=0;i<=8;i++)beam([s*(3.29+1.03*i),7.89,z],[s*(3.29+1.03*i),9.82,z-3.4],.082,.36)
      box(s*3.53,3.98,z,.25,7.71,.29,.66,wood)
      beam([s*3.53,4.88,z],[s*1.97,7.55,z],.21,.58,wood,.28)
    }
    for(const y of [3.75,7.55]){
      section('xz',y,.31,[[s*1.76,-13.4],[s*4.32,-9.08],[s*11.65,-9.08],[s*11.65,-23.1],[s*1.76,-23.1]],.9,wood)
      box(s*1.83,y-.2,-18.23,.16,.14,9.74,.34,steel)
    }
    bay(r,s*7.43,5.64,-10.47,7.79,3.48,5,.79,wood)
    for(let i=0;i<19;i++)solid('box',s*(4+i*.38),5.65,-9.8,.097,3.48,.72,.51+.16*Math.cos(i),wood,0,s*.42)
  }
  skin(r,8.76,1.85,-10.48,5.09,3.53,4,3,.87,enamel)
  box(-7.46,1.86,-10.93,7.46,3.64,.32,.15,steel)
  for(let i=0;i<=5;i++)box(-3.78-i*1.47,1.87,-10.46,.092,3.5,.58,.67,wood)
  for(let j=0;j<6;j++){
    const y=.25+j*.557
    box(-7.46,y,-10.39,7.46,.084,.67,.74,wood)
    for(let i=0;i<5;i++)for(let k=0;k<9;k++){
      const t=Math.sin((k+32*i+j*53)*63),x=-3.93-i*1.47-k*.147,h=.386+t*.073
      box(x,y+h/2+.044,-10.43+.051*t,.132,h,.45,.58+t*.24,[8,9,7,0][(k+i+j)%4])
      if(!r.small)box(x,y+.124,-10.198+.051*t,.084,.034,.023,1.09)
    }
  }
  return portal(r,doorX[4])
}

function terminal(r){
  const {solid,box,beam,pivot,section}=r
  for(const s of sides)deck(r,s,-9)
  const hull=[[-12,-17],[-12,-10],[-7.6,-8.54],[-2.62,-11.48],[-2.62,-17]]
  for(const y of [3.74,6.46,6.97])section('xz',y,.3,hull,y===6.46?.28:1,y===6.46?steel:0)
  for(let i=0;i<9;i++){
    const x=-7.6+.56*i,z=-8.54-.33*i
    solid('box',x+.21,5.12,z-.29,.64,2.44,.088,.54,glass,0,.531)
    box(x,5.12,z,.133,2.47,.172,.48,steel)
  }
  skin(r,-8.94,1.88,-10.54,5.54,3.53,3,3,.71,steel)
  pipes(r,-10.87,-10.11,3.51,3)
  box(-8.89,5.09,-14.91,5.5,2.48,3.85,.61,steel)
  box(-3.07,5.13,-14.34,.21,2.43,5.29,.44,glass)
  for(let j=0;j<8;j++)box(-2.88,5.12,-11.71-j*.73,.38,2.42,.079,.67,steel)
  const x=5.63,z=-13.1
  for(const [y,h,w,g,f] of [[1.41,2.68,5.43,.78,stone],[3.02,.55,5.94,.37,steel],[4.66,2.78,4.41,.58,enamel],[6.17,.34,5.17,.4,steel],[6.56,.56,3.04,.72,oxide]])solid('drum',x,y,z,w,h,w,g,f)
  for(let i=0;i<24;i++)solid('box',x+2.32*Math.sin(i*tau/24),4.65,z+2.32*Math.cos(i*tau/24),.098,2.83,.31,.91,steel,0,i*tau/24)
  // Segmented parabolic antenna, with an open hub and rim-to-feed stays.
  pivot([x,7,z],'y',t=>-.45+.42*Math.sin(t*.39),()=>{
    box(x,7.79,z,.78,2.14,.82,.41,steel)
    solid('drum',x,9.12,z,1.19,.61,1.19,.34,steel,1)
    solid('drum',x,9.31,z+.29,.74,.21,.74,.81,oxide,1)
    const p=(a,d)=>[x+d*Math.cos(a),9.12+d*Math.sin(a)*.84+d*d*.065,z-d*Math.sin(a)*.54+d*d*.1]
    for(let j=0;j<32;j++){
      const a=tau*j/32
      for(let k=0;k<6;k++){
        const d=.54+.48*k
        const pos=p(a,d),next=p(a,d+.48),q=new T.Vector3(...next).sub(new T.Vector3(...pos))
        const normal=q.clone().cross(new T.Vector3(...p(a+.001,d)).sub(new T.Vector3(...pos))).normalize()
        const width=q.length()-.01
        const rot=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(q.normalize(),normal.clone().cross(q),normal))
        solid('box',...(pos.map((v,i)=>(v+next[i])/2)),width,(d+.24)*.196,.077,.91+.055*Math.cos(j),enamel,rot.x,rot.y,rot.z)
      }
      beam(p(a,3.42),p(a+tau/32,3.42),.122,.48)
      if(j%8===0)beam(p(a,3.42),[x,10.9,z+2.79],.071,.32)
    }
    solid('drum',x,10.9,z+2.79,.51,.72,.51,.62,oxide,1)
  })
  truss(r,-7,7,5.21,-22,.93,12)
  for(const s of sides){
    box(6*s,3,-22,.61,6.45,.65,.67)
    for(let j=0;j<3;j++)solid('rod',s*(6+j*.59),7-j,-22,.091,14-j*2,.091,.34,steel)
    solid('drum',s*6,14.1,-22,.29,.26,.29,1,light)
  }
  return portal(r,doorX[5])
}

export const stations=[entrance,gallery,court,steps,library,terminal]
export {bay,skin,truss,pipes}
