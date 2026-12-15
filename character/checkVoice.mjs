import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cues} from './cues.ts'
for(const [i,line] of cues.entries()){
 const wav=readFileSync(new URL('./line'+i+'.wav',import.meta.url))
 const start=wav.indexOf('data')+8
 const bytesPerMs=wav.readUInt32LE(28)/1000
 let last=0
 const pauses=[]
 for(let p=start;p<wav.length;p+=2){
  if(Math.abs(wav.readInt16LE(p))<100)continue
  const t=(p-start)/bytesPerMs
  if(t-last>300)pauses.push([last,t])
  last=t
 }
 const silent=line.filter(([t,id])=>id===0&&t>0)
 assert(Math.abs(silent.at(-1)[0]-last)<75)
 for(const [a,b] of pauses){
  const mid=(a+b)/2
  assert.equal(line.filter(([t])=>t<=mid).at(-1)[1],0)
 }
 console.log('Line',i,'matched',pauses.length,'pauses and end of speech')
}

import {journey} from './journey.ts'
import {sites} from '../story.ts'
const track=readFileSync(new URL('./journey.wav',import.meta.url))
assert.equal(track.toString('ascii',0,4),'RIFF')
const first=track.indexOf('data')+8
const rate=track.readUInt32LE(28)/1000
for(const site of sites)for(const text of [...site.lines,...site.ending])assert(journey[text],text)
let previous=0
for(const [text,[offset,duration,shapes]] of Object.entries(journey)){
 assert(offset>=previous,text)
 assert(duration>400&&first+(offset+duration)*rate<=track.length,text)
 assert(shapes.length>=4,text)
 let pos=-1,peak=0
 for(const [at,id] of shapes){
  assert(at>=pos&&at<=duration&&id>=0&&id<22,text)
  pos=at
 }
 for(let i=first+offset*rate;i<first+(offset+duration)*rate;i+=2)peak=Math.max(peak,Math.abs(track.readInt16LE(i)))
 assert(peak>18000&&peak<32767,text)
 previous=offset+duration
}
console.log('Checked',Object.keys(journey).length,'spoken lines, cue ranges and levels')
