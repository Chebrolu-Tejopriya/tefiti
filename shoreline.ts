import type * as T from 'three'
import {addShoreEdge} from './helm'

// Slice the original triangles once. The render mesh stays free to switch
// detail levels without changing contact or doing ray casts every frame.
export function traceCoast(mesh:T.Mesh,water=-.08){
 const g=mesh.geometry,p=g.attributes.position,index=g.index
 const count=index?index.count:p.count
 const m=mesh.matrixWorld.elements
 const ids=[0,0,0],heights=[0,0,0]
 for(let i=0;i<count;i+=3){
  for(let k=0;k<3;k++){
   const id=ids[k]=index?index.getX(i+k):i+k
   heights[k]=p.getY(id)*m[5]+m[13]-water
  }
  if((heights[0]<0)===(heights[1]<0)&&(heights[0]<0)===(heights[2]<0))continue
  let first=true,x0=0,z0=0
  for(let j=0;j<3;j++){
   const k=(j+1)%3
   if((heights[j]<0)===(heights[k]<0))continue
   const f=heights[j]/(heights[j]-heights[k])
   const x=p.getX(ids[j])*(1-f)+p.getX(ids[k])*f
   const z=p.getZ(ids[j])*(1-f)+p.getZ(ids[k])*f
   const wx=m[0]*x+m[8]*z+m[12],wz=m[2]*x+m[10]*z+m[14]
   if(first){x0=wx;z0=wz;first=false}
   else addShoreEdge(x0,z0,wx,wz,water>1)
  }
 }
}
