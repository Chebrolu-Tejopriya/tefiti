import assert from 'node:assert/strict'
import {Helm,advancePatrol,patrol,formation,fleetYaw} from '../helm.ts'
let turns=0
for(const t of [0,4,10,21]){
 advancePatrol({x:0,z:0},1,t)
 for(const [i,f] of formation.entries()){
  const a=fleetYaw(i,t),c=Math.cos(a),s=Math.sin(a)
  const x=patrol.x+f.x,z=patrol.z+f.z
  for(const side of [-1,1]){
   const start=side*(f.rail*f.scale+3.28)
   const h=Object.assign(new Helm(),{x:x+c*start,z:z-s*start,heading:-a+Math.PI/2})
   let touched=false
   for(let j=0;j<160;j++){
    h.step(1/60,side,0,false)
    assert(!h.swimmer)
    touched||=h.grounded
    for(let k=0;k<=20;k++){
     const dx=h.x-x+Math.cos(h.heading)*3.485*k/20+Math.sin(h.heading)*1.25*k/20
     const dz=h.z-z+Math.sin(h.heading)*3.485*k/20-Math.cos(h.heading)*1.25*k/20
     assert(Math.abs(c*dx-s*dz)>f.rail*f.scale||Math.abs(s*dx+c*dz)>f.end*f.scale,JSON.stringify([i,side,j,k,h.x,h.z,h.heading,c*dx-s*dz,s*dx+c*dz,patrol]))
    }
   }
   assert(touched,JSON.stringify([i,side,t]))
   turns++
  }
 }
}
console.log(turns,'fleet turns passed')

