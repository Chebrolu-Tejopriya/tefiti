import * as T from 'three'
import {weather} from './light'
import {surface} from './sculpt'

// Taper the windward ridge into a broken volcanic crest.
export function stormRidge(scene:T.Scene){
 const base=new T.Group()
 base.position.set(16,0,-248)
 scene.add(base)
 const cliff=new T.MeshLambertMaterial({color:0x847167,side:T.DoubleSide})
 for(let i=0;i<9;i++){
  const peak=surface(96,32,(a,v)=>{
   const u=a+.23*v+.08*Math.sin(7*v+i)
   const r=(i?2.45:7.8)*(1-.79*Math.pow(v,.66))*(1+.15*Math.cos(9*u)+.083*Math.sin(19*u)+.055*Math.sin(31*a+v*5))
   const x=i?4+5*Math.cos(i*2.4):4.5*(1-v)+2.65*Math.sin(v*3.14)
   const y=i?5.5+4.1*Math.sin(i*4.3):14.6
   const crown=Math.max(0,(v-.88)/.12)
   const radius=r*(1-crown*crown)
   const height=-2+y*v+crown*(i?.52:1.36)+radius*crown*.23*Math.sin(5*a+i)
   return new T.Vector3(x+radius*Math.cos(a),height,(i?4*Math.sin(i*2.4):0)-radius*.79*Math.sin(a))
  })
  base.add(weather(new T.Mesh(peak,cliff)))
 }
 return {base,update(z:number){base.visible=z < -49 && z > -421}}
}
