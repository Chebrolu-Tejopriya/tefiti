import assert from 'node:assert/strict'
import {advancePatrol,patrol,Helm,cameraFraction,clear,dist,pushOff,setSolids,shores} from '../helm.ts'
import {available,sites,shells} from '../story.ts'

const h=Object.assign(new Helm(),{z:64})
const done=[]
const blocks=[
 [[4,-47]],[[114,-161]],[],[[-106,-91]],[[106,-402]],[],
 [[-10,-624]],[[0,-742]],[[111,-325],[139,-325],[125,-340]],[[0,-439]],[[0,-556]]
]
for(const i of [0,1,2,3,4,8,9,5,10,6,7]){
 const ids=available(done)
 assert(ids.includes(i))
 setSolids(ids,done)
 for(const [x,z] of blocks[i]){
  const p={x,z}
  assert(!clear(p,p,1))
  assert(clear(pushOff(p),p))
 }
 if(done.includes(2))for(const x of [-6,-14])assert(!clear({x,z:-280},{x,z:-286},1))
 h.plot(sites[i])
 for(let j=0;j<3200&&h.path.length;j++){
  h.step(.05,0,0,false)
  assert(clear(h,h),JSON.stringify(h))
 }
 assert(dist(h,sites[i])<2,JSON.stringify([i,h]))
 done.push(i)
}
setSolids([],done)
for(const p of shells)assert(clear(p,p),JSON.stringify(p))
let checks=0
for(const [x,z,r] of shores){
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12
  const p={x:x+(r+4.5)*Math.cos(a),z:z+(r+4.5)*Math.sin(a)}
  if(!clear(p,p))continue
  const f=cameraFraction(p,{x,z})
  assert(f>0&&f<1)
  const eye={x:p.x+(x-p.x)*f,z:p.z+(z-p.z)*f}
  assert(clear(p,eye,.5))
  checks++
 }
}
console.log('Story collision states, shell access and',checks,'camera paths passed')

for(const completed of [[],done]){
 setSolids(available(completed),completed)
 for(const [x,z] of [...blocks[6],...blocks[7],...blocks[8]])assert(!clear({x,z},{x,z},1))
}
setSolids([0],[])
for(const id of [8,6,7]){
 const boat=Object.assign(new Helm(),{z:64})
 boat.plot(sites[id])
 for(let n=0;n<4000&&boat.path.length;n++){
  advancePatrol(boat,.05)
  boat.step(.05,0,0,false)
  assert(clear(boat,boat))
  for(const [dx,dz] of [[-14,-2],[0,-17],[14,-2]]){
   const ship={x:patrol.x+dx,z:patrol.z+dz}
   assert(!clear(ship,ship,1))
  }
 }
 assert(dist(boat,sites[id])<2)
}
console.log('Early visits and patrol collisions passed')
