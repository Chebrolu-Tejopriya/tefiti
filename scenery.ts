import * as T from 'three'
import {wave} from './ocean'
import {dist,drumStage,villageHuts,type Point} from './helm'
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
function turtle(){
 const root=new T.Group(),net=new T.Group(),head=new T.Group(),fins:T.Group[]=[]
 root.add(net,head);head.position.set(0,.17,-1)
 oval(root,0xe5bd74,[0,0,0],[.95,.38,1.2])
 oval(root,0x38593b,[0,.12,0],[.94,.51,1.18])
 for(let i=0;i<12;i++){
  const a=i*2.399,r=Math.sqrt(i/13)
  const plate=oval(root,i%2?0x898042:0x627541,[.78*r*Math.cos(a),.15+.49*Math.sqrt(1-r*r),1.02*r*Math.sin(a)],[.29,.054,.34])
  plate.rotation.set(.54*r*Math.sin(a),0,-.55*r*Math.cos(a))
 }
 oval(head,0x629765,[0,.11,-.24],[.39,.32,.46])
 oval(head,0xe5ce83,[0,-.02,-.33],[.345,.19,.39])
 for(const s of [-1,1]){
  oval(head,0x261f1a,[s*.29,.2,-.48],[.091,.105,.098])
  oval(head,0xffffff,[s*.321,.242,-.56],[.026,.026,.026],true)
  oval(head,0x273e31,[s*.092,.16,-.68],[.023,.022,.024])
  const fin=new T.Group()
  fin.position.set(s*.63,.02,-.46);root.add(fin);fins.push(fin)
  oval(fin,0x448575,[s*.56,0,-.08],[.81,.105,.26]).rotation.y=.43*s
  oval(root,0x498176,[s*.57,.02,.93],[.25,.09,.47]).rotation.y=s*.3
  for(let i=0;i<3;i++){
   const a=i*.42-.43
   strand(net,0xe84a28,[[-1.37,.02,a+s*.56],[-.64,.55,a+s*.25],[0,.78,a],[.65,.58,a-s*.25],[1.35,.05,a-s*.56]],.028)
  }
 }
 return {root,animate(t:number,freed:number,progress:number){
  fins.forEach((fin,i)=>fin.rotation.z=(i?1:-1)*(.15+.39*Math.sin(t*(freed?4:2))))
  head.rotation.y=.31*Math.sin(1.8*t);head.rotation.x=.24+.16*Math.sin(2.7*t)
  net.children.forEach((m,i)=>m.visible=i%3>=progress&&!freed)
  root.rotation.y=-2.57+.2*Math.sin(t)
  root.rotation.x=.08*Math.sin(t*2)-.3*Math.min(1,freed)
 }}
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
 const answer=new T.Group();scene.add(answer)
 halo(answer,0xffbd53,22)
 let freed=0
 return (t:number,dt:number,p:Point,ids:number[],done:number[],found:number[],task:number,progress:number,lead:Point,beat:number)=>{
  const released=done.includes(1)
  freed=released?freed+dt:0
  const f=Math.min(freed,12)
  const x=114+f*1.4,z=-161-f*2
  animal.root.visible=dist(p,sites[1])<110&&f<12
  // Once released the turtle can dive under a crossing hull.
  const dive=Math.min(1,f)*(1-T.MathUtils.smoothstep(Math.hypot(x-p.x,z-p.z),5,8))
  animal.root.position.set(x,wave(x,z,t)+.24-.09*f*f-2.8*dive,z)
  animal.animate(t,freed,task===1?progress:0)
  ray.root.visible=ids.includes(5)
  const pass=1-T.MathUtils.smoothstep(Math.hypot(lead.x-p.x,lead.z-6-p.z),5,10)
  ray.root.position.set(lead.x,wave(lead.x,lead.z,t)+1.52+.5*Math.sin(t*2)-5*pass,lead.z-6)
  const next=rayPath[Math.min(rayPath.length-1,progress+1)]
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
  eruption.visible=embers.visible=!done.includes(6)
  const pulse=Math.pow(.5+.5*Math.sin(t*.93),8)
  flare.scale.setScalar(.56+.69*pulse)
  embers.material.size=.18+.31*pulse
  if(embers.visible){
   for(let i=0;i<xyz.count;i++){
    const h=(t*(1+i%4*.38)+i*1.71)%29
    const spread=4+.36*h
    xyz.setXYZ(i,-10+Math.sin(i*17)*spread+Math.sin(h+i),h*(1+.72*pulse),-624+Math.sin(i*57)*7+.23*h)
   }
   xyz.needsUpdate=true
  }
 }
}
