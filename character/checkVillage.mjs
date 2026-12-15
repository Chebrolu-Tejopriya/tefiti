import assert from 'node:assert/strict'
import {Helm,clear,drumStage,dist,pushOff,villageHuts} from '../helm.ts'
import {sites} from '../story.ts'

const deck={x:drumStage.x+drumStage.deckOffset,z:drumStage.z}
function edge(p){
 return Math.hypot(Math.max(0,Math.abs(p.x-deck.x)-2.3),Math.max(0,Math.abs(p.z-deck.z-.04)-2.205))
}
for(const p of [deck,...villageHuts]){
 assert(!clear(p,p,1))
 const saved=pushOff({...p})
 assert(clear(saved,saved))
}
assert(!clear({x:-95,z:-91},{x:-111,z:-91},1))
let hits=0
for(let i=-8;i<=8;i++)for(const sign of [-1,1]){
 const a=i*Math.PI/16
 const start={x:deck.x+Math.cos(a)*9,z:deck.z+Math.sin(a)*9}
 if(!clear(start,start))continue
 const h=Object.assign(new Helm(),start,{speed:sign*6,heading:a-sign*Math.PI/2})
 for(let j=0;j<90&&!h.swimmer;j++)h.step(.033,0,sign,false)
 assert(h.swimmer&&h.speed*sign<0)
 for(let j=0;j<130;j++){
  h.step(.033,0,j<37?-1:1,false)
  // Check both hulls, including the rotating tips, against the planks.
  const c=Math.cos(h.heading),s=Math.sin(h.heading)
  for(const [side,along] of [[0,2.95],[0,-2.95],[-1.85,2],[-1.85,-2],[.65,0],[-2.1,0]]){
   assert(edge({x:h.x+c*side-s*along,z:h.z+s*side+c*along})>0)
  }
  assert(edge(h.swimmer)>=.99)
 }
 assert(h.canBoard,JSON.stringify(h))
 h.board()
 for(let j=0;j<55;j++)h.step(.033,0,0,false)
 assert(!h.swimmer)
 hits++
}
assert(hits>=20)
const slow=Object.assign(new Helm(),{x:-99.88,z:-91,heading:-Math.PI/2,speed:2})
for(let i=0;i<30;i++)slow.step(.033,0,0,false)
assert(!slow.swimmer&&slow.speed===0&&edge(slow)>=2.98)
assert(dist(slow,sites[3])<sites[3].radius)
console.log(hits,'village impacts recovered, gentle docking and save recovery passed')

