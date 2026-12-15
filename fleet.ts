import * as T from 'three'
import {wave} from './ocean'
import {batch,surface} from './sculpt'
import {dist,type Point} from './helm'

function fishingBoat(mark:number){
 const boat=new T.Group()
 const wood=new T.MeshStandardMaterial({color:0x793a20,side:T.DoubleSide})
 const rope=new T.MeshStandardMaterial({color:0xe8b566})
 const V=T.Vector3
 function spar(a:T.Vector3,b:T.Vector3,width:number,m=wood){
  const mesh=new T.Mesh(new T.CylinderGeometry(width,width,a.distanceTo(b),8),m)
  mesh.position.lerpVectors(a,b,.5)
  mesh.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize())
  boat.add(mesh)
 }
 for(const side of [0,1]){
  const hull=surface(16,40,(a,t)=>{
   const r=(side?.13:.48)*Math.sin(t*Math.PI)**.59
   return new V(Math.sin(a)*r-side*1.72,.11+Math.cos(a)*r*.92+(t-.5)**4*(side?3:12),(t-.5)*(side?4.1:6.2))
  })
  boat.add(new T.Mesh(hull,wood))
 }
 for(const s of [-1,1])spar(new V(-1.72,.23,s*1.2),new V(.47,.51,s*1.2),.066,rope)
 const mast=new V(-.24,5.16,0)
 spar(new V(0,.22,0),mast,.069)
 spar(mast,new V(0,.75,-3),.019,rope)
 const geo=new T.PlaneGeometry(1,1,32,28),{uv,position}=geo.attributes
 const colors=[]
 const cream=new T.Color(0xffdea4),red=new T.Color(mark)
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i)
  const w=u*2.96*(1-v**1.6)
  position.setXYZ(i,w-.24*v,.98+v*4.14+.96*u*(1-v),-.18*w-.48*Math.sin(u*Math.PI)*(1-v))
  const d=Math.abs(v-.35-.05*Math.sin(16*u))
  colors.push(...(d<.04||d>.073&&d<.1||v<.035||u>.945?red:cream).toArray())
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 boat.add(new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x4f371c})))
 const lamp=new T.Mesh(new T.SphereGeometry(.19,12,10),new T.MeshBasicMaterial({color:0xffd579}))
 lamp.position.set(0,.95,-2.8);boat.add(lamp)
 const crew:T.Group[]=[]
 const circle=new T.SphereGeometry(1,14,10)
 function detail(g:T.Group,color:number,p:number[],r:number[]){
  const item=new T.Mesh(circle.clone(),new T.MeshBasicMaterial({color}))
  item.position.fromArray(p);item.scale.fromArray(r);g.add(item);return item
 }
 for(const z of [-1.36,1.2]){
  const person=new T.Group(),row=new T.Group()
  person.position.set(0,.64,z);boat.add(person);crew.push(person)
  const skin=z>0?0xa95531:0xb97149
  detail(person,mark,[0,.02,0],[.28,.19,.32])
  detail(person,skin,[0,.39,0],[.248,.388,.169])
  detail(person,0xffdb93,[0,.21,0],[.258,.088,.179])
  detail(person,skin,[0,.81,-.045],[.183,.225,.2])
  detail(person,0x251719,[0,.89,.026],[.21,.211,.205])
  for(let j=0;j<8;j++)detail(person,0x291919,[.156*Math.sin(j*2.4),.98,.115*Math.cos(j*2.4)],[.086,.106,.094])
  detail(person,mark,[0,.89,-.01],[.213,.054,.219])
  detail(person,0x281414,[0,1.09,.074],[.113,.094,.1])
  for(const side of [-1,1]){
   detail(person,skin,[.125*side,.02,-.35],[.094,.103,.31])
   detail(person,skin,[.205*side,.45,-.133],[.095,.104,.22]).rotation.x=-.31
   detail(row,skin,[.29*side,-.04,-.057],[.076,.21,.083]).rotation.z=.6*side
   detail(row,skin,[.37*side,-.14,-.134],[.086,.088,.092])
  }
  const paddle=detail(row,0xb76d34,[.41,-.188,-.28],[.036,.036,1.04])
  paddle.rotation.y=-.54
  detail(row,0xf2bd69,[.85,-.18,-1.02],[.127,.036,.36]).rotation.y=-.54
  batch(person);batch(row)
  row.position.set(0,.54,-.26);person.add(row);person.userData.oar=row
 }
 return {boat,crew}
}
export function fleet(scene:T.Scene){
 const groups=[0xa7381b,0x15776c,0xc47722,0x914534,0x127778].map(fishingBoat)
 scene.add(...groups.map(g=>g.boat))
 return (p:Point,t:number,lit:boolean,home:number,companion:boolean)=>{
  groups.forEach(({boat:g,crew},i)=>{
   const lead=home>=0
   const side=i%2?-1:1,n=Math.floor(i/2)
   const x=lead?side*(6.1+n*4.4):i===0?-6:side*(14+n*12)
   const z=lead?32-home*(companion?5.4:5.9)+n*6+i%2*2:-280-i*6+.32*Math.cos(t*.3+i)
   g.visible=lead||lit&&dist(p,{x,z})<100&&i<2
   if(!g.visible)return
   for(const person of crew){
    const phase=t*2.44+i*.36+person.position.z*.09
    person.rotation.x=.16+.18*Math.sin(phase)
    person.userData.oar.rotation.x=-.9+.52*Math.sin(phase+.42)
    person.userData.oar.rotation.y=.27*Math.cos(phase)
   }
   const sway=(lead?.6:.25)*Math.sin(t*.74+i)
   g.position.set(x+sway,wave(x,z,t),z)
   g.rotation.set(Math.atan2(wave(x,z-1.8,t)-wave(x,z+1.8,t),3.6),lead?side*.16:Math.PI+.14*sway,.087*Math.sin(t*1.62+i),'YXZ')
  })
 }
}

