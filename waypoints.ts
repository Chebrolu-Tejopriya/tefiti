import * as T from 'three'
import {wave} from './ocean'

const lamps=[{at:253,x:-4},{at:278,x:4},{at:303,x:-3}]
const turns=[{at:458,x:-5},{at:491,x:5}]
export function waypoints(scene:T.Scene){
 const root=new T.Group()
 scene.add(root)
 const amber=new T.MeshBasicMaterial({color:0xffce52,fog:false})
 const aqua=new T.MeshBasicMaterial({color:0x62fff0,fog:false})
 const ring=new T.TorusGeometry(2.7,.075,8,64)
 const gem=new T.OctahedronGeometry(.53,1)
 const pole=new T.CylinderGeometry(.065,.13,4,10)
 const lights=lamps.map(()=>{
  const lamp=new T.Group()
  lamp.add(new T.Mesh(ring,amber),new T.Mesh(gem,amber))
  root.add(lamp)
  return lamp
 })
 const gates=turns.map(()=>{
  const gate=new T.Group()
  for(const side of [-1,1]){
   const post=new T.Mesh(pole,aqua),tip=new T.Mesh(gem,aqua)
   post.position.x=tip.position.x=side*4.6
   tip.position.y=2
   gate.add(post,tip)
  }
  root.add(gate)
  return gate
 })
 const drift=(i:number,t:number)=>lamps[i].x+1.1*Math.sin(.83*t+i*2)
 let collected=0,next=0
 function reset(){collected=next=0}
 function advance(chapter:number,d:number,x:number,t:number){
  let target:{at:number,x:number,width:number}|undefined
  let missed='',label='crossing'
  if(chapter===3){
   if(next<lamps.length&&d>=lamps[next].at){
    if(Math.abs(x-drift(next,t))<=2.7)collected++
    next++
   }
   if(collected+lamps.length-next<2)missed='Too many lamps drifted away. Aim the bow through the middle of two gold rings.'
   if(collected<2&&next<lamps.length)target={at:lamps[next].at,x:drift(next,t),width:2.7}
   label=(target?'lamp':'crossing')+' · '+collected+'/2 lit'
  }
  if(chapter===5){
   if(next<turns.length&&d>=turns[next].at){
    if(Math.abs(x-turns[next].x)>4.6)missed='You missed a turn. Follow the lights left, right, then left.'
    next++
   }
   if(next<turns.length)target={...turns[next],width:4.6}
   label='turn '+(next+1)+'/3'
  }
  return {target,missed,label}
 }
 function draw(active:boolean,chapter:number,d:number,t:number){
  root.visible=active&&(chapter===3||chapter===5)
  if(!root.visible)return
  lights.forEach((lamp,i)=>{
   lamp.visible=chapter===3&&i>=next&&collected<2
   const x=drift(i,t),z=-lamps[i].at
   lamp.position.set(x,1.75+wave(x,z,t),z)
   lamp.children[1].rotation.y=t*2
   lamp.children[1].position.y=.3*Math.sin(3*t+i)
  })
  gates.forEach((gate,i)=>{
   gate.visible=chapter===5&&turns[i].at>d-4
   const {x,at}=turns[i]
   gate.position.set(x,1.35+wave(x,-at,t),-at)
  })
 }
 return {reset,advance,draw}
}
