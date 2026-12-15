import * as T from 'three'
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js'

// Grow each patch in its joint's local space so the vegetation follows the performance.
export function livingIsland(model:T.Group,clock:{value:number}){
 let seed=8531
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

 const detail:T.Object3D[]=[]
 const green=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91})
 green.onBeforeCompile=s=>{
  s.uniforms.breeze=clock
  s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.x+=.006*sin(breeze*1.6+position.y*9.+position.z*5.);
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*(.24+.39*max(0.,normal.y));
   #include <opaque_fragment>
  `)
 }
 const sources:T.Mesh[]=[]
 model.traverse(o=>{if(o instanceof T.Mesh)sources.push(o)})
 const p=new T.Vector3(),n=new T.Vector3(),c=new T.Color(),shade=new T.Color()
 const lime=new T.Color(0xb9e637)
 const blooms=[0xfe326b,0xfb79ba,0xff475e,0xffc6ca,0xbc57db,0xff8468]
 for(const base of sources){
  if(Array.isArray(base.material))continue
  const part=base.parent!.name, pigment=base.material.name
  const crown=part==='Crown',cape=pigment==='205b31',arm=/Shoulder|Elbow|Wrist/.test(part)
  const wrist=part.startsWith('Wrist')
  if(!crown&&!cape&&pigment!=='287239'&&!(pigment==='519643'&&(arm||part==='TeFiti')))continue
  const sampler=new MeshSurfaceSampler(base).build()
  // The bundled declarations omit this setter.
  if('setRandomGenerator' in sampler&&typeof sampler.setRandomGenerator==='function')sampler.setRandomGenerator(random)
  const vertices:number[]=[],colors:number[]=[]
  function vertex(x:number,y:number,z:number,v:number){
   vertices.push(x,y,z);colors.push(c.r*v,c.g*v,c.b*v)
  }
  const count=crown?22400:cape?18500:wrist?2500:arm?1900:9800
  for(let i=0;i<count;i++){
   sampler.sample(p,n,shade)
   const {x,y,z}=p
   if(!crown&&!arm&&(y<.95||y>2.06))continue
   if(!crown&&!arm&&Math.abs(x)<.085&&Math.abs(y-1.707)<.108&&z>.26)continue
   const cuff=wrist?T.MathUtils.smoothstep(y+.017*Math.sin(x*94),-.086,.016)
    :part.startsWith('Elbow')?.62+.38*T.MathUtils.smoothstep(y,-.465,-.3):1
   if(cuff<1&&random()>cuff)continue
   const a=random()*6.283,b=.5+.5*Math.sin(13*x+4*Math.sin(6*y)+z*11)
   const r=(.008+random()*.016)*(arm?.62*cuff:1)
   c.setHex(b>.57?0x5d9c1b:0x008662).lerp(lime,.39*random()+.23*n.y).multiplyScalar(.56+random()*.66).multiply(shade)
   // Fold a broad blade along a brighter spine, with a darker sheltered root.
   const dx=r*Math.sin(a),dz=r*Math.cos(a),rise=.54*random()-.34
   const tx=x+dx+n.x*r,ty=y+r*(n.y+rise),tz=z+dz+n.z*r
   for(const side of [-1,1]){
    vertex(x,y,z,.34)
    vertex((tx+x)*.5-side*dz*.39,(ty+y)*.5+r*(.27+side*.12),(tz+z)*.5+side*dx*.39,.85)
    vertex(tx,ty,tz,1.34)
   }
  }
  if(crown){
   // Stagger small flowers around the brow in loose sprays.
   for(let i=0;i<195;i++){
    const a=(i%17-8)*.183+random()*.16-.08
    const x=.511*Math.sin(a),y=.233+.081*Math.sin(a)**2+.104*random()+.026*Math.sin(12*a),z=.565*Math.cos(a*.84)-.015
    const r=.009+.041*random()**2,col=blooms[Math.floor(random()*blooms.length)]
    for(let j=0;j<30;j++){
     const t=j*Math.PI/15,u=t+Math.PI/15
     const size=(v:number)=>r*(.81-.19*Math.cos(5*v))
     c.setHex(col)
     vertex(x,y,z,.39)
     vertex(x+size(t)*Math.cos(t),y+size(t)*Math.sin(t),z+r*(.4-.25*Math.cos(5*t)),1.35)
     vertex(x+size(u)*Math.cos(u),y+size(u)*Math.sin(u),z+r*(.4-.25*Math.cos(5*u)),1)
     c.setHex(0xffce42)
     vertex(x,y,z+r*.38,1.6)
     vertex(x+.21*r*Math.cos(t),y+.21*r*Math.sin(t),z+r*.18,1)
     vertex(x+.21*r*Math.cos(u),y+.21*r*Math.sin(u),z+r*.18,1)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const patch=new T.Mesh(geo,green)
  base.add(patch)
  detail.push(patch)
 }
 const dust=new T.BufferGeometry(),specks:number[]=[]
 for(let i=0;i<780;i++){
  const a=random()*Math.PI*2,r=.53+random()*.49
  specks.push(Math.sin(a)*r,random()*1.7,Math.cos(a)*r)
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(specks,3))
 const glow=new T.PointsMaterial({size:.0046,color:0xffda76,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 glow.onBeforeCompile=s=>{
  s.uniforms.wind=clock
  s.vertexShader='uniform float wind;varying float glow;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float u=fract(position.y/1.7+wind*.117);
   transformed.y=1.31+u*1.74;
   transformed.x+=u*u*.66+.082*sin(11.*position.z+wind);
   glow=sin(u*3.14159)*(.57+.43*sin(position.x*56.+wind*3.));
  `)
  s.fragmentShader='varying float glow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   diffuseColor.a*=glow*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5)));
   #include <opaque_fragment>
  `)
 }
 const pollen=new T.Points(dust,glow)
 model.add(pollen)
 detail.push(pollen)
 return (near:boolean)=>{for(const layer of detail)layer.visible=near}
}
