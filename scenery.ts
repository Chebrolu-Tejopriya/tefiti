import {turtle} from './turtle'
import * as T from 'three'
import {wave,turtleWake} from './ocean'
import {reef,dist,drumStage,villageHuts,type Point} from './helm'
import {rayPath,shells,sites} from './story'

const V=T.Vector3
const sphere=new T.SphereGeometry(1,24,16)
type P=[number,number,number]
function material(color:number,glow=false){
 return glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.63})
}
function oval(parent:T.Group,c:number,p:P,r:P,glow=false){
 const m=new T.Mesh(sphere,material(c,glow))
 m.position.set(...p);m.scale.set(...r);parent.add(m);return m
}
function strand(parent:T.Group,c:number,points:P[],r:number,glow=false){
 const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),24,r,6),material(c,glow))
 parent.add(m);return m
}
function halo(parent:T.Group,color:number,size:number){
 const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{tint:{value:new T.Color(color)}},
  vertexShader:'varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform vec3 tint;varying vec2 v;void main(){float a=max(0.,1.-length(v-.5)*2.);gl_FragColor=vec4(tint,a*a*a);}'
 }))
 parent.add(m);return m
}
// Turbulent rising plume behind the silhouette, lit from below by the reef.
function smokeColumn(){
 const mat=new T.ShaderMaterial({
  uniforms:{time:{value:0},heat:{value:0},surge:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;
   void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 v;uniform float time,heat,surge;
   float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float noise2(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   float billow(vec2 p){
    float d=0.,a=.55;
    for(int i=0;i<6;i++){d+=a*abs(noise2(p)-.5)*2.;p=mat2(1.72,-1.19,1.19,1.72)*p+2.5;a*=.51;}
    return d;
   }
   void main(){
    vec2 p=v*vec2(6.,8.)-vec2(3.,2.);
    p.x-=.12*p.y+.09*sin(p.y*2.+time*.27);
    vec2 q=p-vec2(0.,time*.38);
    vec2 curl=vec2(noise2(q*1.6+time*.1),noise2(q*1.9-time*.13))-.5;
    vec2 flow=q*2.4+curl*.51;
    float f=billow(flow*1.65);
    float lobes=noise2(flow*1.8+f*.31);
    float heightF=.61*lobes+.65*f;
    float shadow=noise2(flow*1.8+f*.31+vec2(.26,.21));
    float lit=clamp(.15+1.7*(lobes-shadow)+.45*f,0.,1.);
    float spread=.81+.37*max(0.,p.y)+surge*1.22;
    float edge=abs(p.x)/spread+.82*(1.-heightF);
    float density=(1.-smoothstep(1.12,1.46,edge))*smoothstep(-1.85,-.55,p.y);
    density*=smoothstep(0.,.16,min(v.x,1.-v.x))*(1.-smoothstep(.66,1.,v.y));
    float silver=lit*smoothstep(.35,.9,heightF)*(.21+.79*smoothstep(.2,1.2,edge));
    vec3 ash=mix(vec3(.028,.019,.034),vec3(.38,.36,.42),silver+.1*f);
    ash+=vec3(1.,.15,.018)*(.30+.58*heat)*exp(-length(p-vec2(0.,.64))*1.95)*(.14+lit*heightF);
    ash*=1.-surge*.52;
    ash+=vec3(.88,.072,.011)*surge*pow(heightF,3.)*exp(-abs(p.y-.12)*1.3);
    gl_FragColor=vec4(ash,density);
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(65,72),mat)
 mesh.position.set(0,12,-5)
 return mesh
}
function spirit(){
 const root=new T.Group(),geo=new T.PlaneGeometry(1,1,72,32)
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0}},side:T.DoubleSide,
  vertexShader:`uniform float clock;varying vec2 v;
   void main(){
    v=uv;float x=position.x*2.,a=abs(x),q=position.y;
    float y=pow(a,1.46)*sin(clock*2.7-2.2*a+q*1.8)*1.23+.25*cos(x*3.14);
    float z=-q*(.14+3.32*pow(1.-a,1.52))+.72*a*a;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(3.7*x,y,z,1.);
   }`,
  fragmentShader:`varying vec2 v;
   void main(){
    vec2 p=vec2(abs(v.x-.5)*2.,v.y);
    float edge=smoothstep(.37,.5,abs(p.y-.5))+smoothstep(.8,1.,p.x);
    float wave=sin(18.*p.x-7.*p.y+sin(p.y*6.));
    float dots=1.-smoothstep(.09,.24,length(fract(vec2(p.x*15.,p.y*9.+.28*wave))-.5));
    vec3 c=mix(vec3(.02,.13,.45),vec3(.12,.86,1.),.35+.24*wave+edge);
    gl_FragColor=vec4(c+vec3(.48,.85,1.)*dots,1.);
    #include <colorspace_fragment>
   }`
 })
 root.add(new T.Mesh(geo,mat))
 strand(root,0x72faff,[[0,.25,1],[0,.25,2],[.24,.34,3],[.05,.52,4.2]],.045,true)
 halo(root,0x339aff,8)
 return {root,mat}
}
export function scenery(scene:T.Scene){
 const animal=turtle(),ray=spirit()
 scene.add(animal.root,ray.root)
 const dock=new T.Group();scene.add(dock);
 for(const {x,z} of villageHuts){
  const hut=new T.Group()
  hut.position.set(x,1.35,z);dock.add(hut)
  const roof=new T.Mesh(new T.ConeGeometry(3.75,3.3,16),material(0xb47732))
  roof.position.y=3.63;hut.add(roof)
  const thatch=new T.BufferGeometry(),tufts:number[]=[],tones:number[]=[]
  for(let j=0;j<720;j++){
   const a=j*2.39996,v=(j%8)/8,k=.22+3.47*v,b=a+.085,h=5.23-v*3.18
   const fringe=.66+.14*Math.sin(j*27.81)
   tufts.push(k*Math.sin(a),h,k*Math.cos(a),(k+fringe)*Math.sin(a+.04),h-.76,(k+fringe)*Math.cos(a+.04),k*Math.sin(b),h,k*Math.cos(b))
   const c=new T.Color(j%3===0?0xb57435:0xf0b45c).multiplyScalar(.56+.29*Math.sin(j*.57))
   tones.push(c.r,c.g,c.b,c.r*.42,c.g*.42,c.b*.42,c.r,c.g,c.b)
  }
  thatch.setAttribute('position',new T.Float32BufferAttribute(tufts,3))
  thatch.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  thatch.computeVertexNormals()
  hut.add(new T.Mesh(thatch,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})))
  const floor=new T.Mesh(new T.CylinderGeometry(3,3,.28,16),material(0x834421))
  hut.add(floor)
  for(let j=0;j<9;j++){
   const a=j*Math.PI*2/9
   const post=new T.Mesh(new T.CylinderGeometry(.12,.17,5.6,8),material(0x6a391c))
   post.position.set(2.52*Math.cos(a),-.61,2.52*Math.sin(a));hut.add(post)
  }
  oval(hut,0xffd485,[0,1.2,0],[.46,.81,.46],true)
  halo(hut,0xff8a25,8).position.y=1.2
 }
 const drum=new T.Group();scene.add(drum);drum.position.set(drumStage.x,0,drumStage.z)
 // Floating stage and lashings keep the drum anchored in the cove.
 const timber=material(0x86522b)
 for(let i=0;i<13;i++){
  const plank=new T.Mesh(new T.BoxGeometry(4.6,.19,.33),timber)
  plank.position.set(drumStage.deckOffset,-.85,i*.34-2);drum.add(plank)
 }
 for(const side of [-1,1]){
  const log=oval(drum,0x65361e,[-.9,-1.08,side*1.53],[2.7,.26,.29])
  for(let i=0;i<3;i++)for(const end of [-1,1]){
   const band=new T.Mesh(new T.TorusGeometry(.275,.022,6,20),material(0xd5a164))
   band.rotation.y=Math.PI/2;band.position.copy(log.position);band.position.x+=end*(1.71+i*.07);drum.add(band)
  }
 }
 for(let j=0;j<18;j++){
  const a=j*Math.PI/9,b=a+Math.PI/18,c=a+Math.PI/9
  strand(drum,0xf3c281,[[.96*Math.sin(a),.56,.96*Math.cos(a)],[.794*Math.sin(b),-.62,.794*Math.cos(b)],[.96*Math.sin(c),.56,.96*Math.cos(c)]],.023)
 }
 const body=new T.Mesh(new T.CylinderGeometry(.95,.69,1.53,32),material(0x914228));drum.add(body)
 for(const y of [-.63,.56,.75]){
  const hoop=new T.Mesh(new T.CylinderGeometry(.99,.99,.1,36),material(0xffcf86));hoop.position.y=y;drum.add(hoop)
 }
 const cap=oval(drum,0xffce86,[0,.81,0],[.93,.06,.93])
 const jewels=shells.map(p=>{
  const group=new T.Group();group.position.set(p.x,0,p.z);scene.add(group)
  oval(group,0xd9ffff,[0,0,0],[.35,.35,.35],true)
  for(let i=0;i<9;i++){
   const a=(i-4)*.31
   oval(group,i%2?0xe59367:0xffcf91,[.32*Math.sin(a),-.37+.35*Math.cos(a),.18],[.11,.52,.11]).rotation.z=-a
  }
  halo(group,0x55ffff,3);return group
 })
 const glints=sites.map((site,i)=>{
  const g=new T.Group();scene.add(g);g.position.set(site.x,0,site.z)
  const color=i===6?0xff6633:0xffd47a
  halo(g,color,6)
  for(let j=0;j<9;j++)oval(g,color,[0,0,0],[.065,.09,.065],true)
  return g
 })
 const sparks=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(300*3),3)
 sparks.setAttribute('position',xyz)
 const embers=new T.Points(sparks,new T.PointsMaterial({color:0xff8535,size:.18,transparent:true,opacity:.87,depthWrite:false,blending:T.AdditiveBlending}))
 embers.frustumCulled=false;scene.add(embers)
 // A burst of incandescent cinders marks the reef from offshore.
 const eruption=new T.Group()
 eruption.position.set(-10,12,-624)
 scene.add(eruption)
 const flare=halo(eruption,0xff5315,40)
 const ash=smokeColumn()
 eruption.add(ash)
 const answer=new T.Group();scene.add(answer)
 halo(answer,0xffbd53,22)
 let freed=0
 return (t:number,dt:number,p:Point,ids:number[],done:number[],found:number[],task:number,progress:number,lead:Point,beat:number,fireHeat:number,reefScale:number,surge:number)=>{
  const released=done.includes(1)
  freed=released?freed+dt:0
  animal.root.visible=dist(p,sites[1])<110&&freed<12
  if(animal.root.visible)animal.animate(t,dt,freed,task===1?progress:0,p)
  else turtleWake.w=0
  ray.root.visible=ids.includes(5)
  const pass=1-T.MathUtils.smoothstep(Math.hypot(lead.x-p.x,lead.z-6-p.z),5,10)
  ray.root.position.set(lead.x,wave(lead.x,lead.z,t)+1.52+.5*Math.sin(t*2)-5*pass,lead.z-6)
  const next=rayPath[task===5?Math.min(rayPath.length-1,progress+1):1]
  const turn=Math.atan2(lead.x-next.x,lead.z-next.z)-ray.root.rotation.y
  ray.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*3)
  ray.mat.uniforms.clock.value=t
  dock.visible=drum.visible=dist(p,sites[3])<165
  drum.position.y=1.16+.36*wave(drumStage.x,drumStage.z,t)
  cap.scale.y=.06+.25*beat
  answer.visible=(done.includes(2)||task===2&&progress>=1)&&Math.sin(t*5)>.25
  answer.position.set(-6,4.9,-280+.32*Math.cos(t*.3))
  jewels.forEach((g,i)=>{
   g.visible=!found.includes(i)&&dist(p,shells[i])<100
   g.rotation.y=.9*t+i;g.position.y=wave(g.position.x,g.position.z,t)+1.2+.18*Math.sin(2*t+i)
  })
  glints.forEach((g,i)=>{
   g.visible=ids.includes(i)&&dist(p,sites[i])<140&&task!==i
   if(i===5){g.position.x=lead.x;g.position.z=lead.z}
   g.position.y=2.7+.34*Math.sin(t*1.9)
   for(let j=1;j<10;j++){
    const a=t*.83+j*2.4
    g.children[j].position.set(1.1*Math.cos(a),.94*Math.sin(j+t*1.7),1.1*Math.sin(a))
   }
  })
  eruption.position.set(reef.x,12,reef.z)
  eruption.visible=embers.visible=!done.includes(6)
  const pulse=Math.pow(.5+.5*Math.sin(t*.93),8)
  flare.scale.setScalar(.55+.55*fireHeat)
  flare.position.set(0,-9,-2)
  ash.scale.setScalar(reefScale)
  ash.position.set(0,24*reefScale-12,-6*reefScale)
  ash.material.uniforms.time.value=t
  ash.material.uniforms.heat.value=fireHeat
  ash.material.uniforms.surge.value=surge
  embers.material.size=.18+.31*pulse
  if(embers.visible){
   for(let i=0;i<xyz.count;i++){
    const h=(t*(1+i%4*.38)+i*1.71)%29
    const spread=4+.36*h
    xyz.setXYZ(i,reef.x+Math.sin(i*17)*spread+Math.sin(h+i),h*(1+.72*pulse),reef.z+Math.sin(i*57)*7+.23*h)
   }
   xyz.needsUpdate=true
  }
 }
}
