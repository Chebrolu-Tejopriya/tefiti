import {flotilla} from './flotilla'
import * as T from 'three'
import {batch,surface} from './sculpt'
import {wave,noise,time,vortex,blockade} from './ocean'
import {sites} from './story'
import type {Adventure} from './adventure'
import {patrol,type Helm} from './helm'

type P=[number,number,number]
const V=T.Vector3,pi=Math.PI, gold=0xffbd4a,ink=0x23152b,ivory=0xffedc4
function piece(g:T.Group,c:number,geo:T.BufferGeometry){
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:c}))
 g.add(m);return m
}
function oval(g:T.Group,c:number,p:P,r:P){
 return piece(g,c,new T.SphereGeometry(1,18,12).scale(...r).translate(...p))
}
function arc(g:T.Group,c:number,r:number,...p:P[]){
 return piece(g,c,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new V(...a))),24,r,8))
}
const ease=T.MathUtils.smootherstep
function joint(parent:T.Group,...p:P){
 const g=new T.Group();parent.add(g);g.position.set(...p);return g
}
// Elliptic sections along the length of a limb, feather or claw.
function taper(g:T.Group,color:number,length:number,width:number,depth:number,bow:number,hook=0){
 return piece(g,color,surface(24,22,(a,u)=>{
  const r=Math.sin(pi*u)**.58*(1.32-.92*u)
  return new V(Math.cos(a)*width*r+bow*u*u,length*u,Math.sin(a)*depth*r+hook*u*u)
 }))
}
function enamel(g:T.Group,husk=false){
 batch(g)
 const mat=(g.children.at(-1) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material
 mat.roughness=husk?.59:.28
 const base=mat.onBeforeCompile.bind(mat)
 mat.customProgramCacheKey=()=>husk?'husk':'lapis'
 mat.onBeforeCompile=(s,r)=>{
  base(s,r)
  s.vertexShader='varying vec3 pigmentCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npigmentCoord=position;')
  s.fragmentShader=noise+'varying vec3 pigmentCoord;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=pigmentCoord;
   vec2 q=vec2(p.x+p.z*.63,p.y+p.z*.2);
   float fleck=fb(q*9.);
   float fade=1.-smoothstep(.015,.095,length(fwidth(q)));
   ${husk?`
    float thread=fb(q*vec2(127.,9.)+fleck*1.7);
    outgoingLight*=1.+(.5*fleck+.54*thread-.52)*(.42+.58*fade);
   `:`
    float shell=fb(q*1.8+fleck*.38);
    outgoingLight*=.66+.65*shell+.24*(fleck-.5)*fade;
    outgoingLight+=vec3(.025,.18,.26)*rim*(.52+.9*shell);
    outgoingLight+=vec3(.57,.81,.85)*smoothstep(.71,.87,fleck)*fade;
   `}
   #include <opaque_fragment>
  `)
 }
}
function expression(parent:T.Group,s:number,x:number,y:number,z:number,size:number){
 const pivot=joint(parent,s*x,y,z)
 pivot.scale.setScalar(size)
 const eye=joint(pivot,0,0,0),iris=joint(eye,0,0,.79),brow=joint(pivot,0,.78,.81)
 // Rounded lids sweep across the eyeball without flattening the pupil.
 const lids=[-1,1].map(k=>{
  const lid=joint(eye,0,0,0)
  piece(lid,size>.5?0x154255:0x44212a,surface(32,14,(a,u)=>{
   const lat=u*pi*.5
   return new V(1.13*Math.cos(a)*Math.cos(lat),k*1.23*Math.sin(lat),1.27*Math.sin(a)*Math.cos(lat))
  }))
  batch(lid);return lid
 })
 oval(eye,0x30162c,[0,0,-.14],[1.12,1.15,.92])
 oval(eye,ivory,[0,0,0],[1,1.04,.9])
 oval(iris,0x462030,[0,0,0],[.65,.72,.24])
 oval(iris,0xf99529,[0,0,.11],[.56,.61,.19])
 oval(iris,0x100f23,[0,.06,.24],[.41,.5,.13])
 oval(iris,0xffffff,[-.19,.32,.34],[.15,.16,.053])
 oval(iris,0xa4ebff,[.21,-.13,.37],[.063,.064,.027])
 arc(brow,0x33132e,.2,[-s*.88,-.2,.14],[s*.08,.1,.27],[s*.87,.03,-.19])
 for(const part of [eye,iris,brow])batch(part)
 return (t:number,look:number,threat:number,surprise:number)=>{
  const blink=Math.pow(Math.max(0,Math.cos(t*1.74+.81)),102)
  const opening=(1-blink)*(1.18-.37*threat+.17*surprise)
  lids[0].rotation.x=opening+.07*(1-blink)
  lids[1].rotation.x=-opening
  iris.position.x=.24*look-s*.12
  iris.position.y=-.12+.08*Math.sin(t*2.6)+.19*surprise
  brow.position.y=.87-.32*threat+.37*surprise+.08*Math.sin(t*2+s)
  brow.rotation.z=s*(.48*threat-.16*surprise)
 }
}
type Duty='jumper'|'lookout'|'caller'|'runner'|'deckhand'
function raider(variant:number,duty:Duty='jumper'){
 const g=new T.Group(),body=joint(g,0,0,0),crest=joint(body,0,.77,0)
 const paint=[0xe94323,0x078b8f,0xf39524][variant%3]
 const eyes:ReturnType<typeof expression>[]=[],arms:T.Group[]=[],wrists:T.Group[]=[],feet:T.Group[]=[]
 oval(body,0x623123,[0,0,0],[.92,.96,.83])
 // Broken lengths of coir give the husk a shaggy edge against the sky.
 for(let j=0;j<178;j++){
  const a=j*2.39996,x=Math.cos(a),z=Math.sin(a)
  const top=.38+.48*Math.sin(32*j)
  const len=.46+.29*Math.sin(14.2*j)**2
  const tuft=piece(body,[0x482321,0x8c4622,0x653320,0xaf6732][j%4],surface(4,6,(u,v)=>{
   const y=top-v*len,r=Math.sqrt(Math.max(.045,1-y*y))+.082*v*v
   const f=.026*(1-v*.93),bend=.049*v*Math.sin(j+v*3)
   return new V(.923*x*r+f*Math.cos(u)+bend*z,y,.837*z*r+f*Math.sin(u)-bend*x)
  }))
  tuft.rotation.y=.02*Math.sin(j)
 }
 oval(body,0xd7a05c,[0,.03,.57],[.86,.78,.29])
 oval(body,paint,[0,.03,.61],[.81,.75,.29])
 oval(body,ink,[0,.05,.69],[.71,.6,.25])
 const jaw=joint(body,0,-.28,.924)
 oval(jaw,0x8c1d30,[0,0,0],[.4,.18,.055])
 for(let j=-2;j<=2;j++)oval(jaw,ivory,[j*.133,.072+.009*j*j,.045],[.059,.079,.025])
 batch(jaw)
 for(const s of [-1,1]){
  eyes.push(expression(body,s,.306,.129,.918,.242))
  for(let i=0;i<5;i++){
   const a=.32+i*.43
   oval(body,ivory,[s*.726*Math.sin(a),.67*Math.cos(a),.786],[.038,.04,.043])
  }
  const arm=joint(body,.79*s,-.08,0)
  arc(arm,0x572a20,.12,[0,0,0],[.19*s,-.07,.03],[.31*s,-.24,.08])
  oval(arm,0x68341f,[.31*s,-.24,.08],[.134,.141,.145])
  const wrist=joint(arm,.31*s,-.24,.08)
  arc(wrist,0x804025,.125,[0,0,0],[.04*s,-.16,.17],[.035*s,-.27,.33])
  oval(wrist,paint,[.04*s,-.17,.2],[.172,.128,.163])
  for(const k of [-1,1])oval(wrist,0xebbd65,[.04*s,-.17+.065*k,.2-.068*k],[.165,.084,.105])
  oval(wrist,0x98522f,[s*.04,-.29,.37],[.204,.186,.18])
  for(let j=-1;j<=1;j++)oval(wrist,0xc7834b,[s*.04+j*.096,-.295,.508],[.065,.1,.079])
  if(duty==='caller'&&s===1){
   // The little dyed signal cloth stays clear of the mask when raised.
   arc(wrist,0x593427,.036,[.04,-.08,.36],[.18,-.54,.37],[.46,-1.26,.37])
   for(let j=0;j<3;j++){
    const ribbon=taper(wrist,j===1?0xffda76:0xb53111,.86,.152,.046,.19,.07)
    ribbon.position.set(.45-.073*j,-1.23+.18*j,.36)
    ribbon.rotation.z=1.47+j*.14
   }
  }
  batch(wrist);wrists.push(wrist);batch(arm);arms.push(arm)
  const foot=joint(g,s*.36,-.74,0)
  oval(foot,0x673525,[0,-.12,.06],[.25,.23,.29])
  for(let j=-1;j<=1;j++)oval(foot,0xb46a37,[.12*j,-.18,.29],[.084,.096,.11])
  batch(foot);feet.push(foot)
 }
 if(duty==='lookout'){
  for(let j=0;j<6;j++){
   const shell=oval(crest,j%2?0xb87d50:0xffdc93,[0,0,0],[.16,.2,.24])
   shell.position.set(.32*Math.cos(j*1.18),.112*j,.29*Math.sin(j*1.18))
  }
  oval(crest,0x815030,[0,.04,0],[.77,.108,.75])
 }else if(variant===1){
  for(let j=-2;j<=2;j++){
   const fin=taper(crest,j%2?0x28775a:0x71ad48,.72,.26,.27,.09)
   fin.position.x=.18*j;fin.rotation.z=-j*.52
  }
  oval(crest,gold,[0,.02,.28],[.65,.071,.43])
 }else if(variant===2){
  oval(crest,0xdfaa55,[0,.02,0],[1,.13,.9])
  taper(crest,0xc27d3b,.67,.7,.7,.18)
  arc(crest,0xb32c1a,.052,[-.55,.13,.14],[0,.13,.55],[.55,.13,.14])
 }else for(let j=-3;j<=3;j++){
  const h=(1.18-.18*Math.abs(j))*(1-.1*variant)
  const plume=joint(crest,.075*j,0,0)
  plume.rotation.z=-j*.39;plume.rotation.x=-.34
  taper(plume,j%2?0x17bbaa:paint,h,.19,.086,.09,-.18)
  arc(plume,ivory,.013,[0,0,.04],[.02,h*.5,.034],[.07,h*.87,-.09])
  for(let k=1;k<=4;k++)for(const s of [-1,1]){
   const u=.12*k
   arc(plume,gold,.012,[.09*u*u,h*u,.05],[s*.068,h*(u+.058),.037],[s*.128,h*(u+.13),-.01])
  }
  // Bake the local plume transform into the shared crest.
  for(const child of [...plume.children]){
   const m=child as T.Mesh
   plume.updateMatrix();m.geometry.applyMatrix4(plume.matrix);crest.add(m)
  }
  crest.remove(plume)
 }
 enamel(crest,true);enamel(body,true)
 return {g,animate(t:number,attack:number,look:number,signal=0,brace=0,stride=0,reaction=0,tilt=0){
  const windup=ease(attack,0,.17)-ease(attack,.17,.31)
  const leap=ease(attack,.17,.35)-ease(attack,.83,1)
  const scan=duty==='lookout'?(.5+.5*Math.sin(t*1.8))**2:0
  const call=duty==='caller'?signal:0
  const bend=.21*windup+.18*brace+.09*scan
  const step=Math.sin(t*8.6)*stride
  const breath=.023*Math.sin(3.1*t)
  body.scale.set(1+bend*.42,1+breath-bend+.085*leap,1)
  body.position.set(.075*step,breath-bend*.77+.054*Math.abs(step),.119*brace)
  body.rotation.set(.29*windup-.2*leap+.23*brace-.25*reaction,.32*look+.14*step,-tilt-.16*step-.17*look*signal)
  crest.rotation.x=-.11+.081*Math.sin(t*5)-.67*leap+.18*brace
  crest.rotation.z=.076*Math.sin(t*4.7)+.13*step
  jaw.scale.y=.49+.14*Math.sin(t*5)+.84*leap+call*(.78+.26*Math.sin(t*19))+.46*reaction
  eyes.forEach(fn=>fn(t,look,.51+.4*windup+.38*brace,.58*leap+.52*reaction))
  arms.forEach((arm,i)=>{
   const sign=2*i-1
   const salute=i===0?scan:0
   const wave=i===1?call*(1.84+.39*Math.sin(t*12)):0
   const point=sign*look>0&&duty!=='caller'?signal:0
   arm.rotation.z=sign*(.04+.11*Math.sin(3*t+i)+1.25*leap-.41*windup+wave+.77*point+1.46*salute+.8*reaction)
   arm.rotation.x=-leap*.84-.67*brace+.69*step*sign-.37*point
   wrists[i].rotation.x=.14*Math.cos(t*3.4+i)+1.41*salute+.31*leap-.36*brace
   wrists[i].rotation.z=sign*(.43*point+.38*reaction+1.04*salute)
   feet[i].rotation.x=sign*(leap*.94-step*.45)
   feet[i].position.y=-.74+.19*Math.max(0,sign*step)
   feet[i].position.z=.19*stride*sign*Math.cos(t*8.6)
  })
 }}
}
function reefCrab(){
 const g=new T.Group(),shell=joint(g,0,0,0),hook=joint(g,0,0,0)
 const legs:T.Group[]=[],arms:T.Group[]=[],claws:T.Group[]=[],eyes:ReturnType<typeof expression>[]=[]
 // A scalloped carapace with concentric bands, pearl studs and a ventral plate.
 piece(shell,0x302568,surface(96,42,(a,u)=>{
  const k=Math.sin(u*pi)**.61*(1+.034*Math.sin(13*a))
  return new V(4.24*k*Math.sin(a),.24+4.67*u,3.36*k*Math.cos(a))
 }))
 oval(shell,0x095265,[0,1.97,.39],[3.88,1.96,3.4])
 oval(shell,0x138fa0,[0,2.06,.76],[3.55,1.62,3.2])
 for(let i=0;i<3;i++){
  const y=3.08+i*.32
  const r=1-.075*i
  arc(shell,i===1?0x09b9b8:gold,.08, ...Array.from({length:19},(_,k):P=>{
   const a=(k-9)*.163
   return [4.2*r*Math.sin(a),y+.17*Math.cos(a*6),3.58*r*Math.cos(a)]
  }))
 }
 for(let j=0;j<76;j++){
  const a=j*2.4,r=.94*Math.sqrt(j/76),size=.07+.19*Math.sin(j*41)**4
  const y=2.57+2.32*Math.sqrt(1-r**3.26)
  oval(shell,[0x74fadb,gold,ivory,0x009b99][j%4],[4.05*r*Math.cos(a),y,3.31*r*Math.sin(a)],[size,size*1.22,size])
 }
 const mouth=joint(shell,0,1.9,3.92)
 oval(mouth,ink,[0,0,0],[1.13,.38,.14])
 oval(mouth,0xe65260,[0,-.18,.102],[.64,.15,.058])
 for(let j=-3;j<=3;j++)oval(mouth,ivory,[j*.238,.19-.007*j*j,.124],[.118,.106,.063])
 batch(mouth)
 for(const s of [-1,1]){
  for(let j=-1;j<=1;j++){
   const l=joint(g,s*2.43,1.4,j*1.7)
   const knee:P=[s*(3.4-.52*j*j),1.81,j*2.24]
   arc(l,0x72234e,.29,[0,0,0],[knee[0]*.58,1.26,j*1.33],knee)
   oval(l,0xe5494a,knee,[.51,.51,.51])
   oval(l,gold,[knee[0],2.16,knee[2]],[.36,.22,.35])
   const shin=taper(l,0xab2350,4.84,.49,.42,.49*s,j*.6)
   shin.position.set(...knee);shin.rotation.z=pi-s*.38
   enamel(l);legs.push(l)
   const spine=taper(shell,0x8051ba,1.42,.44,.45,.16*s)
   spine.position.set(s*(2.96-j*.46),3.21,j*1.42);spine.rotation.z=-s*.78
  }
  for(let i=0;i<8;i++){
   const a=.32+i*.13
   oval(shell,i%2?0x7cf6dd:gold,[s*3.43*Math.sin(a),2.32+.29*Math.sin(i*.69),.76+3.13*Math.cos(a)],[.12,.098,.14])
  }
  arc(shell,0x11425d,.29,[s*1.37,2.9,2.5],[s*1.75,4.15,2.69],[s*1.51,4.86,2.87])
  eyes.push(expression(shell,s,1.49,4.92,2.98,.858))
  const arm=joint(g,s*2.6,1.65,1.82)
  arc(arm,0x7f2952,.53,[0,0,0],[s*2.69,.44,1],[s*2.54,1.47,3.21])
  oval(arm,0xb52343,[s*2.68,.43,1],[.77,.77,.72])
  const palm=joint(arm,s*2.54,1.47,3.21)
  palm.rotation.y=-s*.55
  oval(palm,0xd53333,[0,0,0],[1.44,1.46,1.31])
  for(let i=-3;i<=3;i++){
   const a=i*.39
   oval(palm,i%2?0xff9340:gold,[1.31*Math.sin(a),1.35*Math.cos(a),.43],[.149,.16,.16])
  }
  for(const k of [-1,1]){
   const claw=joint(palm,0,k*.48,.49)
   const tip=taper(claw,k===1?0xff6731:0xf48643,2.82,.67,.63,-s*.28,k*.95)
   tip.rotation.x=pi/2-k*.39
   for(let i=0;i<4;i++)oval(claw,ivory,[-s*.11,-k*.095,.84+i*.36],[.135,.215,.147])
   enamel(claw);claws.push(claw)
  }
  enamel(palm);enamel(arm);arms.push(arm)
 }
 enamel(shell)
 arc(hook,gold,.16,[0,1.1,0],[0,-.51,0],[.51,-.84,0],[.96,-.43,0],[.84,0,0])
 oval(hook,ivory,[0,1.1,0],[.33,.33,.32]);enamel(hook)
 return {g,hook,animate(t:number,phase:number,side:number,lift:number,lane:number,defeated:boolean){
  const load=ease(phase,.12,.6)-ease(phase,.62,.85)
  const strike=ease(phase,.59,.82)-ease(phase,.84,1)
  const gasp=defeated?1:lift
  shell.position.y=.12*Math.sin(t*2)+lift*.68-.42*load
  shell.rotation.z=side*(load*.09-strike*.088)
  shell.rotation.y=lane*.14
  mouth.scale.y=.45+.19*Math.cos(5*t)+.8*gasp+.65*strike
  eyes.forEach(fn=>fn(t,lane*.8+side*.3,load+.28,gasp))
  legs.forEach((l,i)=>{
   l.rotation.x=.16*Math.sin(t*2.8+i*2)
   l.rotation.z=(i<3?-1:1)*(.075*Math.cos(t*2+i*2)+.17*load)
  })
  arms.forEach((a,i)=>{
   const s=i*2-1,ready=side===s?load:0,hit=side===s?strike:0
   a.position.z=1.82-ready*.78+4.9*hit
   a.rotation.y=-s*(.34*hit-.12*ready+.14*gasp)
   a.rotation.x=.13*Math.cos(t*3+i)-.39*ready+.26*hit+.25*gasp
   for(let j=0;j<2;j++)claws[i*2+j].rotation.x=(1-j*2)*(.12+.09*Math.cos(t*4+i)+.49*ready-.12*hit)
  })
 }}
}
export function encounters(scene:T.Scene){
 const fleet=new T.Group(),leader=raider(0),mask=leader.g,crab=reefCrab(),storm=new T.Group()
 const {ships,move}=flotilla(fleet)
 // Lookouts, deck runners and signalers face the player from different elevations.
 const posts=[
  [0,-1.47,2.61,3.28,.82],[0,.24,2.61,3.39,.65],
  [1,-1.44,12.95,1.24,.69],[1,-4.98,8.38,1.87,.8],[1,.15,8.38,1.88,.77],
  [1,4.5,10.25,-.17,.76],[1,-1.61,6.6,4.16,.63],[1,1.83,6.6,4.16,.66],
  [1,-4.4,3.32,4.63,.67],[1,-.8,3.32,4.46,.92],[1,2.24,3.32,4.69,.77],
  [2,1.51,2.61,3.32,.83],[2,-.15,2.61,3.4,.69],[2,.8,5.91,.61,.64]
 ]
 const crew=posts.map(([i,x,y,z,size],j)=>{
  const duty:Duty=[2,13].includes(j)?'lookout':[0,3,5,11].includes(j)?'caller':[6,7,9].includes(j)?'runner':'deckhand'
  const actor=raider(1+j%2,duty)
  actor.g.position.set(x,y+size,z)
  actor.g.scale.setScalar(size)
  ships[i].add(actor.g)
  return actor
 })
 const launch=new V(),landing=new V()
 let reaction=0,previousPhase=0
 fleet.add(mask)
 const ring=new T.Mesh(new T.RingGeometry(2.42,2.65,72),new T.MeshBasicMaterial({
  color:0xff993a,side:T.DoubleSide,transparent:true,depthWrite:false
 }))
 const ringPoints=ring.geometry.attributes.position
 const ringBase=ringPoints.clone()
 ring.frustumCulled=false
 const burst=new T.Group()
 const foam=new T.SphereGeometry(1,8,6)
 const spray=new T.MeshBasicMaterial({color:0xcfffff})
 for(let i=0;i<24;i++)burst.add(new T.Mesh(foam,spray))
 scene.add(ring,burst)
 const pool=new T.Group()
 for(let j=0;j<4;j++){
  const ring=new T.Mesh(new T.TorusGeometry(8+j*.55,.038,7,90,2.13),new T.MeshBasicMaterial({color:j%2?0x60ecdf:0x1cbbd6,transparent:true,opacity:.65}))
  ring.rotation.x=pi/2;ring.position.y=.06+j*.025;pool.add(ring)
 }
 crab.g.add(pool)
 // Helical spray wrapped around a bending funnel, widening into the cloud base.
 for(let j=0;j<4;j++){
  const geo=surface(64,76,(a,u)=>{
   const r=(.89+12*u*u+3*Math.exp(-22*u))*(1+.13*j+.092*Math.sin(a*5+u*46+j)+.064*Math.sin(a*11+u*59))
   return new V(r*Math.sin(a),u*32-1,r*Math.cos(a))
  })
  const cloud=new T.Mesh(geo,new T.MeshBasicMaterial({color:[0x20364d,0x476587,0x90b3ce,0xe2f7ff][j],transparent:true,opacity:[.88,.44,.22,.09][j],depthWrite:false,side:T.DoubleSide}))
  cloud.material.onBeforeCompile=s=>{
   s.uniforms.clock=time
   s.vertexShader='varying vec3 windPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwindPos=position;')
   s.fragmentShader=noise+'varying vec3 windPos;uniform float clock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=windPos;
    float a=atan(p.z,p.x)+.42*p.y;
    vec2 curl=vec2(sin(a),cos(a));
    float turbulence=fb(2.3*curl+vec2(p.y*.5-clock*2.,1.7*p.y-clock*3.));
    float whorl=fb(curl*4.+vec2(p.y*1.4,p.y*3.8-6.*clock)+turbulence*3.);
    float spray=smoothstep(.36,.78,.64*turbulence+.36*whorl);
    outgoingLight=mix(vec3(.011,.028,.061),vec3(.44,.61,.74),spray);
    outgoingLight+=vec3(.31,.44,.51)*(1.-smoothstep(0.,3.,p.y))*whorl;
    diffuseColor.a*=.22+.93*spray;
    #include <opaque_fragment>
   `)
  }
  storm.add(cloud)
 }
 for(let j=0;j<44;j++){
  const u=j/44,r=1.62+14*u*u+4*Math.exp(-u*18)
  const band=new T.Mesh(new T.TorusGeometry(r,.05+.09*(j%3),6,44,2.5+j%4),new T.MeshBasicMaterial({color:j%3?0xc1dfef:0x718ebc,transparent:true,opacity:.14,depthWrite:false}))
  band.position.y=u*32;band.rotation.x=pi/2+.13;storm.add(band)
 }
 const clash=new T.Group()
 for(let i=0;i<36;i++)clash.add(new T.Mesh(new T.SphereGeometry(1,12,10),new T.MeshBasicMaterial({color:i%2?0xff782c:0x6efaff})))
 scene.add(fleet,crab.g,storm,clash)
 let lane=0
 return (game:Adventure,helm:Helm,boat:T.Group,t:number,dt:number,playing:boolean)=>{
  const id=playing?(game.active[0]??-1):-1
  const active=game.task===id&&game.scene
  vortex.value.z=0
  blockade[0].w=0
  clash.visible=active&&id===6&&(game.phase==='play'||game.pulse>0)
  if(clash.visible)clash.children.forEach((o,i)=>{
   const f=game.timer%game.period/game.period
   const u=Math.max(0,f-i*.006)
   const x=game.companion?9:helm.x,z=game.companion?-609:helm.z
   const v=i%2?u:1-Math.max(0,1-game.pulse-i*.008)
   o.visible=i%2?game.pulse<=0:game.pulse>0
   o.position.set(-8+(x+8)*v,9-(game.companion?5:6)*v+Math.sin(v*pi)*5+Math.sin(i+t)*.4,-624+(z+624)*v)
   o.scale.setScalar((1-i/38)*(.7+game.beat*.48))
  })
  fleet.visible=playing
  crab.g.visible=id===9;storm.visible=id===10
  ring.visible=burst.visible=false
  // The free-sail leap uses world coordinates, independent of the story lanes.
  if(playing&&!(active&&id===8)){
   fleet.position.set(patrol.x,wave(patrol.x,patrol.z,t)*.48,patrol.z)
   const raid=helm.raid
   const aim=game.scene?null:raid.target
   const winding=aim&&!raid.airborne
   move(t,winding?raid.ship-1:0,0,0)
   mask.visible=!!aim
   if(aim){
    const u=raid.progress,after=1-raid.impact/.65
    const ship=ships[raid.ship]
    launch.set(0,raid.ship===1?5.3:3.65,4.4).applyQuaternion(ship.quaternion).add(ship.position)
    landing.set(aim.x-patrol.x,wave(aim.x,aim.z,t)-fleet.position.y,aim.z-patrol.z)
    const strike=raid.impact>0&&raid.landed
    if(strike)landing.y=boat.position.y-fleet.position.y+.86
    mask.position.copy(launch).lerp(landing,u)
    mask.position.y+=Math.sin(pi*u)*4.35+.63*u
    mask.rotation.set(-.43*Math.sin(2*pi*u),Math.atan2(landing.x-launch.x,landing.z-launch.z),.13*Math.sin(t*7))
    mask.scale.setScalar(.93)
    leader.animate(t,.17*Math.min(raid.elapsed/raid.warning,1)+.83*u,0)
    ring.visible=raid.impact===0
    if(ring.visible){
     ring.material.color.setHex(winding?0xffcf49:0xff4b1e)
     ring.material.opacity=.8+.2*Math.sin(t*15)
     for(let i=0;i<ringPoints.count;i++){
      const x=aim.x+ringBase.getX(i),z=aim.z+ringBase.getY(i)
      ringPoints.setXYZ(i,x,wave(x,z,t)+.17,z)
     }
     ringPoints.needsUpdate=true
    }else{
     mask.position.y+=after*(strike?1.3:-2)-after*after*3.6
     mask.position.x+=after*2.7
     mask.rotation.z+=after*4
     if(strike)boat.rotation.z+=.14*Math.sin(after*2*pi)*(1-after)
     burst.visible=true
     burst.position.set(aim.x,wave(aim.x,aim.z,t),aim.z)
     burst.children.forEach((drop,i)=>{
      const a=i*2.4,r=.36+after*(1.4+i%4*.42)
      drop.position.set(r*Math.cos(a),after*(6+i%5)-10*after*after,r*Math.sin(a))
      drop.scale.set(.085,.26,.085).multiplyScalar(1-after)
     })
    }
   }
   reaction=previousPhase=0
   if(Math.hypot(helm.x-patrol.x,helm.z-patrol.z)<145){
    crew.forEach((actor,i)=>{
     const ship=ships[posts[i][0]]
     const look=.55*Math.sin(t*.78+i)
     actor.g.rotation.y=look*.44
     const signal=winding&&posts[i][0]===raid.ship?1:0
     actor.animate(t+i*1.67,0,look,signal,.7*signal,0,raid.impact,ship.rotation.z)
    })
   }
  }
  if(id<8||!active)lane=0
  if(id<8||id===8&&!active)return
  const center=active?helm:sites[id],g=id===8?fleet:id===9?crab.g:storm
  const z=center.z-(id===10?22:14)
  g.position.set(center.x,wave(center.x,z,t)*.48,z)
  if(id===9)vortex.value.set(center.x,z,active?1:0)
  const phase=game.trial?game.timer/game.interval:0
  const side=active?1-game.cue:1
  if(active){
   lane=T.MathUtils.damp(lane,game.trial?game.lane:0,7,dt)
   boat.position.x+=lane*3.4
   boat.rotation.z-=lane*.18
  }
  if(id===8){
   mask.rotation.x=0
   const departing=game.phase==='after'
   move(t,side,phase,departing?ease(game.timer,0,2.2):0)
   mask.visible=!departing
   // The lookout cues first, then the signal cloth, then the launch.
   const flight=ease(phase,.25,.99)
   if(game.trial&&previousPhase>phase)reaction=1
   if(!game.trial)reaction=0
   previousPhase=phase
   reaction=Math.max(0,reaction-dt*1.75)
   crew.forEach((actor,i)=>{
    const [ship,x,y,z,size]=posts[i]
    const onSide=ship-1===side
    const delay=[2,13].includes(i)?0:onSide?.062:.125
    const callTime=phase-delay
    const signal=ease(callTime,0,.09)*(1-ease(callTime,.24,.49))
    const brace=ease(phase,.15,.3)*(1-ease(phase,.34,.59))*(onSide?1:.36)
    const run=[6,7,9].includes(i)
    const stride=run?Math.sin(t*1.46+i)*.93:0
    const look=game.trial?side*(.81-1.34*flight):.71*Math.sin(t*1.24+i)
    const recoil=Math.sin(pi*reaction)*(.68+.32*Math.sin(i*4))
    actor.g.position.set(x+(run?.58*Math.cos(t*1.46+i):0),y+size+.27*recoil,z)
    actor.g.rotation.y=(1-ship)*.16+.24*look+.28*stride
    actor.animate(t+i*1.67,0,look,signal*(onSide||ship===1?1:.07),brace,stride,recoil,ships[ship].rotation.z)
   })
   leader.animate(t,phase,lane)
   const ship=ships[side+1]
   launch.set(-side*2.14,3.82,3.34).applyQuaternion(ship.quaternion).add(ship.position)
   landing.set(0,1.25,14)
   mask.position.copy(launch).lerp(landing,flight)
   mask.position.y+=4.25*Math.sin(pi*flight)
   mask.rotation.x=-.42*Math.sin(2*pi*flight)
   mask.rotation.z=.19*Math.sin(t*5);mask.rotation.y=-side*(.58-.72*flight)
   mask.scale.setScalar(1.08+.24*flight)
  }else if(id===9){
   pool.children.forEach((r,i)=>r.rotation.z=t*(.7+i*.09)+i*2.4)
   const lift=game.phase==='after'?1:game.cue===1?T.MathUtils.smoothstep(phase,.2,.42):0
   crab.animate(t,phase,side,lift,lane,game.phase==='after')
   crab.hook.position.set(-.42,.48+lift*4+.18*Math.sin(t*3),4.5)
   if(game.phase==='after'){
    const u=T.MathUtils.smootherstep(game.timer,0,1.35)
    crab.hook.position.lerp(new V(-.3,1.3,14.8),u)
    crab.hook.position.y+=3*Math.sin(u*pi)
    crab.hook.scale.setScalar(1-.74*u)
   }else crab.hook.scale.setScalar(1)
   crab.hook.rotation.y=.35*Math.sin(t*2)
  }else{
   storm.children.forEach((o,i)=>{
    o.position.x=Math.sin(t*1.3+o.position.y*.12)*1.35+side*phase*3
    if(i<4)o.rotation.y=t*(1+i*.33)
    else o.rotation.z=-t*(1.6+i*.02)+i*2.4
   })
  }
 }
}
