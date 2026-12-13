import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

for(const name of ['Tala','Maui','TeKa','TeFiti']){
 const file=await readFile(new URL('./'+name+'.glb',import.meta.url))
 const {scene,animations}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
 const mixer=new AnimationMixer(scene)
 for(const clip of animations)mixer.clipAction(clip).play()
 const sample=t=>{
  mixer.setTime(t)
  return ['Head','Smile','Blink','Shoulder001','Elbow001'].map(n=>{
   const part=scene.getObjectByName(n)
   assert(part,n)
   return [...part.quaternion,...part.scale]
  })
 }
 const start=sample(0)
 const frames=Array.from({length:100},(_,i)=>sample((i+1)/20))
 start.forEach((transform,i)=>{
  const delta=frame=>Math.max(...frame[i].map((v,j)=>Math.abs(v-transform[j])))
  assert(Math.max(...frames.map(delta))>.05,name+' inactive channel '+i)
  assert(delta(frames.at(-1))<.01,name+' loop seam '+i)
 })
 console.log(name,'motion and loop checked')
}
