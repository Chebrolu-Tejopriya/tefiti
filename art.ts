import {surface} from './sculpt'
import {shadeGLSL,shadeUniforms} from './shade'
import {weather} from './light'
import {time,storm,night,hull} from './ocean'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3
let seed=956
export const rand=()=> (seed=seed*16807%2147483647)/2147483647
const parts:T.BufferGeometry[]=[]
function add(g:T.BufferGeometry,color:number){
 const a=g.index?g.toNonIndexed():g
 a.deleteAttribute('uv')
 if(!a.hasAttribute("normal"))a.computeVertexNormals()
 const c=new T.Color(color),data=[]
 for(let i=0;i<a.attributes.position.count;i++) data.push(c.r,c.g,c.b)
 a.setAttribute('color',new T.Float32BufferAttribute(data,3));parts.push(a)
}
function blob(x:number,y:number,z:number,w:number,h:number,d:number,col:number,detail=0){
 add(new T.SphereGeometry(1,detail>2?56:16,detail>2?26:10).rotateY(rand()*6).scale(w,h,d).translate(x,y,z),col)
}
function beam(a:T.Vector3,b:T.Vector3,r:number,col:number,end=r){
 const g=new T.CylinderGeometry(end,r,a.distanceTo(b),14)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize()))
 add(g.translate(...a.clone().lerp(b,.5).toArray()),col)
}
function face(col:number,...points:T.Vector3[]){
 const g=new T.BufferGeometry().setFromPoints(points)
 if(points.length===4)g.setIndex([0,1,2,0,2,3])
 add(g,col)
}
function finish(){
 const geo=mergeGeometries(parts);parts.length=0
 return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}
// Local origin is between the feet. The two hands and steering oar share
// the same pivot so that the grip stays closed when the boat banks.
export function navigator(){
 const root=new T.Group(),body=new T.Group(),head=new T.Group()
 const skin=0xba613c,hair=0x281829,teal=0x008d92,gold=0xffbd38
 const ball=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
  add(new T.SphereGeometry(1,18,12).scale(w,h,d).translate(x,y,z),c)
 }
 for(const s of [-1,1]){
  const foot=new V(s*.16,.075,-s*.14),knee=new V(s*.15,.46,-.12-s*.12)
  ball(foot.x,.052,foot.z-.04,.083,.056,.155,skin)
  beam(foot,knee,.061,skin,.09)
  beam(knee,new V(s*.1,.88,0),.108,0x282958,.128)
  beam(knee,knee.clone().add(new V(0,.07,0)),.112,0x464282)
  ball(knee.x,knee.y,knee.z,.104,.083,.105,0x282958)
 }
 root.add(finish())
 body.position.y=.86
 beam(new V(0,-.16,0),new V(0,.12,0),.247,teal,.155)
 beam(new V(0,-.15,0),new V(0,-.113,0),.25,gold,.239)
 beam(new V(0,.06,0),new V(0,.42,0),.154,teal,.213)
 ball(0,.42,0,.248,.102,.156,teal)
 beam(new V(0,.01,0),new V(0,.106,0),.183,gold,.171)
 beam(new V(0,.42,0),new V(0,.62,0),.092,skin)
 for(const s of [-1,1]){
  beam(new V(s*.18,.46,.09),new V(-s*.118,.13,.143),.022,0xffe398)
 }
 ball(0,.3,.192,.064,.064,.021,gold)
 ball(0,.3,.21,.035,.035,.014,0x124975)
 const grip=new V(-.46,.19,.17),handle=new V(-.09,.52,-.15)
 const shaft=grip.clone().sub(handle).normalize()
 const tip=grip.clone().addScaledVector(shaft,2.23)
 beam(handle,tip,.032,0x803b22)
 const blade=new T.SphereGeometry(1,16,12).scale(.145,.55,.04)
 blade.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),shaft))
 add(blade.translate(...tip.clone().addScaledVector(shaft,.42).toArray()),0xce7232)
 for(const s of [-1,1]){
  const shoulder=new V(s*.215,.412,0)
  const elbow=s<0?new V(-.329,.18,.005):new V(.204,.254,-.207)
  const hand=s<0?grip:handle
  beam(shoulder,elbow,.086,skin,.065)
  ball(shoulder.x,shoulder.y,0,.093,.097,.104,teal)
  ball(elbow.x,elbow.y,elbow.z,.067,.07,.067,skin)
  beam(elbow,hand,.068,skin,.043)
  beam(hand.clone().lerp(elbow,.22),hand.clone().lerp(elbow,.37),.056,gold)
  ball(hand.x,hand.y,hand.z,.071,.072,.07,skin)
 }
 body.add(finish())
 head.position.y=.696
 ball(0,0,0,.179,.21,.18,skin)
 ball(0,.05,.048,.205,.21,.19,hair)
 ball(0,.215,.083,.134,.069,.132,gold)
 ball(0,.306,.1,.163,.141,.158,hair)
 for(let i=0;i<9;i++){
  const a=i*2*Math.PI/9
  ball(.106*Math.sin(a),.294,.1+.104*Math.cos(a),.071,.099,.071,hair)
 }
 for(const s of [-1,1]){
  ball(s*.067,.006,-.163,.023,.031,.014,hair)
  ball(s*.07,.014,-.176,.007,.007,.006,0xffffff)
  ball(s*.165,-.028,0,.04,.052,.038,skin)
  ball(s*.186,-.09,0,.021,.033,.02,gold)
 }
 for(let i=0;i<5;i++){
  const a=i*2*Math.PI/5
  ball(-.186,.116+.048*Math.sin(a),.045+.048*Math.cos(a),.035,.037,.037,0xfff7d9)
 }
 ball(-.219,.116,.045,.026,.029,.029,gold)
 head.add(finish());body.add(head);root.add(body)
 root.position.set(-.81,.668,.51)
 root.scale.setScalar(1.13)
 return {root,pose(t:number,turn:number,idle:boolean){
  body.rotation.z=.026*Math.sin(t*1.6)+turn*.16
  body.rotation.x=-.055+.025*Math.sin(t*1.7)
  body.rotation.y=.075*Math.sin(t*1.33)-turn*.22
  head.rotation.y=(idle?1.15:.18)+.29*Math.sin(t*.86)-turn*.64
  head.rotation.x=.082*Math.sin(t*1.51)
 }}
}
export function canoe(){
 const wood=0x69321e,rope=0xeab86c
 for(let j=0;j<2;j++){
 const q=j?.39:1
 function at(i:number,k:number,s:number){
 const a=i/10
 return new V(-j*1.85+s*q*(.65-.56*a*a)*(.44+k*.14),q*(-.25+.19*k+.49*a**4),a*(j?2:2.95))
 }
 // Enclose both hulls where the swells expose their undersides.
 for(const i of [-10,10]){
  face(wood,at(i,0,-1),at(i,0,1),at(i,4,1),at(i,4,-1))
  beam(at(i,4,-1),at(i,4,1),.045,rope)
 }
 for(let i=-10;i<10;i++){
 face(wood,at(i,0,1),at(i,0,-1),at(i+1,0,-1),at(i+1,0,1))
 for(const s of [-1,1]){
 for(let k=0;k<4;k++)face([wood,0x9a4426,0xcb803b,0x8d2917][k],at(i,k,s),at(i+1,k,s),at(i+1,k+1,s),at(i,k+1,s))
 // Painted diamonds wrap along the raised sheer of each hull.
 const inlay=(u:number,k:number)=>at(i,k,s).lerp(at(i+1,k,s),u).add(new V(s*.006,0,0))
 face(0x753320,inlay(0,3.05),inlay(1,3.05),inlay(1,3.86),inlay(0,3.86))
 const gem=(u:number,k:number)=>inlay(u,k).add(new V(s*.005,0,0))
 face(0xd18641,gem(.07,3.47),gem(.5,3.8),gem(.93,3.47),gem(.5,3.13))
 beam(at(i,4,s),at(i+1,4,s),.045,rope)
 for(const k of [1,2,3]){
  beam(at(i,k,s),at(i+1,k,s),.009,0x431e14)
  if(i%2===0){
   const nail=at(i,k+.36,s)
   add(new T.SphereGeometry(.017,8,6).translate(nail.x,nail.y,nail.z),0xe7ad51)
  }
 }
 }
 beam(at(i,4,-1),at(i,4,1),.009,0x502615)
 face(i%2?0x9d4d29:0xb96735,at(i,4,-1),at(i,4,1),at(i+1,4,1),at(i+1,4,-1))
 }
 }
 for(const z of [-1.25,1.25]){
 beam(new V(-1.85,.21,z),new V(-1.5,.64,z),.08,wood)
 beam(new V(-1.5,.64,z),new V(.84,.64,z),.085,wood)
 for(const x of [-1.45,-.6,.6])beam(new V(x-.09,.64,z),new V(x+.09,.64,z),.1,rope)
 }
 for(let i=-5;i<=5;i++)beam(new V(-1.46,.59,i*.19),new V(-.5,.59,i*.19),.08,i%2?0xca8041:0xe6ad61)
 // Twine wraps around the actual crosspieces, with knots above each joint.
 for(const z of [-1.25,1.25])for(const x of [-1.42,-.57,.57]){
  for(let j=-4;j<=4;j++){
   for(let strand=0;strand<3;strand++){
    const path=Array.from({length:96},(_,k)=>{
     const t=k*Math.PI/48,w=t*14+strand*Math.PI*2/3,r=.105+.006*Math.sin(w)
     return new V(x+j*.023+.006*Math.cos(w),.64+r*Math.sin(t),z+r*Math.cos(t))
    })
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),96,.0064,5,true),[0xc68b42,0xffda91,0xe6ae61][strand])
   }
  }
 }
 // Woven storage basket forward of the mast.
 for(let i=0;i<14;i++){
  const y=.535+i*.023
  add(new T.TorusGeometry(.185+i*.004,.015,7,32).rotateX(Math.PI/2).translate(.13,y,-.66),i%2?0xc7823a:0xe7b766)
 }
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7
  beam(new V(.13+.192*Math.cos(a),.53,-.66+.192*Math.sin(a)),new V(.13+.24*Math.cos(a),.85,-.66+.24*Math.sin(a)),.012,0x854624)
 }
 for(let i=0;i<5;i++)add(new T.SphereGeometry(.094,16,12).translate(.13+.137*Math.cos(i*2.51),.844+.025*(i%2),-.66+.137*Math.sin(i*2.51)),i%2?0xe85519:0xffb61c)
 const top=new V(-.32,5.95,0),base=new V(0,.5,0)
 beam(base,top,.09,wood,.05)
 beam(top,new V(0,.84,-2.62),.014,rope)
 beam(top,new V(.6,.65,1.25),.014,rope)
 beam(top,new V(-1.44,.65,-1.25),.017,rope)
 face(0xe7391c,top,new V(-1.57,5.69,.38),new V(-.9,5.64,.24),new V(-.3,5.52,0))
 // Coiled mooring line and lashings around the spars.
 for(let j=0;j<6;j++){
  const ring=new T.TorusGeometry(.192-j*.019,.012,8,48)
  add(ring.rotateX(Math.PI/2).translate(-.062,.59+.006*j,1.68),j%2?0xc18b54:0xf6c480)
 }
 for(const y of [.81,1.23,4.96,5.53]){
  for(let i=0;i<5;i++){
   const r=.115-y*.008
   add(new T.TorusGeometry(r,.014,5,16).rotateX(Math.PI/2).translate(-.058*(y-.5),y+i*.025,0),0xe9b16c)
  }
 }
 const group=new T.Group()
 function sail(u:number,v:number){
 const w=.055+3.43*(1-v**1.43)
 return new V(-.27*v+u*w,.97+4.6*v+u*(1-v)*1.38,-u*w*.36-.52*Math.sin(Math.PI*u)*(1-v))
 }
 beam(sail(0,0),sail(1,0),.055,wood)
 for(let i=0;i<20;i++)beam(sail(1,i/20),sail(1,(i+1)/20),.036,wood)
 group.add(weather(finish(),true))
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#f7ce8c';ctx.fillRect(0,0,768,1024)
 // Project the ochre spiral onto the tapered sail in cloth coordinates.
 ctx.strokeStyle='#b43923';ctx.lineCap='round'
 const uvPoint=(x:number,y:number)=>{
  let v=.42,u=.5
  for(let k=0;k<7;k++){
   u=x/(.055+3.43*(1-v**1.43))
   v=Math.max(0,(y-1.38*u)/(4.6-1.38*u))
  }
  return [768*u,1024*(1-v)] as const
 }
 let last=uvPoint(1.25,2.56)
 for(let i=1;i<=320;i++){
  const t=i/320,a=-1.21+t*12.64,r=.06+1.05*t
  const next=uvPoint(1.25+Math.cos(a)*r,2.56+Math.sin(a)*r*1.07)
  ctx.lineWidth=25+39*Math.sin(t*2.64)
  ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...next);ctx.stroke()
  last=next
 }
 ctx.beginPath();ctx.moveTo(...last)
 ctx.bezierCurveTo(580,900,390,914,237,965)
 ctx.lineWidth=38;ctx.stroke()
 ctx.strokeStyle='#864228';ctx.lineWidth=8;ctx.strokeRect(5,5,758,1014)
 for(let j=0;j<8;j++){
  ctx.fillStyle=j%2?'#71370e30':'#ffefb52a'
  ctx.fillRect(0,j*128,768,128)
  ctx.fillStyle='#65291377';ctx.fillRect(0,j*128,768,3)
 }
 // Overlapping seams, alternating threads and sunlight along the curved sail.
 for(let j=0;j<1024;j+=3){
  ctx.fillStyle=j%9?'#55200b13':'#fffffa24'
  ctx.fillRect(0,j,768,1)
 }
 for(let j=0;j<768;j+=4){
  ctx.fillStyle=j%96?'#7630080c':'#64210955'
  ctx.fillRect(j,0,j%96?1:3,1024)
  if(j%96===0){
   ctx.fillStyle='#fff5bb99';ctx.fillRect(j+3,0,2,1024)
  }
 }
 const shade=ctx.createLinearGradient(0,0,768,110)
 shade.addColorStop(0,'#81350866');shade.addColorStop(.34,'#fff9d41a')
 shade.addColorStop(.68,'#ffba3e2a');shade.addColorStop(1,'#6c1a0866')
 ctx.fillStyle=shade;ctx.fillRect(0,0,768,1024)
 for(const x of [15,752]){
  ctx.strokeStyle='#ffdb92';ctx.lineWidth=2;ctx.setLineDash([7,5])
  ctx.beginPath();ctx.moveTo(x,20);ctx.lineTo(x,1016);ctx.stroke()
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
 const cloth=new T.PlaneGeometry(1,1,60,60)
 const {position,uv}=cloth.attributes
 for(let i=0;i<position.count;i++)position.setXYZ(i,...sail(uv.getX(i),uv.getY(i)).toArray())
 cloth.computeVertexNormals()
 const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
  shader.uniforms.clock=time;shader.uniforms.motion=hull
  shader.uniforms.storm=storm;shader.uniforms.night=night
  shader.fragmentShader='uniform float storm,night;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 q=vMapUv;
   float lamp=exp(-length((q-vec2(.02,.71))*vec2(6.,8.)));
   vec2 thread=q*vec2(242.,326.);
   float weave=sin(thread.x*6.283)*cos(thread.y*6.283);
   outgoingLight*=.93+.06*sin(q.x*41.+q.y*4.)+.14*weave*(1.-smoothstep(.25,.78,max(fwidth(thread.x),fwidth(thread.y))));
   float billow=.68+.32*sin(q.x*3.14)+.085*sin(q.x*34.+q.y*3.);
   outgoingLight*=mix(vec3(1.),vec3(.21,.25,.48),night);
   outgoingLight*=mix(vec3(1.),vec3(.19,.26,.36)*billow+vec3(1.38,.55,.12)*lamp,storm);
   #include <opaque_fragment>
  `)
  shader.vertexShader='uniform vec4 motion;uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float slack=1.-smoothstep(0.,12.,motion.w);
   float wind=sin(motion.z+.66+sin(clock*.4)*.24);
   float sailMask=sin(uv.x*3.14159)*sin(uv.y*3.14159);
   transformed.z+=sailMask*(.11*wind+.18*slack+.036*sin(uv.y*29.-clock*4.)*slack);
   transformed.z+=.016*sin(uv.y*35.+uv.x*12.+clock)*sin(uv.x*3.14159);
   transformed.z+=sin(uv.x*3.14159)*sin(uv.y*3.14159)*(.12*sin(clock*2.6+uv.y*5.)+.04*sin(uv.y*21.-clock*4.));
  `)
 }
 group.add(new T.Mesh(cloth,material))
 return group
}
// Each tree crown is painted once, then tinted and scaled for its altitude.
function canopyMap(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d')!
 for(let n=0;n<110;n++){
  const a=rand()*Math.PI*2,r=Math.sqrt(rand())
  const lobe=.84+.11*Math.cos(5*a)+.08*Math.sin(8*a+.6)
  const x=127+111*r*lobe*Math.sin(a),y=135+85*r*lobe*Math.cos(a)
  const shade=183-y*.65+rand()*62+16*Math.cos(a*5)
  for(let j=0;j<44;j++){
   const b=rand()*6.28,dx=Math.cos(b)*rand()*25,dy=Math.sin(b)*rand()*23
   const l=shade-dy*2.5+rand()*70-29
   c.fillStyle='rgb('+l+','+(l+10)+','+(l+4)+')'
   c.beginPath();c.ellipse(x+dx,y+dy,2.5+rand()*5,.9+rand()*2.4,b,0,7);c.fill()
  }
 }
 return new T.CanvasTexture(canvas)
}
const canopy=canopyMap()
function palm(x:number,y:number,z:number,h:number,limit=Infinity){
 const lean=new V(rand()-.5,0,rand()-.5).multiplyScalar(h*.65)
 // Lean shoreline trunks along the beach instead of out into the channel.
 const tip=new V(x,0,z).add(lean)
 if(tip.length()>limit)lean.copy(tip.setLength(limit)).sub(new V(x,0,z))
 const stem=(u:number)=>new V(x,y+h*u,z).addScaledVector(lean,Math.sin(u*1.7))
 for(let j=0;j<12;j++){
  const r=h*(.034-.014*j/12)
  beam(stem(j/12),stem((j+1)/12),r,j%2?0x895138:0xa86a42,r*.86)
 }
 const crown=stem(1)
 const blades:number[]=[],tints:number[]=[]
 function triangle(a:T.Vector3,b:T.Vector3,c:T.Vector3,tint:T.Color){
  blades.push(...a.toArray(),...b.toArray(),...c.toArray())
  for(const k of [.62,.96,1.25])tints.push(tint.r*k,tint.g*k,tint.b*k)
 }
 for(let i=0;i<13;i++){
  const a=i*2.4,dir=new V(Math.sin(a),0,Math.cos(a)),side=new V(dir.z,0,-dir.x)
  const rise=rand()*.72
  const mid=(u:number)=>crown.clone().addScaledVector(dir,h*u*(.54+.067*Math.sin(i*4+x)))
    .addScaledVector(side,.031*h*Math.sin(u*4+i)*u)
    .add(new V(0,h*((.4+rise)*u-.78*u*u),0))
  const col=new T.Color([0x87bd29,0x439b36,0x176537,0xb9cf38][i%4])
  // Keep the per-frond seed sequence independent of leaflet density.
  const widths=Array.from({length:26},()=>.8+.3*rand())
  for(let j=0;j<25;j++){
   const u=j/25,v=u+.04
   const root=mid(u),next=mid(v)
   const edge=root.clone().addScaledVector(side,h*.011*(1-u))
   triangle(root,edge,next,col)
   for(const s of [-1,1]){
    const spread=Math.sin(Math.PI*(u+.02))**.67*widths[(j+(s+1)*6)%26]
    const tip=mid(u+.04+.096*spread)
      .addScaledVector(side,s*.128*h*spread)
    tip.y-=h*spread*(.073+.025*Math.sin(j*4+i))
    const bend=root.clone().lerp(tip,.51)
    bend.y+=h*.015*spread
    const ridge=bend.clone().addScaledVector(dir,.026*h)
    triangle(root,next,ridge,col)
    triangle(root,ridge,bend,col)
    triangle(bend,ridge,tip,col)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(blades,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 geometry.computeVertexNormals()
 parts.push(geometry)
}
export function island(x:number,z:number,r:number,h:number){
 const group=new T.Group()
 const trees:number[]=[],colors:number[]=[],sizes:number[]=[]
 function tree(X:number,Y:number,Z:number,size:number,col:number){
  trees.push(X,Y,Z);sizes.push(size)
  colors.push(...new T.Color(col).toArray())
 }
 // Ease protruding rock shoulders into the island footprint. Apply the
 // same mapping to both levels of detail and their tree anchors.
 function coast(p:T.Vector3){
  const d=Math.hypot(p.x,p.z)/r
  if(d>.90){
   const scale=(.90+.10*Math.tanh((d-.90)*10))/d
   p.x*=scale;p.z*=scale
  }
  return p
 }
 // Continuous volcanic spurs. Low-frequency buttresses taper into rounded
 // summits, with finer grooves and horizontal shelves cut across the flanks.
 const cliffs:T.BufferGeometry[]=[],distant:T.BufferGeometry[]=[]
 for(let i=0;i<9;i++){
  const a=i*2.4,b=i===0?0:.28+rand()*.3
  const X=r*b*Math.sin(a),Z=r*b*Math.cos(a),H=h*(1-b*.84)*(i?(.46+rand()*.59):1)
  const w=r*(.24+rand()*.16),tilt=w*(rand()-.5)*.64
  const phase=rand()*7
  const rock=(u:number,v:number)=>{
   const theta=v*Math.PI*.5,q=Math.sin(theta)
   // Drainage grooves converge toward the summit and open into talus fans.
   const channel=u+phase*.18+.074*Math.sin(q*3.8+phase)+.022*Math.sin(q*11+u*3)
   const ribs=Math.abs(Math.sin(6*channel))
   const gully=(1-ribs**.52)*(.13+.14*Math.sin(phase+u*3)**2)
   const flutes=.058*Math.cos(13*channel+q)+.032*Math.sin(21*channel-2*q)
   const ridges=.17*Math.sin(5*u+phase+q)+.105*Math.cos(11*u+q*2)+.085*ribs**.45+.036*Math.sin(17*u+q*5)
   const shelf=.026*Math.tanh(4*Math.cos(q*28+Math.sin(4*u+phase)))+.014*Math.sin(58*q+u*7)
   const shoulder=.081*Math.sin(8*q+phase+Math.cos(3*u))+.054*Math.cos(16*q+phase+u)
   const spine=(.001+Math.cos(theta)**1.39)*(1.54-.70*q+shoulder)
   const radius=w*(1+ridges+shelf+(flutes-gully)*(.55+.45*q))*spine
   const y=H*q*(i===0?1.18:1.06)*(1+(.062*Math.sin(3*u+phase)+.028*Math.sin(8*u))*Math.cos(theta))-.42
   return coast(new V(X+radius*Math.sin(u)+tilt*q+w*.14*q*q*Math.sin(phase+3*q),y,Z+radius*Math.cos(u)+w*.18*q*q*Math.cos(phase)))
  }
  const g=surface(i===0?104:52,i===0?56:28,rock)
  const rgb=[]
  const n=g.attributes.normal,p=g.attributes.position
  for(let k=0;k<n.count;k++){
   const green=T.MathUtils.smoothstep(n.getY(k)+p.getY(k)/H*.28,.49,1)
   const c=new T.Color(0x52454b).lerp(new T.Color(0x638b24),green)
   c.multiplyScalar(.91+.16*Math.sin(p.getY(k)*2+p.getX(k)*.24))
   rgb.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  cliffs.push(g)
  const low=surface(i===0?28:16,i===0?14:8,rock)
  const tint=[]
  for(let j=0;j<low.attributes.normal.count;j++){
   const f=T.MathUtils.smoothstep(low.attributes.normal.getY(j)+low.attributes.position.getY(j)/H*.28,.45,.94)
   tint.push(.115,.063+.18*f,.045)
  }
  low.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  distant.push(low)
  for(let j=0;j<24;j++){
   rand()
   for(const k of [1,3,5,6,7,8]){
    const chance=rand(),angle=(j+.44*Math.sin(13*j+i*5+k))*Math.PI/12
    const level=(k+.36+.56*Math.sin(j*7.33+phase+k))/9
    const pt=rock(angle,Math.asin(level)*2/Math.PI)
    // Keep the exposed vertical faces bare. Group small trees on shoulders.
    const forest=Math.sin(angle*3+phase+level*4)+Math.sin(angle*5-level*2)
    const foot=rock(angle,Math.asin(level-.065)*2/Math.PI)
    const run=Math.hypot(foot.x-pt.x,foot.z-pt.z)
    if(k>1&&(forest<-.51||run<(pt.y-foot.y)*.42))continue
    const scale=w*(.17+.17*chance)*(1.16-.48*level)
    for(let l=0;l<3;l++){
     const anchor=l?rock(angle+.078*l,Math.asin(level+.012*l)*2/Math.PI):pt
     anchor.x+=(X-anchor.x)*.045
     anchor.z+=(Z-anchor.z)*.045
     tree(anchor.x,anchor.y+scale*.044,anchor.z,scale*(1-.125*l),[0x368433,0x145c39,0x64912b][(i+j+l)%3])
    }
   }
  }
 }
 group.add(weather(new T.Mesh(mergeGeometries(cliffs),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))))
 const ridge=group.children[0] as T.Mesh
 const low=weather(new T.Mesh(mergeGeometries(distant),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 low.visible=false;group.add(low)
 // Extend the shelf below the troughs, with a shallow crown under the trees.
 add(surface(84,18,(a,v)=>{
  const radial=(1.002-.07*v-.929*v**7)*r*(1+.023*Math.sin(a*7)+.016*Math.cos(a*13))
  return coast(new V(radial*Math.sin(a),-3.6*(1-v)**5+r*.048*v,radial*Math.cos(a)))
 }),0xd9af77)
 group.add(weather(finish()))
 for(let i=0;i<220;i++){
  const a=rand()*6.28,b=.38+rand()*.46,X=r*b*Math.sin(a),Z=r*b*Math.cos(a)
  const size=r*(.088+rand()*.19)
  tree(X,r*.025+size*.21,Z,size,[0x00614b,0x24803e,0x5a971e,0x105b40,0x8ba425][i%5])
  if(i%17===0)palm(r*.895*Math.sin(a),-r*.012,r*.895*Math.cos(a),Math.min(r*.56,10)*(.68+rand()*.64),r*.96)
  if(i%9===0){
   const d=r*(.023+rand()*.064)
   const phase=rand()*6
   add(surface(24,13,(u,v)=>{
    const t=Math.PI*(v-.5)
    const bulge=d*(.99+.094*Math.sin(u*4+phase+t)+.058*Math.sin(u*7-t*3))*Math.cos(t)**.72
    return coast(new V(r*.96*Math.sin(a)+bulge*1.38*Math.sin(u),d*(Math.sin(t)+Math.cos(t)*.16*Math.cos(u)),r*.96*Math.cos(a)+bulge*Math.cos(u)))
   }),0x635662)
  }
 }
 // Flowering beach plants along the water-facing half of the island.
 for(let i=0;i<56;i++){
  const a=(x>0?-1:1)*Math.PI*.5+1.63*((i+.3)/28-1)+.046*Math.sin(i*8.4)
  const radius=r*(.914+.028*Math.cos(i*3.7))
  const base=new V(radius*Math.sin(a),r*.035,radius*Math.cos(a))
  const scale=Math.min(1.47,r*.094)*(.8+.26*Math.sin(i*4))
  // Small flower sprays sit just above the shore leaves in alternating bunches.
  if(i%5===1||i%7===3){
   for(let j=0;j<4;j++){
    const axis=new V(Math.sin(a+j*1.88)*.35,.74+.18*Math.cos(j*5+i),Math.cos(a+j*1.88)*.35)
    const center=base.clone().addScaledVector(axis,scale)
    beam(base,center,.014,0x3c7428)
    for(let k=0;k<5;k++){
     const t=k*1.25664+i+j
     const side=new V(Math.cos(a),0,-Math.sin(a)).multiplyScalar(Math.sin(t))
     side.y=Math.cos(t)
     const tip=center.clone().addScaledVector(side,.154*scale)
     const mid=center.clone().lerp(tip,.58).addScaledVector(new V(Math.sin(a),0,Math.cos(a)),.055*scale)
     const width=new V(Math.cos(a)*Math.cos(t),-Math.sin(t),-Math.sin(a)*Math.cos(t)).multiplyScalar(.074*scale)
     face(i%2?0xff3752:0xff771d,center,mid.clone().add(width),tip,mid.clone().sub(width))
    }
    add(new T.SphereGeometry(.049,7,4).translate(center.x,center.y,center.z),0xffc032)
   }
  }
  // Clusters follow the shelf and leave occasional strips of open sand.
  for(let k=0;k<4;k++){
   const angle=a+.038*Math.sin(k*4.2+i)
   const reach=r*(.918+.038*Math.sin(k*2.4+i*.7))
   const size=scale*(.08+.12*(.5+.5*Math.sin(k*7+i)))
   const pebble=new T.IcosahedronGeometry(size,1)
   pebble.scale(1.45,.77,1).rotateY(k*6.1+i)
   add(pebble.translate(reach*Math.sin(angle),r*.031,reach*Math.cos(angle)),k%2?0x756151:0x514847)
  }
  for(let j=0;j<14;j++){
   const b=j*2.4+i,crown=j>8&&i%4===0
   const reach=crown?.26:.82
   const tip=base.clone().addScaledVector(new V(Math.cos(b)*reach,(crown?1.42:.56)+.19*Math.sin(b*2),Math.sin(b)*reach),scale)
   const root=crown?base.clone().add(new V(0,scale*.64,0)):base
   const mid=root.clone().lerp(tip,.56);mid.y+=scale*(crown?.12:.38)
   const side=new V(-Math.sin(b),0,Math.cos(b)).multiplyScalar(scale*(crown?.078:.135))
   const color=crown?[0xf7316d,0xff80a3,0xf91956][j%3]:[0x168747,0x87b81b,0x116c40][j%3]
   const fold=mid.clone();fold.y-=scale*.08
   face(color,root,fold.clone().add(side),tip,mid)
   face(crown?0xf0502a:0x398541,root,mid,tip,fold.clone().sub(side))
  }
 }
 group.add(weather(finish()))
 const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry()
 geo.setIndex(quad.index)
 geo.setAttribute('position',quad.attributes.position)
 geo.setAttribute('uv',quad.attributes.uv)
 geo.instanceCount=sizes.length
 geo.setAttribute('centerPos',new T.InstancedBufferAttribute(new Float32Array(trees),3))
 geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(colors),3))
 geo.setAttribute('size',new T.InstancedBufferAttribute(new Float32Array(sizes),1))
 const foliage=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{...shadeUniforms,storm,night,leaves:{value:canopy},clock:time},side:T.DoubleSide,
  vertexShader:`
   attribute vec3 centerPos,tint;attribute float size;
   varying vec2 v;varying vec3 color;varying float depth;varying vec3 place;
   uniform float clock,storm;
   void main(){
    vec4 p=modelViewMatrix*vec4(centerPos,1.);
    p.xy+=position.xy*size*vec2(.88+.17*sin(centerPos.z*8.),1.+.14*cos(centerPos.x*9.));
    p.x+=sin(clock*1.4+centerPos.x*2.+centerPos.z)*size*(.018+.059*storm)*uv.y*uv.y;
    place=(modelMatrix*vec4(centerPos,1.)).xyz+vec3(position.xy*size,size*.29);depth=-p.z;gl_Position=projectionMatrix*p;v=uv;color=tint;
   }`,
  fragmentShader:shadeGLSL+`
   uniform float storm,night,airDensity;
   varying vec2 v;varying vec3 color;varying float depth;uniform sampler2D leaves;varying vec3 place;
   void main(){
    vec4 tex=texture2D(leaves,v);if(tex.a<.45)discard;
    float shape=max(0.,1.-dot(v-.5,v-.5)*4.);
    float light=tex.g*(.31+1.21*v.y+.19*v.x+.31*shape);
    light*=.59+.41*smoothstep(.0,.47,v.y);
    vec3 c=color*light+vec3(.004,.014,.033)+vec3(.125,.09,.002)*pow(light,3.);
    float sun=pow(max(dot(normalize(place-cameraPosition),normalize(vec3(-.48,.51,-1.))),0.),16.);
    float patches=canopyLight(place+vec3(-.3,.46,-.65));
    c*=.46+.54*shape+.22*v.y;
    c+=vec3(.18,.136,.018)*pow(max(0.,tex.g*v.y),2.)*patches;
    c*=vec3(.86,.96,.81)*(.45+.61*patches);
    c=mix(c,vec3(.045,.128,.042),smoothstep(96.,240.,depth)*.32);
    c+=vec3(.009,.023,.038)+vec3(.41,.25,.036)*pow(tex.g*v.y,3.)*(.22+.62*patches+sun*.6);
    c+=vec3(.82,.35,.098)*sun*smoothstep(9.,105.,depth)*.15;
    c+=.31*sunMist(place,(1.-storm)*(1.-night));
    c*=mix(vec3(1.),vec3(.28,.42,.44),storm);
    c*=mix(vec3(1.),vec3(.045,.088,.24),night);
    float density=airDensity;
    gl_FragColor=vec4(mix(c,mix(vec3(.332,.69,.856),vec3(.036,.067,.122),storm+night),1.-exp(-density*density*depth*depth)),1.);
    #include <colorspace_fragment>
   }`
 }))
 geo.boundingSphere=new T.Sphere(new V(0,h*.5,0),r+h*.65)
 const beach=group.children.at(-1)!
 // Shadow atlas needs the ridge outline and tree crowns. Keep detailed
 // beach and rock buffers off the GPU until the player approaches.
 beach.userData.fine=true
 beach.layers.set(1)
 ridge.userData.fine=true
 low.userData.silhouette=true
 group.add(foliage);group.position.set(x,0,z)
 group.userData.detail=(distance:number,fast:boolean)=>{
  const near=distance<(fast?41:72)+storm.value*36
  ridge.visible=near;low.visible=!near
  beach.visible=true
  foliage.visible=true
 }
 return group
}
// A weathered bridge spans the two headlands at the lagoon mouth.
// The broad feet sit inside the existing islands, outside the steering limits.
export function seaArch(){
 const group=new T.Group()
 const section=(a:number,v:number)=>{
  const t=v*Math.PI
  const flute=.13*Math.sin(a*6+t*7)+.062*Math.sin(a*11-t*16)+.043*Math.cos(22*a+3*t)
  const shelf=.095*Math.sin(t*25+a*2)+.045*Math.sin(t*49+4*a)
  const radius=(3.65+6.3*Math.cos(t)**2+1.12*Math.sin(5*t+.7))*(1+flute+shelf)
  return new V(1+(31+radius*Math.cos(a))*Math.cos(t),
    -1.3+(18.6+radius*.79*Math.cos(a))*Math.sin(t)+1.22*Math.sin(4*t),
    -60+4*Math.cos(t)-radius*Math.sin(a)*1.11+Math.sin(6*t))
 }
 const bridge=surface(76,144,section)
 const p=bridge.attributes.position,n=bridge.attributes.normal
 const color=new T.Color(),rgb=[]
 for(let i=0;i<p.count;i++){
  const height=p.getY(i)
  color.set(0x88624a).lerp(new T.Color(0x55822c),T.MathUtils.smoothstep(n.getY(i),.4,.86))
  color.multiplyScalar(.84+.15*Math.cos(height*2+p.getX(i)*.27))
  rgb.push(color.r,color.g,color.b)
 }
 bridge.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 group.add(weather(new T.Mesh(bridge,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))))
 for(let j=0;j<78;j++){
  const v=.14+.72*j/77
  const ledge=section(-.24-rand()*.48,v)
  const r=.55+rand()*1.25
  blob(ledge.x,ledge.y,ledge.z,1.27*r,.89*r,r,j%3?0x416d2a:0x758c32)
  if(j%9===1)palm(ledge.x,ledge.y-.4,ledge.z,2.7+rand()*3.2)
  const start=section(-1.18,v)
  const len=rand()**2*4+.4
  for(let i=0;i<len;i+=.36){
   const q=new V(start.x+Math.sin(i*2+j)*.18,start.y-i,start.z+.13*i)
   const s=i%1<.5?1:-1
   face(0x437732,q,new V(q.x+.35*s,q.y-.23,q.z+.1),new V(q.x,q.y-.64,q.z+.08))
  }
 }
 group.add(weather(finish()))
 return group
}
export function hangingGarden(){
 for(const s of [-1,1]){
  for(let i=0;i<44;i++){
   const x=s*(2.35+rand()*4.5),y=12.9-Math.abs(x)*.33+rand()*.58
   const z=-1.35+Math.abs(x)*.29
   blob(x,y,z,.4+rand(),.48+rand()*.6,.94,rand()>.45?0x688c2a:0x315932,1)
   const length=rand()*7+1.8
   for(let j=0;j<length;j+=.2){
    const xx=x+.15*Math.sin(j*2+x),zz=z+.49+Math.sin(Math.min(1,j/4)*1.57)*1.25
    const p=new V(xx,y-j,zz)
    beam(p,new V(xx,y-j-.26,zz),.021,0x3e6538)
    const w=(rand()-.5)*.77
    const tint=rand()>.6?0x91bc24:0x21803b
    const tip=new V(xx+w*.94,y-j-.29,zz+.23+.13*Math.cos(j*8))
    const center=p.clone().lerp(tip,.42)
    const ridge=center.clone();ridge.z+=.085
    const left=center.clone().add(new V(-.11,-w*.28,-.046))
    const right=center.clone().add(new V(.11,w*.28,.02))
    face(tint,p,left,tip,ridge)
    face(0x408919,p,ridge,tip,right)
    if(Math.sin(i*36+j*15)>.982&&j>1){
     for(let k=0;k<5;k++){
      const a=k*Math.PI*.4
      const petal=new T.SphereGeometry(1,7,5).scale(.055,.094,.043).rotateZ(a)
      add(petal.translate(tip.x-.076*Math.sin(a),tip.y+.076*Math.cos(a),tip.z+.053),k%2?0xff2042:0xff5065)
     }
     blob(tip.x,tip.y,tip.z+.099,.045,.045,.047,0xffcd29)
    }
   }
  }
  for(let i=0;i<21;i++)blob(s*(2.7+rand()*4),.18,rand()*2+.5,.45+rand(),rand()*1.7,.87,0x564659,1)
 }
 return weather(finish())
}
export function gull(){
 const bird=new T.Group()
 blob(0,0,0,.1,.115,.32,0xfffafa,1)
 blob(0,.07,-.25,.1,.1,.12,0xffffff,1)
 beam(new V(0,.06,-.34),new V(0,.04,-.47),.044,0xf29312,.005)
 for(const side of [-1,1])face(0xeeeeec,new V(0,0,.2),new V(side*.19,.03,.52),new V(side*.05,0,.15))
 bird.add(finish())
 for(const s of [-1,1]){
 face(0xfff9ee,new V(0,0,-.16),new V(s*.52,.14,-.21),new V(s*.66,.1,.05),new V(0,0,.21))
 face(0x343548,new V(s*.52,.14,-.21),new V(s*1.04,-.08,.22),new V(s*.66,.1,.05))
 for(let j=0;j<5;j++){
   face(j>2?0x333454:0xeeeeec,new V(s*.58,.12,-.16+j*.046),new V(s*(1.05-j*.066),-.077+j*.021,.18+j*.05),new V(s*.62,.1,-.04+j*.045))
  }
  bird.add(finish())
 }
 return bird
}
