import {Helm,dist,clear,route,shores} from '../helm.ts'
import {sites,rayPath,shells,available} from '../story.ts'
import assert from 'node:assert/strict'
const stops=[{x:0,z:0},...sites,...rayPath,...shells]
for(const p of stops)assert(clear(p,p),JSON.stringify(p))
for(const a of stops.slice(0,sites.length+1))for(const b of stops.slice(0,sites.length+1)){
 const h=new Helm();h.x=a.x;h.z=a.z;h.heading=3.14
 h.plot(b)
 for(let i=0;i<3000&&h.path.length;i++)h.step(.05,0,0,false)
 assert(dist(h,b)<2,JSON.stringify([a,b,h]))
}
assert.deepEqual(available([0,2]),[1,3])
console.log('All objective routes and return trips pass')
