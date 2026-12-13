import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
// @ts-ignore Vite packs this binary into the offline edition too.
import modelUrl from './voyager.glb?url&inline'

export async function loadVoyager(){
 const {scene,animations}=await new GLTFLoader().loadAsync(modelUrl)
 const root=new T.Group()
 root.position.set(-.85,.68,.46)
 root.add(scene)
 scene.rotation.y=Math.PI
 const mixer=new T.AnimationMixer(scene)
 mixer.clipAction(animations[0]).play()
 const head=scene.getObjectByName('head')!
 const hand=scene.getObjectByName('handl')!
 scene.scale.set(.85,1,.9)
 const braid=new T.Group()
 braid.position.set(0,.52,-.356)
 head.add(braid)
 const bead=new T.SphereGeometry(1,12,9)
 function detail(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
  const part=new T.Mesh(bead,new T.MeshLambertMaterial({color}))
  part.position.set(x,y,z)
  part.scale.set(w,h,d)
  parent.add(part)
  return part
 }
 for(let i=0;i<10;i++){
  const r=.16-.009*i
  detail(braid,i%2?0x391c32:0x281629,(i%2-.5)*r,-i*.112,-.22*Math.sin(i*.26)-i*.032,r,r*1.52,r).rotation.z=i%2?.55:-.55
 }
 detail(braid,0xffb732,0,-.99,-.46,.095,.065,.098)
 detail(braid,0x351c32,0,-1.12,-.45,.105,.134,.102)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  detail(head,0xfff0bf,.435,.41+.108*Math.sin(a),-.21+.108*Math.cos(a),.067,.062,.107).rotation.x=-a
 }
 detail(head,0xffa90e,.49,.41,-.21,.07,.078,.078)
 // Short shoulder mantle and a silk streamer, attached to the chest bone.
 const chest=scene.getObjectByName('chest')!
 const collar=detail(chest,0xe45f2b,0,.157,0,.334,.076,.284)
 collar.rotation.z=.09
 detail(chest,0xfbd073,0,.143,-.276,.073,.073,.023)
 detail(chest,0x15dbca,0,.143,-.298,.044,.044,.021)
 const scarf=new T.PlaneGeometry(1,1,4,22)
 const ribbon=new T.Mesh(scarf,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 const threads=[]
 for(let j=0;j<23;j++)for(let i=0;i<5;i++){
  threads.push(...new T.Color((j===18||j===20||i===0||i===4)?0xffc35b:0xd9491d).toArray())
 }
 scarf.setAttribute('color',new T.Float32BufferAttribute(threads,3))
 ribbon.frustumCulled=false;chest.add(ribbon)
 const strandMaterial=new T.MeshLambertMaterial({color:0x512736})
 for(let j=-3;j<=3;j++){
  const x=j*.092,z=-Math.sqrt(.45*.45-x*x)
  const curve=new T.CatmullRomCurve3([
   new T.Vector3(x*.33,.78,-.09),new T.Vector3(x,.66,z*.82),
   new T.Vector3(x,.44,z),new T.Vector3(x*.43,.29,-.432)])
  head.add(new T.Mesh(new T.TubeGeometry(curve,12,.014,5),strandMaterial))
 }
 const palette:Record<number,number>={0:0xc67b52,1:0x332038,2:0x1d1423,3:0xffd05c,5:0xd99a49,6:0x322052,8:0x008896,9:0x39cbc1,15:0x483061,19:0x603536,21:0x703b33}
 scene.traverse(obj=>{
  if(!(obj instanceof T.SkinnedMesh))return
  const uv=obj.geometry.attributes.uv,colors=[]
  for(let i=0;i<uv.count;i++){
   const u=uv.getX(i)*8,v=uv.getY(i)*4
   const key=Math.floor(u)+Math.floor(v)*8
   const c=new T.Color(palette[key]??0xffffff).multiplyScalar(1.13-.57*(v%1))
   colors.push(c.r,c.g,c.b)
  }
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const cloth=new T.MeshLambertMaterial({vertexColors:true})
  cloth.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    rest=position;
   `)
   shader.fragmentShader='varying vec3 rest;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(diffuseColor.g>diffuseColor.r*2.){
     float u=atan(rest.x,rest.z);
     float seam=abs(rest.y-.704-.028*cos(18.*u));
     float stitch=1.-smoothstep(.009,.018,seam);
     outgoingLight=mix(outgoingLight,vec3(.89,.45,.1),stitch*.87);
     outgoingLight+=vec3(.01,.066,.07)*(.5+.5*sin(96.*rest.y)*cos(48.*u));
    }
    outgoingLight+=vec3(.42,.16,.04)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    #include <opaque_fragment>
   `)
  }
  obj.material=cloth
 })
 const paddle=new T.Group()
 const shaft=new T.Mesh(new T.CylinderGeometry(.036,.032,2.2,10),new T.MeshLambertMaterial({color:0x8b4524}))
 shaft.position.y=-.79
 const blade=new T.Mesh(new T.SphereGeometry(1,16,10),new T.MeshLambertMaterial({color:0xc77134}))
 blade.scale.set(.18,.52,.055);blade.position.y=-2.27
 paddle.add(shaft,blade);root.add(paddle)
 const up=new T.Vector3(0,1,0),axis=new T.Vector3()
 return {root,pose(t:number,turn:number,idle:boolean){
  mixer.setTime(t*.8)
  head.scale.setScalar(.86)
  head.rotateY((idle?1.04:.12)+.17*Math.sin(t*.82)-turn*.54)
  braid.rotation.z=.14*Math.sin(t*2.25)+turn*.36
  braid.rotation.x=.08+.09*Math.cos(t*2.1)
  for(let j=0;j<23;j++){
   const a=j/22,k=a*7-t*4.2
   for(let i=0;i<5;i++){
    const u=(i/4-.5)*(.135+.05*a)
    scarf.attributes.position.setXYZ(j*5+i,
     .15+a*(.32+.17*Math.sin(k*.52)-turn*.28)+u,
     .17-a*(.44+.09*Math.sin(k))+.36*u,
     -.224-a*.69+.065*a*Math.cos(k)+u*.41)
   }
  }
  scarf.attributes.position.needsUpdate=true
  scarf.computeVertexNormals()
  scene.rotation.z=-.1*turn
  root.worldToLocal(hand.getWorldPosition(paddle.position))
  paddle.quaternion.setFromUnitVectors(up,axis.set(.64,.62,-.54+.095*Math.sin(t*1.6)).normalize())
 }}
}
