import {flotilla} from './flotilla'
import * as T from 'three'
import {batch,surface} from './sculpt'
import {wave,noise,time,vortex,blockade,dangerZone} from './ocean'
import {sites} from './story'
import type {Adventure} from './adventure'
import {patrol,reef,pincers,type Helm} from './helm'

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
 mat.roughness=husk?.83:.28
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
    outgoingLight*=.84+.21*fleck+.09*smoothstep(.36,.6,thread);
    outgoingLight+=vec3(.22,.094,.027)*rim*(.4+thread);
   `:`
    float shell=fb(q*1.8+fleck*.38);
    outgoingLight*=.66+.65*shell+.24*(fleck-.5)*fade;
    outgoingLight+=vec3(.025,.18,.26)*rim*(.52+.9*shell);
    outgoingLight+=vec3(.09,.055,.08)*smoothstep(.74,.9,fleck)*fade*shell;
   `}
   #include <opaque_fragment>
  `)
 }
}
function expression(parent:T.Group,s:number,x:number,y:number,z:number,size:number){
 const pirate=size<.3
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
 oval(eye,pirate?0xffbc59:ivory,[0,0,0],[1,1.04,.9])
 oval(iris,0x462030,[0,0,0],[.65,.72,.24])
 oval(iris,pirate?0xe0380c:0xf99529,[0,0,.11],[.56,.61,.19])
 oval(iris,0x100f23,[0,.06,.24],[pirate?.26:.41,.5,.13])
 oval(iris,0xffffff,[-.19,.32,.34],[.15,.16,.053])
 oval(iris,0xa4ebff,[.21,-.13,.37],[.063,.064,.027])
 arc(brow,pirate?0x190f0b:0x33132e,pirate?.32:.2,[-s*.88,-.2,.14],[s*.08,.1,.27],[s*.87,.03,-.19])
 for(const part of [eye,iris,brow])batch(part)
 return (t:number,look:number,threat:number,surprise:number)=>{
  const blink=Math.pow(Math.max(0,Math.cos(t*1.74+.81)),102)
  const opening=(1-blink)*(1.18-.37*threat+.17*surprise)*(pirate?.84:1)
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
 const paint=[0xaf2818,0x176258,0xc77a26,0x882118,0x31201b][variant]
 const ochre=variant===2||variant===4?0xffcf87:0xffe1ac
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
 oval(body,0x945727,[0,.03,.57],[.86,.78,.29])
 oval(body,paint,[0,.03,.61],[.81,.75,.29])
 // Carved shell flanges sweep out past the temples.
 for(const side of [-1,1]){
  const flange=taper(body,variant===1?paint:ochre,variant===0?.83:.55,.144,.092,-side*.19,-.17)
  flange.position.set(side*.62,.15,.53);flange.rotation.z=-side*.91
  arc(body,0x4a1b13,.063,[side*.12,.18,1.085],[side*.41,.355,.99],[side*.72,.42,.76])
  arc(body,ochre,.033,[side*.11,.23,1.084],[side*.38,.394,1.01],[side*.72,.45,.78])
 }
 oval(body,variant===2?0x55251c:0x261718,[0,.05,.69],[.69,.59,.25])
 // Painted forehead chevrons follow the domed mask.
 for(let j=0;j<(variant===4?3:2);j++){
  const y=.43+.092*j
  arc(body,j===1?paint:ochre,.037,[-.26,y+.08,.86-j*.042],[0,y-.07,.922-j*.038],[.26,y+.08,.86-j*.042])
 }
 const jaw=joint(body,0,-.28,.924)
 oval(jaw,0x100910,[0,0,0],[.45,.205,.055])
 for(let j=-2;j<=2;j++){
  const tooth=taper(jaw,ochre,Math.abs(j)===2?.26:.164+.034*Math.cos(j*3),.074,.036,.008)
  tooth.rotation.z=pi+j*.12
  tooth.position.set(j*.14,.14-.014*j*j,.056)
 }
 arc(jaw,paint,.032,[-.36,-.08,.026],[0,-.19,.03],[.36,-.08,.026])
 batch(jaw)
 for(const s of [-1,1]){
  eyes.push(expression(body,s,.303,.121,.918,variant===4?.189:.211))
  const fang=taper(body,ochre,variant===0?.47:.34,.092,.087,-s*.082,.064)
  fang.position.set(s*.418,-.177,.919);fang.rotation.z=pi+s*.22
  for(let k=0;k<3;k++){
   const x=.46+k*.075
   arc(body,k===1?paint:ochre,.031,[s*x,-.1,.89-k*.029],[s*(x+.04),-.19,.86-k*.029],[s*(x+.05),-.28,.82-k*.029])
  }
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
 }else if(variant===3||variant===4){
  oval(crest,paint,[0,.026,0],[.75,.15,.69])
  for(const s of [-1,1]){
   const horn=taper(crest,ochre,variant===3?.81:.56,.19,.17,-s*.24,-.16)
   horn.position.set(.49*s,-.09,0);horn.rotation.z=-s*.6
  }
  for(let j=-1;j<=1;j++)oval(crest,ivory,[.17*j,.11,.56],[.076,.117,.08])
 }else if(variant===1){
  for(let j=-2;j<=2;j++){
   const fin=taper(crest,j%2?0x341d1a:0xc73016,.72,.26,.27,.09)
   fin.position.x=.18*j;fin.rotation.z=-j*.52
  }
  oval(crest,gold,[0,.02,.28],[.65,.071,.43])
 }else if(variant===2){
  oval(crest,0x49241b,[0,.04,0],[.82,.19,.74])
  for(let j=-3;j<=3;j++){
   const quill=taper(crest,j%2?0xebc583:0xaa3019,.86-.09*Math.abs(j),.139,.105,.018,-.24)
   quill.position.set(.16*j,.085,.05)
   quill.rotation.z=-j*.24
  }
  arc(crest,0xbd391b,.072,[-.66,.07,.34],[0,.09,.69],[.66,.07,.34])
 }else for(let j=-3;j<=3;j++){
  const h=(1.18-.18*Math.abs(j))*(1-.1*variant)
  const plume=joint(crest,.075*j,0,0)
  plume.rotation.z=-j*.39;plume.rotation.x=-.34
  taper(plume,j%2?0x3b201a:paint,h,.19,.086,.09,-.18)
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
  const roar=signal*Math.max(0,Math.sin(11*t+variant))**2
  const bend=.21*windup+.18*brace+.09*scan
  const step=Math.sin(t*8.6)*stride
  const breath=.023*Math.sin(3.1*t)
  body.scale.set(1+bend*.42,1+breath-bend+.085*leap,1)
  body.position.set(.075*step,breath-bend*.77+.054*Math.abs(step),.119*brace)
  body.rotation.set(.29*windup-.2*leap+.23*brace-.25*reaction,.32*look+.14*step,-tilt-.16*step-.17*look*signal)
  crest.rotation.x=-.11+.081*Math.sin(t*5)-.67*leap+.18*brace
  crest.rotation.z=.076*Math.sin(t*4.7)+.13*step
  jaw.rotation.x=-.24*roar-.31*leap
  jaw.scale.y=.7+.09*Math.sin(t*5)+.72*roar+.84*leap+call*(.78+.26*Math.sin(t*19))+.46*reaction
  eyes.forEach(fn=>fn(t,look,.85+.43*windup+.33*brace,.58*leap+.52*reaction))
  arms.forEach((arm,i)=>{
   const sign=2*i-1
   const salute=i===0?scan:0
   const wave=i===1?call*(1.84+.39*Math.sin(t*12)):0
   const point=sign*look>0&&duty!=='caller'?signal:0
   arm.rotation.z=sign*(.04+.11*Math.sin(3*t+i)+1.25*leap+.78*roar-.41*windup+wave+.77*point+1.46*salute+.8*reaction)
   arm.rotation.x=-leap*.84-.67*brace+.69*step*sign-.37*point
   wrists[i].rotation.x=.14*Math.cos(t*3.4+i)+1.41*salute+.31*leap-.36*brace
   wrists[i].rotation.z=sign*(.43*point+.38*reaction+1.04*salute)
   feet[i].rotation.x=sign*(leap*.94-step*.45)
   feet[i].position.y=-.74+.19*Math.max(0,sign*step)
   feet[i].position.z=.19*stride*sign*Math.cos(t*8.6)
  })
 }}
}
// Paint the curved pieces before batching so the colour follows every joint.
function tint(geo:T.BufferGeometry,shade:(x:number,y:number,z:number)=>T.Color){
 const p=geo.attributes.position,colors:number[]=[]
 for(let i=0;i<p.count;i++)colors.push(...shade(p.getX(i),p.getY(i),p.getZ(i)).toArray())
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return geo
}
function reefCrab(){
 const g=new T.Group(),shell=joint(g,0,0,0),hook=joint(g,0,0,0)
 const legs:T.Group[]=[],arms:T.Group[]=[],claws:T.Group[]=[],eyes:T.Group[]=[],lids:T.Group[]=[]
 const purple=0x412647,blue=0x232965
 const mix=(a:number,b:number,u:number)=>new T.Color(a).lerp(new T.Color(b),ease(u,0,1))
 let seed=1897
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const treasure=joint(shell,0,0,0)
 const metals=[0xffd56e,0xe09029,0xffec9c,0xfec348,0xfff0c6,0xc37b32]
 function coin(parent:T.Group,x:number,y:number,z:number,r:number){
  const geo=new T.CylinderGeometry(r,r*.92,.045+r*.17,8)
  const tilt=parent===treasure
  geo.rotateX((tilt?Math.atan2(2.25*z/3.81,Math.max(.28,(y-2.83)*1.69)):0)+random()*.47-.235)
  geo.rotateZ((tilt?-Math.atan2(x*.19,Math.max(.25,y-2.83)):0)+random()*.47-.235).translate(x,y,z)
  piece(parent,metals[Math.floor(random()*metals.length)],geo)
 }
 // Low violet apron and wide, overhanging mantle.
 oval(shell,0x241932,[0,1.56,0],[4.78,1.52,3.49])
 oval(shell,0x452443,[0,2.63,.23],[4.64,1.58,3.47])
 function dome(x:number,z:number){
  return 2.83+2.25*Math.sqrt(Math.max(0,1-(x/5.16)**2-(z/3.81)**2))+.08*Math.sin(x*2.7+z)
 }
 piece(shell,purple,tint(surface(112,40,(a,u)=>{
  const r=Math.sin(pi*u),x=5.16*r*Math.sin(a),z=3.81*r*Math.cos(a)
  return new V(x,u>.5?dome(x,z):2.83-.48*Math.cos(pi*u)+.08*Math.sin(x*2.7+z),z)
 }),(x,y,z)=>mix(purple,0xe6a536,y-2.68)))
 for(let j=0;j<1500;j++){
  const a=j*2.4,r=.993*Math.sqrt((j+.5)/1500)
  const x=5.16*r*Math.cos(a),z=3.81*r*Math.sin(a)
  if(z>2.35&&Math.abs(x)<1.15)continue
  const y=dome(x,z)
  coin(treasure,x,y+.012+random()*.053,z,.12+random()*.145)
  if(j%17===0)oval(treasure,ivory,[x,y+.105,z],[.105,.105,.105])
 }
 for(let i=-6;i<=6;i++){
  const a=i*.223,x=4.56*Math.sin(a),z=-3.15*Math.cos(a)
  const ridge=taper(treasure,metals[(i+6)%4],1.26+.26*Math.cos(i*4),.36,.39,.18)
  ridge.position.set(x,dome(x,z)-.18,z);ridge.rotation.z=-a*.55;ridge.rotation.x=-.34
 }
 batch(treasure)
 const gilding=(treasure.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material
 gilding.metalness=.44;gilding.roughness=.24
 gilding.emissive.setHex(0x7f3d03);gilding.emissiveIntensity=.42
 // Small protruding muzzle, with warm cheeks beneath the violet brow.
 const head=joint(shell,0,3.66,3.35)
 piece(head,purple,tint(surface(76,46,(a,u)=>{
  const b=pi*(u-.5),y=1.65*Math.sin(b),r=Math.cos(b)*(.99-.18*y)
  return new V(1.1*r*Math.sin(a),y,.94*r*Math.cos(a)+.22*y)
 }),(x,y,z)=>mix(0x42234c,0xf48858,(z+.1)*1.35-ease(y,.37,1.08)-.46*ease(-y,.64,1.5))))
 const lipZ=(x:number)=>1.055-.41*x*x
 const mouth=joint(head,0,.34,0)
 piece(mouth,0x240e1c,surface(36,52,(a,u)=>{
  const x=(u-.5)*1.78,w=Math.sin(pi*u)**.77
  return new V(x,.33*x*x-.04+.207*w*Math.cos(a)+.067*x,lipZ(x)+.065*w*Math.sin(a))
 }))
 for(let i=-4;i<=4;i++){
  const x=i*.176,h=.214+.045*random(),w=.077+.009*random()
  const tooth=surface(18,12,(a,u)=>{
   const r=Math.sin(pi*u)**.24
   return new V(w*r*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.6,(u-.5)*h,.061*r*Math.cos(a))
  })
  tooth.rotateZ(.64*x+.05).translate(x,.30*x*x+.067*x+.026,lipZ(x)+.055)
  piece(mouth,i%3?0xf2cd8c:0xdfa86a,tooth)
 }
 batch(mouth)
 for(let i=0;i<20;i++){
  const x=random()*.77-.38,y=random()*.29-.63,r=.017+random()*.033
  oval(head,gold,[x,y,.949-.4*x*x+.2*y],[r,r*.74,r])
 }
 for(const s of [-1,1]){
  const stalk=joint(head,s*.34,1.04,.39)
  arc(stalk,purple,.235,[0,0,0],[s*.13,.31,.05],[s*.22,.62,.09])
  oval(stalk,purple,[s*.22,.65,.09],[.366,.35,.347])
  const eye=joint(stalk,s*.22,.65,.26)
  oval(eye,0xffeabb,[0,0,0],[.314,.265,.24])
  const iris=joint(eye,0,0,.226)
  oval(iris,0x8c551d,[0,0,0],[.092,.102,.038])
  oval(iris,0x140e12,[0,0,.027],[.059,.076,.022])
  oval(iris,0xffffff,[-.021,.034,.051],[.021,.021,.01])
  const lid=joint(eye,0,0,0)
  piece(lid,purple,new T.SphereGeometry(.336,36,16,0,2*pi,0,1.51).scale(1,.86,.85))
  lid.rotation.z=s*.27
  for(const p of [lid,iris,eye,stalk])batch(p)
  eyes.push(iris);lids.push(lid)
  arc(head,0x422140,.025,[s*.13,1.27,.28],[s*.46,2.79,.19],[s*1.37,3.55,-.01],[s*2.32,2.92,-.4])
  for(let j=-1;j<=1;j++){
   const leg=joint(g,s*3.48,1.81,j*1.57)
   const knee:P=[s*(3.31-.35*j*j),1.86,j*2.02]
   arc(leg,blue,.52,[0,0,0],[knee[0]*.54,1.22,j*1.13],knee)
   oval(leg,0x372553,knee,[.64,.7,.68])
   const shin=taper(leg,0x30204a,5.07,.72,.67,.42*s,j*.6)
   shin.position.set(...knee);shin.rotation.z=pi-s*.37
   for(let n=0;n<15;n++)coin(leg,knee[0]+random()-.5,2.41,knee[2]+random()-.5,.095)
   enamel(leg);legs.push(leg)
  }
  const arm=joint(g,s*2.6,1.65,1.82)
  arc(arm,blue,.66,[0,0,0],[s*2.78,.31,.96],[s*2.54,1.47,3.21])
  oval(arm,0x313074,[s*2.68,.43,1],[.91,.88,.88])
  const palm=joint(arm,s*2.54,1.47,3.21)
  palm.rotation.y=-s*.94
  const grad=(x:number,y:number,z:number)=>{
   const c=mix(0x192862,0x813365,.46+z*.3-y*.12)
   return c.lerp(new T.Color(0xe86b3d),ease(z-y*.56,.56,2.13))
  }
  piece(palm,blue,tint(new T.SphereGeometry(1,54,38).scale(1.53,1.78,1.83),grad))
  for(let n=0;n<92;n++){
   const a=n*2.4,r=.92*Math.sqrt(n/92),x=1.53*r*Math.sin(a),z=1.83*r*Math.cos(a)
   coin(palm,x,1.78*Math.sqrt(1-r*r),z,.05+random()*.1)
  }
  for(let n=0;n<108;n++){
   const a=n*2.4,b=Math.acos(1-2*random()),r=.022+.05*random()
   const x=1.52*Math.sin(b)*Math.cos(a),y=1.77*Math.cos(b),z=1.82*Math.sin(b)*Math.sin(a)
   oval(palm,grad(x,y,z).multiplyScalar(.75).getHex(),[x,y,z],[r,r,r])
  }
  for(const k of [-1,1]){
   const claw=joint(palm,0,k*.66,.81)
   const tip=surface(42,40,(a,u)=>{
    const r=Math.pow(1-u,.79)*(.87+.34*Math.sin(pi*u))*ease(u,0,.12)**.32
    return new V(Math.sin(a)*r*.88,k*(.38*Math.sin(pi*u)-.45*u)+Math.cos(a)*r*.83,3.21*u)
   })
   piece(claw,ivory,tint(tip,(x,y,z)=>mix(0xd28559,0x4e3950,z/3.1)))
   for(let i=0;i<5;i++){
    const u=.32+i*.12
    oval(claw,0xf3c390,[0,k*(.38*Math.sin(pi*u)-.45*u-.8*(1-u)**.79),3.21*u],[.085,.115,.11])
   }
   enamel(claw);claws.push(claw)
  }
  enamel(palm);enamel(arm);arms.push(arm)
 }
 enamel(head)
 enamel(shell)
 arc(hook,gold,.16,[0,1.1,0],[0,-.51,0],[.51,-.84,0],[.96,-.43,0],[.84,0,0])
 oval(hook,ivory,[0,1.1,0],[.33,.33,.32]);enamel(hook)
 return {g,hook,animate(t:number,phase:number,side:number,lift:number,lane:number,defeated:boolean,distance=0,reach=0){
  const load=ease(phase,.12,.6)-ease(phase,.62,.85)
  const strike=ease(phase,.59,.82)-ease(phase,.84,1)
  const gasp=defeated?1:lift
  shell.position.y=.12*Math.sin(t*2)+lift*.68-.42*load
  shell.rotation.z=side*(load*.09-strike*.088)
  shell.rotation.y=lane*.14
  head.rotation.z=.14+.08*Math.sin(t*1.8)+.14*side*load
  head.rotation.y=.16*lane+.09*Math.sin(t*.97)
  mouth.scale.y=1+.08*Math.cos(5*t)+.49*gasp+.36*strike
  eyes.forEach((iris,i)=>{
   iris.position.x=.087*lane+.04*Math.sin(1.8*t)-.019*(2*i-1)
   iris.position.y=-.038+.025*Math.sin(t*2.1)
   lids[i].rotation.x=.19-.49*load-.44*gasp+1.23*Math.pow(Math.max(0,Math.cos(t*1.75)),95)
  })
  legs.forEach((l,i)=>{
   l.rotation.x=.16*Math.sin(t*2.8+i*2)
   l.rotation.z=(i<3?-1:1)*(.075*Math.cos(t*2+i*2)+.17*load)
  })
  arms.forEach((a,i)=>{
   const s=i*2-1,ready=side===s?load:0,hit=side===s?strike:0
   a.position.z=1.82-ready*.78+4.9*hit
   a.rotation.y=-s*(.34*hit-.12*ready+.14*gasp)
   a.rotation.x=.13*Math.cos(t*3+i)-.39*ready+.26*hit+.25*gasp
   if(distance&&side===s){
    // Pivot the extended pincer inward to close across the marked spot.
    a.rotation.y=T.MathUtils.lerp(a.rotation.y,-s*.89,reach)
    a.rotation.x=T.MathUtils.lerp(a.rotation.x,.45,reach)
    a.position.z=T.MathUtils.lerp(a.position.z,distance-5.9,reach)
   }
   for(let j=0;j<2;j++)claws[i*2+j].rotation.x=(1-j*2)*(.12+.09*Math.cos(t*4+i)+.49*ready-.12*hit)
  })
 }}
}
export function encounters(scene:T.Scene){
 const fleet=new T.Group(),leader=raider(0),mask=leader.g,crab=reefCrab(),storm=new T.Group()
 const {ships,move}=flotilla(fleet)
 // Lookouts, deck runners and signalers face the player from different elevations.
 const posts=[
  [0,-2.38,2.64,3.12,.72],[0,-.86,2.64,3.19,.7],
  [1,-1.44,12.95,1.24,.69],[1,-4.98,8.38,1.87,.8],[1,.15,8.38,1.88,.77],
  [1,4.5,10.25,-.17,.76],[1,-1.61,6.6,4.16,.63],[1,1.83,6.6,4.16,.66],
  [1,-4.4,3.32,4.63,.67],[1,-.8,3.32,4.46,.92],[1,2.24,3.32,4.69,.77],
  [2,.88,2.64,3.23,.81],[2,-.88,2.64,3.14,.7],[2,.8,5.91,.61,.64],
  [1,-2.2,5.03,6.03,.7],[1,2.3,5.03,6.03,.77],[1,-.4,17.91,.31,.89],
  [1,-2.8,6.6,4,.62],[0,.89,2.64,3.14,.74],[2,2.34,2.64,3.12,.66],
  [0,2.41,2.64,3.12,.72],[2,-2.45,2.64,3.12,.74],
  [0,-.86,5.91,.61,.73],[0,.85,5.91,.61,.7],[2,-.85,5.91,.61,.7],
  [1,-6.12,3.32,4.42,.74],[1,5.82,3.32,4.42,.76],
  [1,-2.67,3.32,4.54,.72],[1,4,3.32,4.5,.74],
  [1,3.44,6.6,4,.69],[1,-2.59,8.38,1.86,.72],[1,2.4,8.38,1.85,.71]
 ].map(([ship,x,y,z,size])=>[ship,x,y,z,size*(ship===1?.96:.98)])
 const crew=posts.map(([i,x,y,z,size],j)=>{
  const duty:Duty=[2,13,16].includes(j)?'lookout':[0,3,5,11].includes(j)?'caller':[6,7,9].includes(j)?'runner':'deckhand'
  const actor=raider(1+(j+Math.floor(j/5))%4,duty)
  actor.g.position.set(x,y+size,z)
  actor.g.scale.setScalar(size)
  ships[i].add(actor.g)
  return actor
 })
 const boarders=[raider(2),raider(4)]
 for(const actor of boarders){
  actor.g.scale.setScalar(.91)
  fleet.add(actor.g)
 }
 let tracked:{x:number,z:number}|null=null
 const takeoff=new V(),launch=new V(),landing=new V()
 let reaction=0,previousPhase=0
 fleet.add(mask)
 const burst=new T.Group()
 const foam=new T.SphereGeometry(1,8,6)
 const spray=new T.MeshBasicMaterial({color:0xcfffff})
 for(let i=0;i<24;i++)burst.add(new T.Mesh(foam,spray))
 scene.add(burst)
 const pool=new T.Group()
 for(let j=0;j<4;j++){
  const ring=new T.Mesh(new T.TorusGeometry(8+j*.55,.038,7,90,2.13),new T.MeshBasicMaterial({color:j%2?0x60ecdf:0x1cbbd6,transparent:true,opacity:.65}))
  ring.rotation.x=pi/2;ring.position.y=.06+j*.025;pool.add(ring)
 }
 crab.g.add(pool)
 const chamber=joint(crab.g,0,0,0)
 const wall=new T.Mesh(new T.PlaneGeometry(104,62),new T.ShaderMaterial({
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:noise+`varying vec2 v;
   void main(){
    vec2 p=(v-.5)*vec2(8.,5.);
    float strata=fb(p*vec2(3.7,1.)+fb(p*4.));
    float shelf=fb(p*10.+strata*2.);
    float haze=exp(-length((p-vec2(-.36,.66))*vec2(1.1,1.7)));
    vec3 stone=mix(vec3(.069,.04,.134),vec3(.36,.21,.37),strata*strata+.19*shelf);
    stone+=haze*vec3(.33,.34,.55);
    float reefGlow=smoothstep(.45,.77,shelf)*exp(-abs(p.y+.43-strata*.33)*6.);
    gl_FragColor=vec4(stone+reefGlow*vec3(.04,.47,.66),1.);
   }`
 }))
 wall.position.set(0,7,-13)
 chamber.add(wall)
 const motes=new T.BufferGeometry(),dust=[]
 for(let i=0;i<480;i++)dust.push(19*Math.sin(i*38.57),15*(i*.618%1),-1-10*(i*.327%1))
 motes.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 chamber.add(new T.Points(motes,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time},
  vertexShader:`uniform float time;varying float gleam;
   void main(){
    vec3 p=position;p.y+=.54*sin(time*.74+p.x);p.x+=.45*cos(time*.53+p.z);
    gleam=.17+.83*pow(.5+.5*sin(time*2.+position.x*19.),3.);
    vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((98.+230.*gleam)/max(1.,-eye.z),2.,28.);
   }`,
  fragmentShader:`varying float gleam;
   void main(){
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(1.,.76,.36,gleam*(exp(-d*d*66.)+.24*(1.-smoothstep(.0,.5,d))));
   }`
 })))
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
 for(let i=0;i<36;i++)clash.add(new T.Mesh(new T.SphereGeometry(1,12,10),new T.MeshBasicMaterial({color:i%2?i<6?0xffedaa:0xff4509:0x6efaff,transparent:true,opacity:.78*(1-i/36),depthWrite:false,blending:T.AdditiveBlending})))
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
   o.position.set(-8+(x+8)*v,9-(game.companion?5:6)*v+Math.sin(v*pi)*1.7+Math.sin(i+t)*.22,-624+(z+624)*v)
   o.scale.setScalar((1-i/38)*(.29+game.beat*.2))
  })
  for(const actor of boarders)actor.g.visible=false
  fleet.visible=playing
  const roamingCrab=playing&&!game.scene&&!game.done.includes(9)
  chamber.visible=active&&id===9
  crab.g.visible=roamingCrab||active&&id===9;storm.visible=id===10
  burst.visible=false
  const hunter=pincers.target?pincers:reef
  // Keep the warning on the actual ocean mesh, in the same world coordinates
  // used by the impact test. Continue the fire curl briefly after contact.
  const zone=dangerZone.value
  zone.set(0,0,0,0)
  if(playing&&hunter.target&&(hunter.warning||hunter===reef)){
   const progress=hunter.elapsed/hunter.windup
   zone.set(hunter.target.x,hunter.target.z,hunter.radius,hunter.crab?progress:2+progress)
  }
  if(playing&&hunter.target&&!hunter.warning){
   burst.visible=true
   const u=(hunter.elapsed-hunter.windup)/.66
   const {x,z}=hunter.target
   burst.position.set(x,wave(x,z,t),z)
   burst.children.forEach((p,i)=>{
    const a=i*2.4,r=1+u*3.3
    p.position.set(r*Math.sin(a),Math.sin(u*Math.PI)*(1+i%5*.43),r*Math.cos(a))
    p.scale.setScalar((1-u)*.34)
   })
  }
  // The free-sail leap uses world coordinates, independent of the story lanes.
  if(playing&&!(active&&id===8)){
   fleet.position.set(patrol.x,wave(patrol.x,patrol.z,t)*.48,patrol.z)
   const raid=helm.raid
   const aim=game.scene?null:raid.target
   const winding=aim&&!raid.airborne
   move(t,winding?raid.ship-1:0,0,0,winding?ease(raid.elapsed,0,.26):0)
   mask.visible=!!aim
   if(aim){
    const u=raid.progress,after=1-raid.impact/.65
    const ship=ships[raid.ship]
    launch.set(raid.ship===1?0:(1-raid.ship)*1.75,raid.ship===1?5.81:4.13,raid.ship===1?6.12:4).multiplyScalar(ship.scale.x).applyQuaternion(ship.quaternion).add(ship.position)
    // Freeze the takeoff point in the world while the ships keep closing.
    if(winding||tracked!==aim){tracked=aim;takeoff.copy(launch).add(fleet.position)}
    else launch.copy(takeoff).sub(fleet.position)
    landing.set(aim.x-patrol.x,wave(aim.x,aim.z,t)-fleet.position.y,aim.z-patrol.z)
    const strike=raid.impact>0&&raid.landed
    if(strike)landing.y=boat.position.y-fleet.position.y+.86
    mask.position.copy(launch).lerp(landing,u)
    mask.position.y+=Math.sin(pi*u)*4.35+.63*u
    mask.rotation.set(-.43*Math.sin(2*pi*u),Math.atan2(landing.x-launch.x,landing.z-launch.z),.13*Math.sin(t*7))
    mask.scale.setScalar(1.06)
    // One coordinated boarding party lands within the same marked circle.
    boarders.forEach((actor,i)=>{
     const s=i*2-1,angle=mask.rotation.y
     const spread=s*(1.65+2.1*Math.sin(pi*u))
     const p=actor.g
     p.visible=true
     p.position.copy(mask.position)
     p.position.x+=Math.cos(angle)*spread
     p.position.z-=Math.sin(angle)*spread
     p.position.y+=Math.sin(pi*u)*(i?1.6:-1.1)-after*after*4
     p.rotation.set(-.56*Math.sin(2*pi*u)+after*4,angle-s*.32,s*.36*Math.sin(pi*u))
     actor.animate(t+.2*i,.17*Math.min(raid.elapsed/raid.warning,1)+.83*u,s*.33)
    })
    leader.animate(t,.17*Math.min(raid.elapsed/raid.warning,1)+.83*u,0)
    if(!raid.impact){
     zone.set(aim.x,aim.z,raid.radius,winding?-1:raid.progress)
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
     const [,x,y,z,size]=posts[i]
     const bearing=Math.atan2(helm.x-patrol.x-ship.position.x,helm.z-patrol.z-ship.position.z)-ship.rotation.y
     const look=.48*Math.sin(t*.78+i)+.44*Math.sin(bearing)
     const delay=.033*(i%5)+(posts[i][0]===raid.ship?0:.28)
     const signal=winding?ease(raid.elapsed,delay,delay+.32)*(posts[i][0]===raid.ship?1:.56):0
     const run=[6,7,9,14,15].includes(i)?Math.sin(t*1.85+i)*(1-signal):0
     const hop=Math.max(0,Math.sin(t*6.6+i*2.1))**4*signal
     actor.g.position.set(x+.41*run,y+size+.22*hop,z)
     actor.g.rotation.y=.67*Math.sin(bearing)+.33*look-.25*run
     actor.animate(t+i*1.67,0,look,signal,.76*signal,run,raid.impact+hop*.38,ship.rotation.z)
    })
   }
  }
  if(roamingCrab){
   const c=pincers
   const distance=c.target?Math.hypot(c.target.x-c.x,c.target.z-c.z):0
   const phase=c.warning?.79*c.elapsed/c.windup:c.target?.82+.18*(c.elapsed-c.windup)/.66:0
   crab.g.position.set(c.x,wave(c.x,c.z,t)*.48,c.z)
   crab.g.rotation.y=c.yaw
   crab.hook.position.set(-.42,.48+.18*Math.sin(t*3),4.5)
   crab.hook.rotation.y=.35*Math.sin(t*2)
   crab.hook.scale.setScalar(1)
   crab.animate(t,phase,c.side,0,c.active?.45*Math.sin(t*4):0,false,distance,c.reach)
   pool.children.forEach((r,i)=>r.rotation.z=t*(.7+i*.09)+i*2.4)
   if(id===9)vortex.value.set(c.x,c.z,0)
  }
  if(id===9&&!active)return
  if(id<8||!active)lane=0
  if(id<8||id===8&&!active)return
  const center=active?helm:sites[id],g=id===8?fleet:id===9?crab.g:storm
  const z=center.z-(id===10?22:14)
  g.position.set(center.x,wave(center.x,z,t)*.48,z)
  if(id===9){g.rotation.y=0;vortex.value.set(center.x,z,active?1:0)}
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
    const delay=[2,13,16].includes(i)?0:onSide?.062:.125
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
   launch.set(-side*1.75,4.19,4).applyQuaternion(ship.quaternion).add(ship.position)
   landing.set(0,1.25,14)
   mask.position.copy(launch).lerp(landing,flight)
   mask.position.y+=4.25*Math.sin(pi*flight)
   mask.rotation.x=-.42*Math.sin(2*pi*flight)
   mask.rotation.z=.19*Math.sin(t*5);mask.rotation.y=-side*(.58-.72*flight)
   mask.scale.setScalar(1.02+.15*flight)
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
