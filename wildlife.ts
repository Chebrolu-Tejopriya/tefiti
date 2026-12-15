import * as T from 'three'
import {surface} from './sculpt'
import {wave,night,storm} from './ocean'
import {clear,type Point} from './helm'

// The pod keeps its own course once a jump begins. Steering the canoe can't
// drag the animals through the air or move the splash back onto the bow.
function spinner(){
 const animal=new T.Group(),body=new T.Group(),tail=new T.Group()
 animal.add(body);body.add(tail);tail.position.z=.67
 const skin=new T.MeshStandardMaterial({color:0x416a86,roughness:.26,side:T.DoubleSide})
 const white=new T.MeshStandardMaterial({color:0xe3edea,roughness:.36})
 const eye=new T.MeshStandardMaterial({color:0x061922,roughness:.1})
 const sphere=new T.SphereGeometry(1,20,16)
 function part(group:T.Group,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number){
  const mesh=new T.Mesh(sphere,m);mesh.position.set(x,y,z);mesh.scale.set(a,b,c);group.add(mesh);return mesh
 }
 const hull=surface(28,38,(a,v)=>{
  const w=(.23+.15*(1-v))*Math.pow(Math.sin(Math.PI*v),.56)
  return new T.Vector3(w*Math.cos(a),w*Math.sin(a)*1.12+.11*Math.sin(Math.PI*v),v*2.23-1.12)
 })
 body.add(new T.Mesh(hull,skin))
 part(body,white,0,-.069,-.23,.249,.214,.83)
 part(body,skin,0,.009,-1.11,.139,.103,.344)
 part(body,white,0,-.041,-1.129,.133,.067,.329)
 const dorsal=surface(14,14,(a,t)=>new T.Vector3(.063*(1-t)*Math.cos(a),.35+.45*t,.12+.41*t*t+.235*(1-t)*Math.sin(a)))
 body.add(new T.Mesh(dorsal,skin))
 part(tail,skin,0,.017,.44,.121,.136,.51)
 for(const s of [-1,1]){
  part(body,eye,s*.208,.11,-.783,.028,.032,.038)
  const fin=part(body,skin,.35*s,-.081,-.25,.098,.044,.39)
  fin.rotation.set(.29,s*.71,0)
  const fluke=part(tail,skin,s*.214,.02,.84,.31,.05,.115)
  fluke.rotation.y=-s*.41
 }
 return {animal,tail}
}

export function wildlife(scene:T.Scene){
 const pod=new T.Group();scene.add(pod)
 const dolphins=[spinner(),spinner(),spinner()]
 dolphins.forEach(d=>pod.add(d.animal))
 const geometry=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(3*180),3)
 geometry.setAttribute('position',attr)
 const spray=new T.Points(geometry,new T.PointsMaterial({color:0xd4f8ff,transparent:true,opacity:.77,size:.09,depthWrite:false}))
 spray.frustumCulled=false;pod.add(spray)
 const lights=new T.BufferGeometry(),stars=new T.BufferAttribute(new Float32Array(3*470),3)
 lights.setAttribute('position',stars)
 const plankton=new T.Points(lights,new T.PointsMaterial({color:0x82fdff,transparent:true,opacity:.92,size:.094,blending:T.AdditiveBlending,depthWrite:false}))
 plankton.frustumCulled=false;scene.add(plankton)
 let next=0,start=-20,angle=0,origin={x:0,z:0}
 return (t:number,boat:Point,heading:number,speed:number,active:boolean,lead:Point)=>{
  plankton.visible=night.value>.02
  if(plankton.visible){
   plankton.material.opacity=.92*night.value
   for(let i=0;i<stars.count;i++){
    const phase=t*.52+i*2.399
    const r=(i%67)*.235,dx=Math.cos(phase)*r
    stars.setXYZ(i,lead.x+dx,1+.73*Math.sin(phase*4)+Math.cos(i*86.43),lead.z-6+r*Math.sin(phase))
   }
   stars.needsUpdate=true
  }
  if(active&&speed>4&&storm.value<.5&&night.value<.1&&t>next){
   next=t+2
   const side=Math.sin(t)>0?1:-1
   const s=Math.sin(heading),c=Math.cos(heading)
   const p={x:boat.x+s*6+c*side*6,z:boat.z-c*6+s*side*6}
   if(clear(p,{x:p.x+24*s,z:p.z-24*c},9)){
    start=t;next=t+17;angle=heading;origin=p
   }
  }
  pod.visible=active&&t-start<3.6
  if(!pod.visible)return
  const s=Math.sin(angle),c=Math.cos(angle)
  dolphins.forEach(({animal,tail},i)=>{
   const elapsed=t-start-i*.47
   animal.visible=elapsed>=0&&elapsed<2.25
   const along=elapsed*10,across=(i-1)*2
   const x=origin.x+s*along+c*across,z=origin.z-c*along+s*across
   const u=elapsed-1.1
   const avoid=1-T.MathUtils.smoothstep(Math.hypot(x-boat.x,z-boat.z),4.5,6)
   animal.position.set(x,wave(x,z,t)+2.05-4.93*u*u-5.5*avoid,z)
   animal.rotation.set(Math.atan2(-9.86*u,10),-angle,.19*Math.sin(u*4),'YXZ')
   tail.rotation.x=.45*Math.sin(elapsed*8.1)
   for(let j=0;j<60;j++){
    const at=j<30?.46:1.74,age=elapsed-at
    const a=j*2.4,r=age*(.36+1.9*Math.sin(j))
    const X=origin.x+s*at*10+c*across+Math.cos(a)*r,Z=origin.z-c*at*10+s*across+Math.sin(a)*r
    const h=age*(3.8+2*Math.sin(4*j))-5*age*age
    attr.setXYZ(60*i+j,X,age<0||h<0?-8:wave(X,Z,t)+h,Z)
   }
  })
  attr.needsUpdate=true
 }
}
