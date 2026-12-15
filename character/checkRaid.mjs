import assert from 'node:assert/strict'
import {Helm,patrol,setSolids,clear} from '../helm.ts'
setSolids([0],[])
function approach(){
 return Object.assign(new Helm(),{x:patrol.x,z:patrol.z+14})
}
for(const dt of [1/60,.05,.1]){
 const h=approach(),r=h.raid,events=[]
 for(let t=0;t<16&&!h.swimmer;t+=dt){
  h.step(dt,0,0,false)
  const event=r.update(dt,h,true,true)
  if(event)events.push(event)
 }
 assert.deepEqual(events,['warn','guard','warn','hit','warn','hit','warn','fall'])
 assert(h.swimmer)
 for(let t=0;t<4;t+=dt){
  h.step(dt,0,t>1?1:0,false)
  assert(!r.update(dt,h,true,true))
  assert(clear(h,h))
 }
 assert(h.canBoard)
 const away=approach()
 away.heading=Math.PI
 let dodged=false
 for(let t=0;t<6;t+=dt){
  away.step(dt,0,away.raid.airborne||dodged?1:0,false)
  if(away.raid.update(dt,away,true,false)==='miss')dodged=true
 }
 assert(dodged&&!away.swimmer&&!away.raid.target&&!away.raid.hits)
 const scene=approach()
 assert.equal(scene.raid.update(dt,scene,true,false),'warn')
 assert.equal(scene.raid.update(dt,scene,false,false),undefined)
 assert(!scene.raid.target)
}
console.log('Guard, repeated hits, swimming, dodge, escape and interruption passed')
