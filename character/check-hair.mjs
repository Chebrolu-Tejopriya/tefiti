import {hairMotion} from '../hairMotion.ts'
import assert from 'node:assert/strict'

function voyage(fps){
 const {offsets,lengths,rest,update}=hairMotion()
 const samples=[]
 let maxStretch=0,peak=0
 for(let frame=0;frame<=14*fps;frame++){
  const t=frame/fps
  const turn=t<8?.74*Math.sin(2.5*t):0
  update(t,frame?1/fps:0,.4-.26*turn,turn,t<2||t>=8?0:12,t>=5&&t<8?1:0)
  for(let i=0;i<offsets.length;i+=3){
   if(i%21===0){
    assert.deepEqual([...offsets.slice(i,i+3)],[0,0,0])
    continue
   }
   const delta=a=>rest[a]+offsets[a]-rest[a-3]-offsets[a-3]
   const ratio=Math.hypot(delta(i),delta(i+1),delta(i+2))/lengths[i/3]
   maxStretch=Math.max(maxStretch,Math.abs(1-ratio))
   peak=Math.max(peak,Math.hypot(...offsets.slice(i,i+3)))
  }
  if(frame%fps===0)samples.push(...offsets)
 }
 console.log({fps,maxStretch,peak})
 assert(maxStretch<.08 && peak>.055 && peak<.55)
 return samples
}
const a=voyage(30),b=voyage(120)
const drift=Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
console.log('Maximum coordinate difference in metres',drift)
assert(drift<.035)
