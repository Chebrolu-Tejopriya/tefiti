import assert from 'node:assert/strict'
import {Helm,reef,pincers,patrol,advancePatrol,dist,setSolids,clear} from '../helm.ts'

for(const dt of [1/60,.05,.1]){
 const h=new Helm()
 Object.assign(h,{x:-10,z:-595,heading:Math.PI})
 const tick=(sail=0)=>{h.step(dt,0,sail,false);return reef.update(dt,h,true)}
 assert.equal(tick(),'pursuit')
 for(let i=0;i<4/dt&&!reef.warning;i++)tick()
 assert.ok(reef.warning)
 const spot={...reef.target}
 assert.ok(dist(reef,h)<=15)
 let dodged=false,escaped=false
 for(let i=0;i<4/dt;i++){
  const result=tick(1)
  if(reef.target)assert.deepEqual(reef.target,spot)
  if(result==='dodge')dodged=true
  if(result==='escape')escaped=true
 }
 assert.ok(dodged&&escaped&&!h.swimmer&&!reef.active)
 reef.reset()
 Object.assign(h,{x:2,z:-624,speed:0})
 for(let i=0;i<4/dt&&!h.swimmer;i++)tick()
 assert.ok(h.swimmer)
 for(let i=0;i<3/dt;i++)tick()
 assert.ok(!reef.active&&!reef.target)
 for(let i=0;i<6/dt&&!h.canBoard;i++)tick(1)
 assert.ok(h.canBoard)
 h.climb=.01
 for(let i=0;i<2/dt;i++)tick()
 assert.ok(!h.swimmer&&!reef.warning)
 reef.update(dt,h,false)
 assert.ok(!reef.active&&!reef.target)
 assert.deepEqual([reef.x,reef.z],[-10,-624])
}
console.log('Reef pursuit, lock, dodge, escape, catch, swim, reboard and reset passed')

setSolids([0],[])
const canoe=Object.assign(new Helm(),{x:0,z:-410,heading:Math.PI})
for(let i=0;i<90&&!pincers.warning;i++)pincers.update(.05,canoe,true)
assert.ok(pincers.warning&&pincers.z>-439)
assert.ok(!clear(pincers,pincers,1)&&clear(canoe,canoe))
let dodge=false
for(let i=0;i<85;i++){
 canoe.step(.05,0,1,false)
 if(pincers.update(.05,canoe,true)==='dodge')dodge=true
}
assert.ok(dodge&&!pincers.active&&!canoe.swimmer)
pincers.reset()
Object.assign(canoe,{x:0,z:-427,speed:0})
for(let i=0;i<55;i++)pincers.update(.05,canoe,true)
assert.ok(canoe.swimmer)
pincers.reset()
const bait=Object.assign(new Helm(),{x:137,z:-273})
const start=dist(bait,patrol)
for(let i=0;i<100;i++){
 advancePatrol(bait,.05,i*.05,true)
 bait.raid.update(.05,bait,true,false)
 assert.ok(clear(bait,bait))
}
assert.ok(patrol.hunting&&dist(bait,patrol)<start-5&&bait.raid.hits)
bait.z=-214
advancePatrol(bait,.05,5,true)
assert.ok(!patrol.hunting)
console.log('Crab pursuit, moving body, snap, dodge, fleet approach, boarding and retreat passed')

for(const dt of [1/60,.05,.1]){
 reef.reset()
 const h=Object.assign(new Helm(),{x:-10,z:-611})
 const swings=[]
 for(let t=0;t<14&&swings.length<4;t+=dt){
  const event=reef.update(dt,h,true)
  if(event==='warn'){
   swings.push([reef.combo,reef.side,reef.windup,t])
   h.x=h.x===-10?-5:-10
  }
  assert.equal(h.swimmer,null)
 }
 assert.deepEqual(swings.map(s=>s[0]),[0,1,2,0])
 assert.ok(swings[1][1]!==swings[0][1]&&swings[1][1]!==swings[2][1])
 assert.ok(swings[0][2]>swings[1][2]&&swings[1][2]>swings[2][2])
 assert.ok(swings[3][3]-swings[2][3]>swings[1][3]-swings[0][3])
}
reef.reset()
console.log('Alternating three-sweep sequence, dodges and recovery passed')
