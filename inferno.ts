import * as T from 'three'
import {fireSource,noise,time} from './ocean'

// One curling sheet of turbulent lava, then the same filaments wind in
// towards the heart. The displaced surface is anchored in the reef's frame.
export function inferno(scene:T.Scene){
 const chase={value:0},power={value:0},coil={value:0},side={value:1}
 const mat=new T.ShaderMaterial({
  uniforms:{time,power,coil,side,chase},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   uniform float coil,side;
   varying vec2 coord;
   void main(){
    vec3 p=position;
    coord=vec2(p.x*side,p.y);
    p.z=1.65*(1.-dot(p.xy,p.xy))+coil*1.5*sin(length(p.xy)*6.);
    p.xy*=10.5;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:noise+`
   varying vec2 coord;
   uniform float time,power,coil,side,chase;
   void main(){
    vec2 p=coord;
    float r=length(p);
    if(r>1.)discard;
    // Carry eddies round the axis. The texture is continuous across the
    // angle seam, including while it accelerates into the spiral.
    float tm=time*1.65;
    float turn=tm*.78+coil*log(.1+r)*.54;
    vec2 q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
    vec2 curl=vec2(fb(4.3*q+tm*.28),fb(4.9*q-tm*.37))-.5;
    vec2 flow=q+.145*curl;
    float soot=fb(flow*9.+curl*.94-tm*.33);
    float grain=fb(flow*39.+soot*3.+tm*.6);
    float flicker=fb(p*64.+4.*curl+vec2(.3*tm,-tm*2.));
    float tongues=fb(p*17.+flow*7.+vec2(0.,-2.*tm)+3.*flicker);
    float jitter=.11*(soot-.5)+.047*(grain-.5)+.075*(tongues-.5);
    float radius=max(.016,r+jitter*smoothstep(.025,.26,r));
    float a=atan(p.y,p.x);
    float phi=log(radius)*10.45-a+tm*2.3+curl.x*.92;
    float wave=abs(sin(phi*.5));
    float edge=1.-smoothstep(.62,1.,r);
    float arch=abs(radius-.71);
    float crescent=(1.-smoothstep(.08,.26,arch))*smoothstep(-.47,.52,p.x-.26*p.y);
    float streak=abs(sin(radius*44.+a*2.+curl.y*3.-tm*1.8));
    float channel=mix(streak,wave,coil);
    float shape=mix(crescent,edge,coil);
    float fuel=smoothstep(.19,.92,soot*.4+grain*.48+flicker*.41);
    float thread=1.-smoothstep(.025,.11+fuel*.29+.19*tongues,channel);
    float veil=exp(-channel*3.5);
    float core=coil*exp(-r*25.);
    float temp=shape*(thread*(.18+1.15*fuel)+veil*(.14+.54*tongues)+fuel*.11)+core*2.3;
    float ash=(1.-chase*.94)*coil*edge*min(1.,.58+.67*soot);
    vec3 color=mix(vec3(.042,.011,.034),vec3(.22,.022,.019),soot);
    color*=.46+grain*.62;
    color+=vec3(.87,.039,.003)*smoothstep(.1,.55,temp);
    color+=vec3(.57,.48,.023)*smoothstep(.42,1.06,temp);
    color+=vec3(.5,.59,.73)*smoothstep(.94,1.61,temp);
    color+=vec3(.46,.061,.008)*shape*veil+.84*core;
    color+=vec3(1.,.22,.014)*smoothstep(.68,.92,flicker)*shape*(.4+fuel);
    gl_FragColor=vec4(color,power*clamp(ash+mix(2.,.93,chase)*temp,0.,1.));
   }`
 })
 const wheel=new T.Mesh(new T.PlaneGeometry(2,2,48,48),mat)
 wheel.frustumCulled=false
 wheel.renderOrder=2
 const palm={value:new T.Vector3()}
 // Four separate tapered streams leave the moving fingers. The broad
 // middle of the arc bends towards the camera before falling into the sea.
 const streams=new T.Group()
 for(let i=0;i<4;i++){
  const ribbon=new T.Mesh(new T.PlaneGeometry(1,1,8,72),new T.ShaderMaterial({
   uniforms:{...mat.uniforms,palm,index:{value:i}},
   transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:`uniform float time,index,side;uniform vec3 palm;varying vec2 v;
    void main(){
     v=uv;
     float u=uv.y,bend=sin(u*3.14159);
     float width=(uv.x-.5)*(.97+1.16*bend);
     float a=u*3.54-.21;
     float r=5.3+index*.94+width+.25*sin(u*18.+time*6.+index)+.13*sin(u*65.-time*7.+index);
     vec3 p=vec3(side*(sin(a)*r-1.),cos(a)*r,1.8+bend*(1.8+.27*index));
     p+=vec3(side*.18,.12,.32)*sin(23.*u+index*4.-time*5.);
     p=mix(palm+vec3(side*(index-1.5)*.38,width,.09*index),p,smoothstep(.0,.38,u));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:noise+`
    uniform float time,index,power,coil;varying vec2 v;
    void main(){
     vec2 p=v*vec2(3.,18.)+vec2(index*3.,-time*8.);
     float grit=fb(p*2.+fb(p)*3.);
     float d=abs(v.x-.5+.46*(grit-.5));
     float alpha=(1.-smoothstep(.03,.42*grit+.13,d))*smoothstep(.23,.61,grit);
     float heat=(1.-smoothstep(.0,.21,d))*grit;
     vec3 col=vec3(1.,.045,.002)+vec3(1.,1.48,.3)*heat;
     gl_FragColor=vec4(col,alpha*power*(1.-smoothstep(.08,.75,coil))*(1.-smoothstep(.74,1.,v.y)));
    }`
  }))
  ribbon.frustumCulled=false;ribbon.renderOrder=3
  streams.add(ribbon)
 }
 scene.add(streams)
 const light=new T.PointLight(0xff4c0d,0,30)
 const spray=new T.BufferGeometry(),seeds=[]
 let seed=7583
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<660;i++)seeds.push(rand(),rand()*6.283,rand())
 spray.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const sparks=new T.Points(spray,new T.ShaderMaterial({
  uniforms:mat.uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float time,power,coil,side;varying float fade;
   void main(){
    float u=fract(position.x+time*(.52+position.z*.35));
    float a=mix(-1.42+u*3.1+1.24*sin(position.y),position.y+time*2.4,coil);
    float r=mix(3.6+5.8*position.z,1.8+position.z*5.,coil)+u*3.;
    vec3 p=vec3(side*cos(a)*r,sin(a)*r,2.+u*position.z*6.);
    p.y+=3.1*u-5.6*u*u;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((64.+142.*position.z)/max(1.,-eye.z),1.,26.);
    fade=power*sin(u*3.14159)*(.28+.72*position.z);
   }`,
  fragmentShader:`varying float fade;void main(){
   float r=length((gl_PointCoord-.5)*vec2(1.55,.91));
   gl_FragColor=vec4(1.,.12+.49*fade,.03,fade*(1.-smoothstep(.04,.5,r)));
  }`
 }))
 sparks.frustumCulled=false
 scene.add(wheel,sparks,light)
 const ease=T.MathUtils.smootherstep
 return (x:number,z:number,yaw:number,hand:number,phase:number,origin:T.Vector3,target:{x:number,z:number}|null)=>{
  const show=phase>0&&phase<1.38
  wheel.visible=sparks.visible=show
  streams.visible=show&&phase<.75
  if(!show){light.intensity=0;fireSource.value.w=0;return}
  chase.value=target?1:0
  side.value=hand
  coil.value=ease(phase,.34,.79)
  power.value=ease(phase,.08,.45)*(1-ease(phase,1.,1.38))
  // In free sailing the vortex travels with the striking palm, then
  // flows into the wave shader. The story shot keeps its upright spiral.
  const drop=target?ease(phase,.49,.91):0
  const size=target?(.15+.067*coil.value)*(1-.48*drop):.48+.22*coil.value
  const depth=6.3+2.2*coil.value
  wheel.position.set(x+depth*Math.sin(yaw),8.3-1.25*coil.value,z+depth*Math.cos(yaw))
  wheel.rotation.set(-.13,yaw,hand*(.82-1.21*ease(phase,.1,.67)),'YXZ')
  if(target){
   const forward=Math.sin(yaw),across=Math.cos(yaw)
   wheel.position.copy(origin)
   wheel.position.x+=forward*1.85+hand*across*.58
   wheel.position.z+=across*1.85-hand*forward*.58
   wheel.position.y+=.64
   wheel.position.x+=(target.x-wheel.position.x)*drop
   wheel.position.y+=(.44-wheel.position.y)*drop
   wheel.position.z+=(target.z-wheel.position.z)*drop
   wheel.rotation.set(-.15-1.42*drop,yaw,hand*(.73-1.65*phase),'YXZ')
   power.value*=1-ease(phase,.59,.91)
  }
  wheel.scale.setScalar(size)
  streams.position.copy(wheel.position);streams.rotation.y=yaw
  if(target)streams.position.set(x+Math.sin(yaw)*7,8,z+Math.cos(yaw)*7)
  streams.scale.setScalar(target?.71:.92)
  if(streams.visible)streams.worldToLocal(palm.value.copy(origin))
  sparks.position.copy(wheel.position);sparks.rotation.copy(wheel.rotation)
  sparks.scale.setScalar(size)
  light.position.copy(wheel.position)
  light.position.y=Math.max(light.position.y,2.5)
  light.intensity=(target?.4:1)*power.value*(247+36*Math.sin(time.value*23))
  fireSource.value.set(light.position.x,light.position.y,light.position.z,Math.max(power.value,drop*(1-ease(phase,1,1.36)))*(.89+.11*Math.sin(time.value*23)))
 }
}
