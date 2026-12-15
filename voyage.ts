import * as T from 'three'
import {wave} from './ocean'

export function passage(scene:T.Scene,boat:T.Group){
 const stone=new T.SphereGeometry(.31,44,32)
 stone.scale(.83,1.13,.57)
 const heart=new T.Mesh(stone,new T.MeshStandardMaterial({color:0x22c598,emissive:0x0b9859,roughness:.16,metalness:.32}))
 const spiral=Array.from({length:84},(_,i)=>{
  const u=i/83,r=.82*u,a=u*10.6
  return new T.Vector3(.257*r*Math.cos(a),.349*r*Math.sin(a),.179*Math.sqrt(1-r*r))
 })
 const filigree=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral),84,.012,6,false),new T.MeshBasicMaterial({color:0xeaffb6}))
 heart.add(filigree)
 const back=filigree.clone();back.rotation.y=Math.PI;heart.add(back)
 const glow=new T.PointLight(0x65ff93,4,5)
 heart.add(glow);scene.add(heart)
 const bloom=new T.Group();scene.add(bloom)
 const pink=new T.MeshStandardMaterial({color:0xff688a,emissive:0x4b0a19,roughness:.56}),gold=new T.MeshBasicMaterial({color:0xffdf65})
 const petal=new T.SphereGeometry(1,20,14)
 for(let i=0;i<26;i++){
  const flower=new T.Group()
  const a=i*2.4,r=2+Math.sqrt(i)*1.8
  flower.position.set(Math.sin(a)*r,0,-739+Math.cos(a)*r*.62)
  for(let j=0;j<6;j++){
   const p=new T.Mesh(petal,pink)
   p.rotation.y=j*Math.PI/3;p.rotation.x=-.28;p.scale.set(.2,.13,.55)
   p.position.set(.39*Math.sin(p.rotation.y),.07,.39*Math.cos(p.rotation.y))
   flower.add(p)
  }
  const core=new T.Mesh(petal,gold);core.scale.setScalar(.24);core.position.y=.2;flower.add(core)
  bloom.add(flower)
 }
 // Wind carries petals outward after the first blossom opens.
 const flutter=new T.InstancedMesh(petal,pink,190)
 const pose=new T.Object3D()
 flutter.frustumCulled=false;scene.add(flutter)
 const start=new T.Vector3(),end=new T.Vector3(0,6.54,-738.68)
 return (fire:boolean,t:number,active:boolean,restore:number)=>{
  const pulse=Math.pow(.5+.5*Math.cos(t*3.8),5)
  flutter.visible=active&&restore>2.6
  if(flutter.visible){
   for(let i=0;i<flutter.count;i++){
    const u=Math.max(0,restore-2.6-(i%31)*.074),a=i*2.399+.65*u
    const r=(.9+(i%11)*.33)*u
    const y=end.y+(1.16+i%7*.48)*u-.63*u*u
    // Split the rising petals around the face before they reach the chin.
    const spread=T.MathUtils.smootherstep(y,8.2,10.2)
    const x=Math.cos(a)*r+u*.72
    const side=i%2?1:-1
    pose.position.set(x*(1-spread)+side*(4.6+.35*x)*spread,y,-739+Math.sin(a)*r)
    pose.rotation.set(a,3*u+i,2.8*u)
    pose.scale.set(.045,.014,.084).multiplyScalar(Math.min(1,u*3))
    pose.updateMatrix();flutter.setMatrixAt(i,pose.matrix)
   }
   flutter.instanceMatrix.needsUpdate=true
  }
  heart.visible=active
  if(!active){bloom.visible=false;return}
  start.set(.22,1.42,1.3).applyQuaternion(boat.quaternion).add(boat.position)
  const f=T.MathUtils.smootherstep(restore,0,2.5)
  heart.position.copy(start).lerp(end,f)
  heart.position.y+=Math.sin(Math.PI*f)*3+.09*Math.sin(t*2.)
  heart.scale.setScalar(.55+1.6*f);heart.rotation.y=t*(1-f)+.23*Math.sin(t)*f
  if(fire)heart.scale.multiplyScalar(1+.44*pulse)
  glow.intensity=2+8*f+(fire?10*pulse:0)
  bloom.visible=restore>2.5
  if(bloom.visible)bloom.children.forEach((flower,i)=>{
   flower.position.y=wave(flower.position.x,flower.position.z,t)+.06
   const open=T.MathUtils.smootherstep(restore,2.5+i*.068,3.7+i*.068)
   flower.scale.setScalar(open)
   flower.rotation.y=i*2.4+.42*open
   for(let j=0;j<6;j++){
    const petal=flower.children[j]
    petal.rotation.order='YXZ'
    petal.rotation.x=-1.35+1.07*open
   }
  })
 }
}
