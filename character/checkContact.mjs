import assert from 'node:assert/strict'
import {Helm,addShoreEdge,route} from '../helm.ts'
// A straight stretch of sand inside the nominal western island radius.
// Its real shoreline is x=-9, while course planning avoids x<-3.55.
addShoreEdge(-9,-39,-9,-15)
for(const dt of [1/60,.05,.1]){
 const boat=(x,a,v)=>Object.assign(new Helm(),{x,z:-26,heading:a,speed:v})
 const parallel=boat(-6.6,0,9)
 for(let i=0;i<.54/dt;i++)parallel.step(dt,0,1,false)
 assert(!parallel.grounded&&!parallel.swimmer)
 const head=boat(-4,-Math.PI/2,13)
 for(let i=0;i<1/dt&&!head.swimmer;i++)head.step(dt,0,1,false)
 assert(head.swimmer&&head.fall<0)
 assert(Math.abs(head.x+6.01)<.02,JSON.stringify(head))
 const gentle=boat(-5.85,-Math.PI/2,2)
 for(let i=0;i<1/dt;i++)gentle.step(dt,0,0,false)
 assert(!gentle.swimmer&&Math.abs(gentle.x+6.01)<.02)
 assert(route(gentle,{x:0,z:0}).length)
 const graze=boat(-6.6,-.14,14)
 for(let i=0;i<.4/dt;i++)graze.step(dt,0,1,false)
 assert(!graze.swimmer&&graze.speed>8)
}
console.log('Physical impact, parallel pass, gentle stop, scrape and route departure passed')
