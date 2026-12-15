import {storm} from './ocean'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A closed circumference shares vertices across the seam and across each
// section. This gives silhouettes and normals the same continuous surface.
export function surface(around:number,rows:number,point:(a:number,v:number)=>T.Vector3){
 const xyz:number[]=[],indices:number[]=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<around;i++){
  xyz.push(...point(i*Math.PI*2/around,j/rows).toArray())
  const k=j*around+i,next=j*around+(i+1)%around
  if(j<rows)indices.push(k,next,k+around,next,next+around,k+around)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

// Bake static details together per moving joint, keeping smooth normals.
export function batch(group:T.Group){
 const parts:T.BufferGeometry[]=[]
 for(const o of [...group.children]){
  if(!(o instanceof T.Mesh))continue
  const g=o.geometry as T.BufferGeometry
  o.updateMatrix();g.applyMatrix4(o.matrix);g.deleteAttribute('uv')
  if(!g.hasAttribute('color')){
   const colors=[]
   for(let i=0;i<g.attributes.position.count;i++)colors.push(...o.material.color.toArray())
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  }
  parts.push(g);group.remove(o)
 }
 const merged=mergeGeometries(parts)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
  shader.uniforms.storm=storm
  shader.fragmentShader='uniform float storm;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   float rim=pow(1.-facing,3.2);
   float sideLight=smoothstep(-.24,.67,normal.x*.72+normal.y);
   vec3 fill=mix(vec3(.36,.26,.29),vec3(.1,.145,.19),storm);
   vec3 edge=mix(vec3(1.,.55,.21),vec3(.31,.58,.87),storm);
   outgoingLight+=diffuseColor.rgb*fill;
   outgoingLight+=rim*edge*(.12+.66*sideLight);
   outgoingLight*=.93+.12*smoothstep(.08,.14,dot(outgoingLight,vec3(.21,.72,.07)));
   // Match the exposed hands to the soft key and sky bounce on the arms.
   vec3 albedo=diffuseColor.rgb;
   if(distance(albedo,vec3(.462,.141,.056))<.026){
    float key=smoothstep(-.53,1.,dot(normal,normalize(vec3(-.89,.39,.26))));
    float lightEdge=pow(max(0.,dot(normal,normalize(vec3(-.94,.31,-.15)))),4.);
    vec3 warm=albedo*(vec3(.40,.40,.65)+vec3(.82,.88,.86)*key)+vec3(.7,.38,.17)*lightEdge;
    outgoingLight=mix(warm,outgoingLight,storm);
   }
   #include <opaque_fragment>
  `)
 }
 group.add(new T.Mesh(merged,material))
}
