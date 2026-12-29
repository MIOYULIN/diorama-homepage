import * as T from 'three'

// These shaders mix display-space theme swatches; the reflection uses the same encoding.
export function palette(){
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const css=getComputedStyle(document.documentElement)
  const read=key=>{
    ctx.fillStyle=css.getPropertyValue('--'+key).trim()
    ctx.fillRect(0,0,1,1)
    const rgb=ctx.getImageData(0,0,1,1).data
    return new T.Vector3(...rgb.slice(0,3)).divideScalar(255)
  }
  return {base:read('paper'),accent:read('tone'),white:read('white'),ink:read('ink')}
}

export function grainMap(random,limit){
  const size=2048, data=new Uint8Array(size*size)
  for(let i=0;i<data.length;i++)data[i]=random()*256
  const map=new T.DataTexture(data,size,size,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.anisotropy=Math.min(16,limit||1)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipMapLinearFilter
  map.needsUpdate=true
  return map
}

export function sky(uniforms){
  const mesh=new T.Mesh(new T.SphereGeometry(110,32,18),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 pos;
    void main(){pos=cameraPosition+position;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:common+`
    void main(){
      vec3 d=normalize(pos-cameraPosition);
      vec2 p=d.xy*vec2(3.,12.)+vec2(time*.036,0.);
      float cloud=.07*noise(p)+.048*noise(p*2.)+.029*noise(p*5.)+.02*noise(p*9.);
      float value=1.-.42*max(0.,d.y)-.11*d.x+cloud;
      for(int i=0;i<3;i++){
        vec2 q=vec2(10.*d.x,32.*float(i));
        float ridge=.063+noise(q)*.045+noise(q*3.)*.03+noise(q*10.)*.013+noise(q*60.)*.004;
        float mist=.045*sin(time*.34+d.x*6.+float(i));
        if(d.y<ridge-float(i)*.019)value=.89-float(i)*.091+cloud+mist;
      }
      float beam=pow(max(0.,cos(d.x*13.+d.y*4.+sin(time*.23))),8.);
      vec3 skyColor=film(value+allLit*(.18*beam-.11));
      skyColor+=mix(vec3(.045,.019,-.019),vec3(-.167,-.064,-.017),smoothstep(-.14,.58,d.y))*base.r;
      gl_FragColor=vec4(mix(skyColor,base*vec3(.89,.916,.91)*(.98+.048*d.y),aerial),1.);
    }`}))
  mesh.frustumCulled=false
  mesh.renderOrder=-1
  return mesh
}

export function pool(uniforms){
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 pos;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:common+`
    uniform vec2 resolution;
    uniform sampler2D mirror;
    uniform vec3 ripple;
    void main(){
      float t=time-ripple.z;
      float radius=length(pos.xz-ripple.xy);
      float crest=radius-1.1-2.8*t;
      float wavelet=cos(crest*8.)*exp(-crest*crest*.78)*(1.-smoothstep(.35,2.3,t));
      vec2 p=pos.xz*vec2(3.,22.);
      float wave=sin(p.y*.45+time*1.35+sin(p.x*.9-time*.48));
      float r=.31*wave+noise(p+vec2(time*.32,time*1.8))+.56*noise(p*2.2-time*1.36)+.26*noise(p*5.3+time);
      vec2 uv=gl_FragCoord.xy/resolution;
      uv.y=1.-uv.y;
      float swell=sin(pos.z*2.8+time*1.6+sin(pos.x*1.4-.6*time));
      r+=wavelet*2.+swell*.2+.115*cos(pos.x*4.-pos.z*1.8+time*2.);
      float distortion=.009+uv.y*.052;
      vec3 reflection=texture2D(mirror,uv+vec2(.23,1.)*r*distortion).rgb;
      float glint=smoothstep(.56,1.12,r)*.29;
      vec3 col=mix(reflection,film(.32+r*.19+glint),.22+.43*uv.y);
      col=mix(col,film(.36+.14*swell+.24*r),smoothstep(.25,.96,aerial));
      col=mix(col,white,max(0.,wavelet)*.87+.27*smoothstep(.59,.86,r));
      col=mix(col,col*vec3(.58,.86,.88)+vec3(.018,.075,.063),.48+.31*aerial);
      gl_FragColor=vec4(mix(col,base,haze()*.52),1.);
    }`}))
  mesh.rotation.x=-Math.PI/2
  mesh.position.set(0,-.31,-90)
  return mesh
}

const common=`
uniform float time,allLit,aerial;
uniform vec3 base,accent,white,ink;
uniform sampler2D grain;
varying vec3 pos;
float noise(vec2 p){return textureLod(grain,p/2048.,max(0.,log2(max(length(dFdx(p)),length(dFdy(p)))))).r-.5;}
vec3 film(float l){
  vec3 low=mix(vec3(.039,.063,.07),min(accent,base),.28), high=mix(base,white,.28);
  return mix(low,high,clamp(l,0.,1.));
}
float haze(){
  float mist=(1.-smoothstep(.2,4.,pos.y))*sin(pos.x*.44+time*.49+pos.z*.19);
  float density=(.016+.0018*sin(time*.38+pos.z*.09)+.003*mist)/(1.+62.*aerial);
  return 1.-exp(-pow(length(pos-cameraPosition)*density,1.85));
}
`

export const daylight=common+`
    uniform samplerCube localEnv;
    vec3 probe(vec3 r,float roughness){
      return textureLod(localEnv,r,roughness*6.).rgb;
    }
    uniform sampler2D skyDepth;
    uniform mat4 skyMatrices[4];
    uniform vec3 skyDirs[4];
    float occlusion(vec3 n){
      float occluded=0.,total=.25;
      for(int i=0;i<4;i++){
        vec3 p=(skyMatrices[i]*vec4(pos+n*.093,1.)).xyz*.5+.5;
        vec2 uv=(p.xy+vec2(i%2,i/2))*.5;
        float dist=(p.z-texture2D(skyDepth,uv).r)*319.;
        float w=max(0.,dot(n,skyDirs[i]));
        occluded+=w*smoothstep(.11,.32,dist)*(.46+.54*exp(-max(.0,dist)*.42));
        total+=w;
      }
      return 1.-.58*occluded/total;
    }
    uniform sampler2D shadowTex;
    uniform float lamps[6],interval;
    varying vec4 lightSpace;
    float sun(){
      vec3 p=lightSpace.xyz*.5+.5;
      if(any(greaterThan(abs(p.xy-.5),vec2(.5))))return 1.;
      vec2 t=1./vec2(textureSize(shadowTex,0));
      float amount=0.,blocker=texture2D(shadowTex,p.xy).r;
      float radius=mix(.95,2.65,smoothstep(.0007,.028,p.z-blocker));
      for(int i=0;i<SAMPLES;i++){
        float a=float(i)*2.39996;
        vec2 d=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(SAMPLES));
        amount+=smoothstep(-.00019,.00019,texture2D(shadowTex,p.xy+t*d*radius).r-p.z+.00047);
      }
      return amount/float(SAMPLES);
    }
`

export function concrete(uniforms,small){
  return new T.ShaderMaterial({uniforms,defines:{SAMPLES:small?9:21},polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,vertexShader:`
    uniform float time;
    attribute vec2 finish;
    varying float grade,surface;
    varying vec2 local;
    varying vec3 pos,side;
    varying vec4 lightSpace;
    uniform mat4 lightMatrix;
    void main(){
      grade=finish.x;surface=finish.y;local=uv;
      mat4 world=modelMatrix*instanceMatrix;
      pos=(world*vec4(position,1.)).xyz;
      side=normalize(transpose(inverse(mat3(world)))*normal);
      lightSpace=lightMatrix*vec4(pos+side*.045,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,fragmentShader:daylight+`
    varying vec3 side;
    uniform float indoor;
    uniform vec3 practical;
    uniform highp sampler3D indirect;
    uniform vec3 gridSize,gridOrigin;
    varying float grade,surface;
    varying vec2 local;
    void main(){
      vec3 n=normalize(side),eye=normalize(cameraPosition-pos);
      vec3 axis=abs(n.y)>.85?vec3(0.,0.,1.):vec3(0.,1.,0.);
      vec3 u=normalize(cross(axis,n)),v=cross(n,u);
      vec3 an=abs(n);
      vec2 p=an.y>max(an.x,an.z)?pos.xz:an.x>an.z?pos.zy:pos.xy;
      float night=1.-smoothstep(.2,.8,base.r);
      float sweep=sin(pos.x*.61+pos.z*.33-time*.65+sin(time*.21));
      float daylight=.96+.06*sweep;
      float light=sun(),ao=occlusion(n);
      bool metal=abs(surface-1.)<.5||surface>7.5;
      bool pane=abs(surface-2.)<.5;
      bool rock=abs(surface-6.)<.5;
      vec2 freq=metal?vec2(12.,512.):vec2(512.);
      vec2 micro=vec2(texture2D(grain,p*freq/2048.).r-.5,texture2D(grain,(p*freq+vec2(53.,29.))/2048.).r-.5);
      float grit=noise(p*99.),mottle=noise(p*1.96),runoff=noise(p*vec2(27.,.77));
      float wear=smoothstep(.12,.46,noise(p*5.7)+.33*runoff+.39*grit);
      float rough=clamp((metal?(surface>7.5?.4:.246):pane?.085:rock?.69:.78)+.18*mottle+.13*grit+.11*micro.y+.15*wear,.045,.96);
      vec2 slopes=micro*(metal?vec2(.024,.13):pane?vec2(.004):vec2(.27));
      slopes+=vec2(grit,noise(p*99.+.86))*(rock?.39:metal?.046:pane?.007:.17);
      vec3 bump=normalize(n+u*slopes.x+v*slopes.y);
      vec3 L=normalize(vec3(-.94,1.,.29)),H=normalize(eye+L);
      float diffuse=max(0.,dot(bump,L));
      float fresnel=pow(1.-clamp(dot(eye,bump),0.,1.),5.);
      float alpha=max(.014,rough*rough),a2=alpha*alpha;
      float nh=max(.0,dot(H,bump)),den=nh*nh*(a2-1.)+1.;
      float spec=min(1.,a2/(3.142*den*den))*(.08+.72*fresnel+(metal?.43:0.))*light*diffuse;
      float b=grade*(.385+.138*n.y+light*(.132+.63*diffuse)*daylight);
      vec3 tint=vec3(0.);
      if(metal||pane){
        vec3 env=probe(reflect(-eye,bump),rough);
        float lum=dot(env,vec3(.29,.59,.12));
        if(pane){
          vec2 room=p+vec2(dot(eye,u),eye.y)*.62/(.25+abs(dot(eye,n)));
          b=mix(.13+.14*grade+.07*step(.2,fract(room.x*1.42))+.12*noise(floor(room)),lum,.34+.59*fresnel);
          tint=vec3(-.077,.033,.054)+.63*(env-lum);
        }else{
          b=mix(b,lum*(.41+.83*grade),.32+.46*fresnel)+.105*micro.y+.053*grit-.075*wear;
          tint=.48*(env-lum)+(surface>8.5?vec3(-.073,.04,.035):surface>7.5?vec3(.195,-.014,-.11):mix(vec3(-.035,.003,.037),vec3(.062,.039,-.02),grade));
        }
      }else if(surface>6.5){
        float fiber=p.x*49.+1.4*noise(p*vec2(8.,.7));
        b+=.13*noise(vec2(fiber,p.y*1.38))+.056*runoff+.046*sin(fiber)*max(0.,1.-fwidth(fiber));
        tint=vec3(.14,.032,-.082);
      }else if(surface>3.5&&surface<4.5){b=.92+.065*sweep;}
      else{
        float mineral=noise(p*3.3)+.41*noise(p*19.);
        float voids=smoothstep(.26,.51,grit+.36*micro.x);
        b+=.084*mottle+.17*grit+.165*micro.x-.19*voids+.05*runoff;
        b+=rock?.14*mineral-.085*exp(-27.*abs(mineral)):.037*noise(p*vec2(62.,3.));
        tint=rock?vec3(.066,.033,-.009):mix(vec3(-.034,.008,.022),vec3(.052,.033,-.019),grade);
      }
      b+=spec;
      b*=.67+.33*smoothstep(-.22,.52,pos.y+side.y*.65);
      float station=clamp(floor(.5-pos.z/interval),0.,5.);
      float lit=lamps[int(station)];
      float along=pos.z+station*interval;
      float spread=exp(-.027*(along+7.)*(along+7.));
      float stripe=pow(max(0.,cos(pos.x*2.3+along*.6+sin(time*.48))),6.);
      vec3 bounce=mix(vec3(-.026,.012,.044),vec3(.045,.021,-.03),light*daylight);
      bounce+=vec3(.013,.042,.036)*max(0.,-side.y)*exp(-.2*max(0.,pos.y));
      vec3 color=film(b)+(tint*(.62+.38*light)+bounce)*(.42+.58*base.r);
      color*=mix(ao,1.,light*.46);
      vec3 ambient=probe(normalize(n+vec3(.0,.23,.0)),.92);
      color+=ambient*(.036+.107*(1.-light))*ao*(.22+.78*base.r);
      vec3 uvw=(pos+n*.48-gridOrigin)/gridSize;
      vec4 bounceLight=texture(indirect,uvw);
      float inside=1.-smoothstep(.44,.5,max(abs(uvw.x-.5),abs(uvw.z-.5)));
      color+=inside*(.37+.63*base.r)*(.16*bounceLight.rgb+vec3(.025,.047,.079)*bounceLight.a)*(.94-.55*light);
      vec3 key=vec3(-2.8,6.7,-5.)-pos;
      float emitter=(.13+.74*max(dot(bump,normalize(key)),0.))/(1.+dot(key,key)*.053);
      float pool=exp(-.083*dot(pos.xz-vec2(0.,-8.),pos.xz-vec2(0.,-8.)));
      color+=indoor*practical*(emitter*.49+pool*.19*max(0.,n.y))*(.59+.41*ao);
      float rim=exp(-.094*pow(abs(abs(pos.x)-4.94),2.)-.14*pow(abs(pos.y-4.71),2.));
      color+=practical*indoor*step(.98,practical.b)*rim*(.055+.13*abs(bump.x)+.12*fresnel);
      color+=vec3(.14,.085,.039)*exp(-.61*pow(abs(abs(pos.x)-4.6),2.)-.63*pow(abs(along+10.3),2.)-.5*pow(abs(pos.y-3.1),2.))*(.49+night+lit);
      color=mix(color,vec3(1.)-.1*exp(-max(vec3(0.),color-.9)*10.),step(vec3(.9),color));
      vec3 amber=vec3(1.,.888,.722);
      color=mix(color,amber,lit*spread*(.12+.32*stripe)+allLit*.085);
      if(surface>1.5&&surface<2.5)color=mix(color,amber,night*step(.09,noise(floor(p*.64)))*.64);
      if(surface>3.5&&surface<4.5)color=mix(color,amber,.39+.52*night);
      if(grade>1.4){
        float power=smoothstep(.0,.32,lit-.67*clamp(pos.y/5.4,0.,1.));
        float chase=pow(max(0.,cos(along*.47+time*2.)),12.);
        color=mix(film(.13),amber,max(max(power,allLit),.18*night+.39*chase));
      }
      gl_FragColor=vec4(mix(color,base,haze()),1.);
    }`})
}
