import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

for(const name of ['Tala','Maui','TeKa','TeFiti','Drummer']){
 const file=await readFile(new URL('./'+name+'.glb',import.meta.url))
 const {scene,animations}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
 const mixer=new AnimationMixer(scene)
 for(const clip of animations)mixer.clipAction(clip).play()
 const morphs=new Map()
 scene.traverse(mesh=>{
  for(const [key,slot] of Object.entries(mesh.morphTargetDictionary??{})){
   const attr=mesh.geometry.morphAttributes.position[slot]
   if(attr.array.some(v=>Math.abs(v)>.001))morphs.set(key,()=>mesh.morphTargetInfluences[slot])
  }
 })
 for(const key of ['Jaw','Purse','Seal','Grin','Close','LiftLeft','LiftRight'])assert(morphs.has(key),name+' missing '+key)
 const sample=t=>{
  mixer.setTime(t)
  return ['Head','Wrist','Wrist001','Shoulder001','Elbow001'].map(n=>{
   const part=scene.getObjectByName(n)
   assert(part,n)
   return [...part.quaternion,...part.scale]
  }).concat(['Close','Jaw','LiftLeft'].map(key=>[morphs.get(key)()]))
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
