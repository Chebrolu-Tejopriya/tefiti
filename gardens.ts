import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {shadeGLSL,shadeUniforms} from './shade'
import {shores} from './helm'
import {time,storm,night} from './ocean'

// The source GLBs contain a display grid. Reuse matching stem and leaf
// meshes at a shared local origin, ignoring the grid's translations.
export function gardens(scene:T.Scene){
 const loader=new GLTFLoader()
 const sources=[
  new URL('./terrain/pachira_aquatica_01.glb',import.meta.url),
  new URL('./terrain/fern_02.glb',import.meta.url),
  new URL('./terrain/flower_gazania.glb',import.meta.url)
 ]
 const textures=new T.TextureLoader()
 const masks=[
  new URL('./terrain/pachira_aquatica_01_alpha.jpg',import.meta.url),
  new URL('./terrain/fern_02_alpha.jpg',import.meta.url),
  new URL('./terrain/flower_gazania_alpha.jpg',import.meta.url)
 ].map(u=>textures.loadAsync(u.href))
 const beds:T.Group[]=[]
 const ranges=[106,59,43]
 const clusters=new Map<T.InstancedMesh,{rows:T.Matrix4[],range:number}>()
 let seed=7324
 const next=()=> (seed=seed*16807%2147483647)/2147483647
 const ready=Promise.all([Promise.all(sources.map(u=>loader.loadAsync(u.href))),Promise.all(masks)]).then(([models,alpha])=>{
  const parts=models.map((g,k)=>g.scene.children.filter((o):o is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=>o instanceof T.Mesh&&
    (k===0?o.name.endsWith('_b'):k===1?o.name==='fern_02_a':o.name.includes('gazania_e_'))))
  for(const [index,set] of parts.entries())for(const mesh of set){
   const m=mesh.material
   m.side=T.DoubleSide
   if(m.map)m.map.anisotropy=8
   if(!mesh.name.includes('bark')){
    m.alphaMap=alpha[index]
    m.alphaMap.flipY=false
    m.alphaMap.anisotropy=8
    m.alphaTest=.31
    m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,shadeUniforms,{clock:time,squall:storm,moon:night})
     s.vertexShader='varying vec3 leafWorld;uniform float clock,squall;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float gust=sin(clock*1.74+base.z+base.x+position.y*3.);
      float flutter=sin(5.1*clock+position.x*24.+base.x*.83);
      transformed.x+=position.y*position.y*(.046+.16*squall)*gust;
      transformed.y+=.014*position.y*flutter;
      leafWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
     `)
     s.fragmentShader=shadeGLSL+'varying vec3 leafWorld;uniform float moon,squall;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float day=1.-max(moon,squall);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float sky=canopyLight(leafWorld+vec3(-.18,.42,-.38));
      float through=abs(dot(N,normalize(vec3(-.48,.51,-1.))));
      float transmit=pow(max(0.,dot(normalize(leafWorld-cameraPosition),normalize(vec3(-.48,.51,-1.)))),4.);
      outgoingLight*=.43+.78*sky;
      outgoingLight+=diffuseColor.rgb*vec3(.85,1.,.39)*(.25+sky*through*(.86+transmit))*day;
      outgoingLight+=vec3(.19,.16,.026)*sky*transmit*through*day;
      outgoingLight*=.56+.44*smoothstep(.07,1.6,leafWorld.y);
      #include <opaque_fragment>
     `)
    }
   }
   // Retire fine leaves along their texture edges, never as a screen-door pattern.
   if(mesh.name.includes("bark"))continue
   const compile=m.onBeforeCompile.bind(m)
   m.customProgramCacheKey=()=>mesh.name
   m.onBeforeCompile=(s,r)=>{
    compile(s,r)
    s.vertexShader='varying float coverage;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec2 delta=(modelMatrix*instanceMatrix)[3].xz-cameraPosition.xz;
     coverage=1.-smoothstep(${ranges[index]-19}.,${ranges[index]}.,length(delta));
     #include <project_vertex>
    `)
    s.fragmentShader='varying float coverage;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
     if(diffuseColor.a < mix(1.01,alphaTest,coverage))discard;
    `)
   }
  }
  // Fade only fine understory detail. A shared base position keeps trunk
  // and leaves in sync without scaling the plant as the camera moves.
  if(parts.some(part=>part.length===0))throw new Error('Missing shoreline plant geometry')
  const obj=new T.Object3D()
  for(const [x,z,r] of shores){
   if(r<9)continue
   const bed=new T.Group()
   bed.position.set(x,0,z)
   bed.userData.radius=r
   const rows:T.Matrix4[][]=[[],[],[]]
   const count=Math.ceil(r*1.46)
   for(let j=0;j<count;j++){
    const a=6.283*(j+next()*.6)/count
    if(Math.sin(5*a+x)<-.65)continue
    for(let k=0;k<3;k++){
     for(let q=0;q<=[0,1,2][k];q++){
      const b=a+(next()-.5)*4/r
      const radius=r*(.87+.024*k+.012*next())*(1+.023*Math.sin(b*7)+.016*Math.cos(b*13))
      obj.position.set(radius*Math.sin(b),k===0?-.22:r*(.027-k*.002)-.22,radius*Math.cos(b))
      obj.rotation.y=next()*6.28
      obj.scale.setScalar([6.4,5.4,1.3][k]*(.64+next()*.73)*Math.min(1,r/16))
      obj.scale.y*=.85+.21*Math.sin(b*34+j)
      obj.rotation.z=.14*Math.sin(8*b+j)
      obj.updateMatrix()
      rows[k].push(obj.matrix.clone())
     }
    }
   }
   parts.forEach((meshes,k)=>meshes.forEach(m=>{
    const batch=new T.InstancedMesh(m.geometry,m.material,rows[k].length)
    clusters.set(batch,{rows:rows[k],range:ranges[k]})
    batch.frustumCulled=false
    batch.layers.set(1)
    bed.add(batch)
   }))
   beds.push(bed);scene.add(bed)
  }
 })
 ready.catch(e=>console.error('Garden loading failed',e))
 return {ready,update(eye:T.Vector3,fast:boolean,camera:T.PerspectiveCamera){
  const forward=camera.getWorldDirection(new T.Vector3())
  const limit=Math.cos(Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.hypot(camera.aspect,1)))
  for(const bed of beds){
   const d=eye.distanceTo(bed.position)-bed.userData.radius
   bed.visible=d<ranges[0]+6
   if(!bed.visible)continue
   // Compact the visible rows. Bark and leaves share the same ranges.
   const x=eye.x-bed.position.x,z=eye.z-bed.position.z
   for(const child of bed.children){
    const batch=child as T.InstancedMesh
    const {rows,range}=clusters.get(batch)!
    const far=range
    let n=0
    for(const row of rows){
     const dx=x-row.elements[12],dz=z-row.elements[14]
     const d2=dx*dx+dz*dz
     if(d2<far*far&&-dx*forward.x-dz*forward.z+9>Math.sqrt(d2)*limit)batch.setMatrixAt(n++,row)
    }
    batch.count=n;batch.visible=n>0;batch.instanceMatrix.needsUpdate=n>0
   }
  }
 }}
}
