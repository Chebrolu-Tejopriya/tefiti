import {Helm,dist,clear,shores,bounds} from '../helm.ts'
import assert from 'node:assert/strict'
let tested=0,short=0
function impact(x,z,heading,drive=1){
 const h=Object.assign(new Helm(),{x,z,heading,speed:drive*12})
 for(let i=0;i<45&&!h.swimmer;i++)h.step(.033,0,drive,false)
 if(!h.swimmer)return false
 assert(h.speed*drive<0&&Math.abs(h.speed)<=10.9)
 for(let i=0;i<32;i++)h.step(.033,0,0,false)
 if(h.canBoard)short++
 for(let i=0;i<80;i++)h.step(.033,0,1,false)
 assert(h.swimGap()>=1,JSON.stringify(h))
 h.board()
 for(let i=0;i<55;i++)h.step(.033,0,0,false)
 assert(!h.swimmer,JSON.stringify(h))
 assert(clear(h,h,2.95))
 tested++
 return true
}
for(const [cx,cz,r] of shores)for(let i=0;i<20;i++){
 const a=i*.1*Math.PI,x=cx-Math.sin(a)*(r+6),z=cz+Math.cos(a)*(r+6)
 if(clear({x,z},{x,z},3))for(const angle of [-.72,0,.72])impact(x,z,a+angle)
}
assert(!impact(bounds.left+5,0,-Math.PI/2))
assert(!impact(bounds.right-5,0,-Math.PI/2,-1))
assert(!impact(0,bounds.top+5,0))
assert(!impact(0,bounds.bottom-5,Math.PI))
console.log(tested,'successful recoveries,',short,'within boarding distance after rebound')
