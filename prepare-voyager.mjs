// Input is the original KayKit Adventurers 1.0 Rogue.glb.
import {readFileSync,writeFileSync} from 'node:fs'
const file=readFileSync('Rogue.glb')
const end=20+file.readUInt32LE(12)
const g=JSON.parse(file.subarray(20,end)),bin=file.subarray(end+8)
const meshes=[],accessors=[],views=[],chunks=[],used=new Map(),mapped=new Map()
let offset=0
function view(i){
 if(used.has(i))return used.get(i)
 const v=g.bufferViews[i],start=v.byteOffset||0
 const padded=Math.ceil(v.byteLength/4)*4
 chunks.push(bin.subarray(start,start+v.byteLength),Buffer.alloc(padded-v.byteLength))
 used.set(i,views.length)
 views.push({...v,byteOffset:offset})
 offset+=padded
 return used.get(i)
}
function acc(i){
 if(!mapped.has(i)){
  const a=g.accessors[i]
  mapped.set(i,accessors.length)
  accessors.push({...a,bufferView:view(a.bufferView)})
 }
 return mapped.get(i)
}
for(const n of g.nodes){
 if(n.mesh==null)continue
 if(n.skin==null){delete n.mesh;continue}
 const mesh=g.meshes[n.mesh]
 n.mesh=meshes.length
 meshes.push(mesh)
 for(const p of mesh.primitives){
  p.indices=acc(p.indices)
  for(const key in p.attributes)p.attributes[key]=acc(p.attributes[key])
 }
}
for(const skin of g.skins)skin.inverseBindMatrices=acc(skin.inverseBindMatrices)
for(const im of g.images)im.bufferView=view(im.bufferView)
g.animations=g.animations.filter(a=>a.name==='Unarmed_Idle')
for(const a of g.animations)for(const s of a.samplers){s.input=acc(s.input);s.output=acc(s.output)}
Object.assign(g,{meshes,accessors,bufferViews:views,buffers:[{byteLength:offset}]})
const json=Buffer.from(JSON.stringify(g))
const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
const ints=(...nums)=>Buffer.from(new Uint32Array(nums).buffer)
writeFileSync('voyager.glb',Buffer.concat([ints(0x46546c67,2,28+padded.length+offset,padded.length,0x4e4f534a),padded,ints(offset,0x004e4942),...chunks]))
