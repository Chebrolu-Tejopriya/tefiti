import {top,grip,shaft,paddleRig} from './paddleRig'
import {navigatorHead} from './navigator'
import * as T from 'three'
import {surface,batch} from './sculpt'
const V=T.Vector3
type P=[number,number,number]
const skin=0xb56943,hair=0x21151c,ivory=0xffe7bb
function part(group:T.Group,g:T.BufferGeometry,c:number){
 const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c}))
 group.add(m);return m
}
function oval(parent:T.Group,c:number,p:P,r:P){
 return part(parent,new T.SphereGeometry(1,24,18).scale(...r),c).position.set(...p)
}
function line(parent:T.Group,c:number,r:number,...points:P[]){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
 return part(parent,new T.TubeGeometry(path,Math.max(12,points.length*3),r,8),c)
}
// A smooth cross section from a profile of height, width and depth.
function form(parent:T.Group,c:number,profile:P[],pleat=0){
 const path=new T.CatmullRomCurve3(profile.map(p=>new V(...p)))
 return part(parent,surface(64,profile.length*4,(a,v)=>{
  const p=path.getPoint(v)
  const fold=1+pleat*(1-v)*(.68*Math.sin(a*18+v)+.32*Math.cos(a*27-v))
  return new V(Math.sin(a)*p.y*fold,p.x,Math.cos(a)*p.z*fold)
 }),c)
}
export function mariner(){
 const root=new T.Group(),torso=new T.Group()
 root.position.set(-.85,.675,.48);root.rotation.y=Math.PI
 root.scale.setScalar(1.16)
 const legs:T.Group[]=[]
 // Cache the bind pose and ankle mask once. The deck contact patch stays fixed.
 const flexLegs:Array<(sideShift:number,drop:number,forward:number)=>void>=[]
 for(const s of [-1,1]){
  const limb=new T.Group()
  limb.name=s<0?'PortLeg':'StarboardLeg'
  legs.push(limb)
  const x=s*.133,z=-s*.079
  oval(limb,skin,[x,-.642,z+.034],[.068,.056,.136])
  const leg=form(limb,skin,[[.045,.049,.061],[.124,.042,.047],[.32,.069,.076],[.49,.065,.074],[.7,.094,.098]])
  leg.position.set(x,-.7,z)
  leg.rotation.z=s*.092
  batch(limb);limb.position.y=.7;root.add(limb)
  const geometry=(limb.children[0] as T.Mesh).geometry
  const pos=geometry.attributes.position,rest=pos.clone()
  const flex:{i:number,u:number,knee:number}[]=[]
  for(let i=0;i<pos.count;i++){
   const u=T.MathUtils.smoothstep(rest.getY(i)+.7,.13,.7)
   if(u>0)flex.push({i,u,knee:4*u*(1-u)})
  }
  flexLegs.push((sideShift,drop,forward)=>{
   const bend=Math.sqrt(.31*drop)*(.76-.19*s*sideShift/.06)
   for(const {i,u,knee} of flex){
    pos.setXYZ(i,rest.getX(i)+sideShift*u+s*knee*bend*.16,
     rest.getY(i)-drop*u,rest.getZ(i)+forward*u+knee*bend)
   }
   pos.needsUpdate=true
   geometry.computeVertexNormals()
  })
 }
 // Two staggered woven panels with cutwork and a grass fringe.
 form(root,0xd8a969,[[.335,.304,.267],[.59,.266,.238],[.91,.196,.16]],.105)
 form(root,0xffe1ac,[[.43,.318,.289],[.72,.261,.221],[.944,.195,.161]],.058)
 for(let j=0;j<80;j++){
  const a=j*Math.PI/40
  const at=(u:number,y:number,r:number):P=>[Math.sin(u)*r,y,Math.cos(u)*(r-.027)]
  line(root,0xeac086,.005,at(a,.438,.311),at(a+.01,.323+.023*Math.cos(8*a),.317))
  if(j%2===0){
   const l=.514+.027*Math.cos(8*a)
   line(root,0xac6d3d,.005,at(a-.072,l+.038,.326),at(a,l,.332),at(a+.072,l+.038,.326))
   line(root,0xffefc9,.008,at(a-.072,l+.078,.316),at(a,l+.038,.325),at(a+.072,l+.078,.316))
  }
 }
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12
  const r=.28+.008*Math.cos(a*18)
  const petal=part(root,new T.SphereGeometry(1,10,8).scale(.016,.043,.008),0xca9560)
  petal.position.set(r*Math.sin(a),.654,(r-.031)*Math.cos(a))
  petal.rotation.set(0,a,.64,'YXZ')
 }
 batch(root)
 const skirt=root.children[root.children.length-1]
 const hip=new T.Group()
 hip.name='Pelvis'
 root.add(hip);hip.add(skirt);skirt.position.y=-.96
 torso.position.y=.96;root.add(torso)
 const proxy=new T.Group()
 torso.add(proxy)
 form(proxy,skin,[[-.043,.176,.146],[.09,.146,.121],[.226,.176,.127],[.369,.211,.13],[.422,.17,.111],[.468,.078,.082],[.586,.075,.079]])
 form(torso,0x92222a,[[.145,.17,.135],[.238,.197,.153],[.346,.216,.147]],.014)
 form(torso,0xe74b36,[[.283,.212,.157],[.348,.218,.153]])
 form(torso,0xab332b,[[-.077,.228,.197],[-.028,.214,.184],[.028,.193,.162]])
 form(torso,ivory,[[.024,.193,.163],[.048,.162,.132]])
 for(let i=0;i<52;i++){
  const a=i*Math.PI/26
  for(const y of [.222,.245]){
   const shell=part(torso,new T.SphereGeometry(1,10,8).scale(.011,.006,.005),ivory)
   shell.position.set(.203*Math.sin(a),y,.157*Math.cos(a))
   shell.rotation.y=a
  }
 }
 for(const s of [-1,1]){
  const cord:P[]=[[s*.087,.474,-.016],[s*.1,.449,.061],[s*.091,.423,.103],
    [s*.061,.388,.132],[s*.028,.354,.155],[0,.344,.165]]
  line(torso,0x35212a,.004,...cord)
  for(let j=1;j<=4;j++){
   const [x,y,z]=cord[j]
   oval(torso,j===1?0xbd9367:ivory,[x,y,z],[.007,.008,.007])
  }
 }
 // Curved shell surround, cobalt inlay and engraved spiral.
 const pendant=new T.Group()
 torso.add(pendant)
 oval(pendant,0x392639,[0,.307,.171],[.043,.054,.016])
 oval(pendant,0xffebce,[0,.31,.18],[.04,.052,.015])
 oval(pendant,0x173768,[.004,.303,.188],[.035,.044,.014])
 oval(pendant,0x1968a3,[.008,.294,.195],[.026,.031,.009])
 line(pendant,0xffedda,.004,[-.034,.326,.188],[-.021,.336,.195],[0,.329,.2],
   [.023,.311,.202],[.031,.287,.197])
 line(pendant,0x7acfe4,.002,[-.016,.304,.202],[.002,.315,.203],[.019,.299,.205],
   [.011,.281,.204],[-.004,.284,.205],[-.005,.295,.206],[.005,.296,.206])
 batch(pendant)
 const gem=new T.Mesh(new T.SphereGeometry(1,40,28),new T.MeshPhysicalMaterial({
  color:0x1273ae,roughness:.19,metalness:.26,clearcoat:.84,clearcoatRoughness:.12,
  emissive:0x03314e,emissiveIntensity:.31
 }))
 gem.scale.set(.029,.036,.012);gem.position.set(.006,.299,.191)
 pendant.add(gem)
 const paddle=new T.Group()
 torso.add(paddle)
 const rig=paddleRig(paddle)
 for(const s of [-1,1]){
  const hand=(s===1?grip:top).toArray() as P
  const shoulder:P=[s*.191,.366,0],elbow:P=s===1?[.27,.112,-.085]:[-.173,.133,.181]
  line(proxy,skin,.061,shoulder,elbow)
  const shoulderCap=part(proxy,new T.SphereGeometry(1,24,18).scale(.074,.094,.08),skin)
  shoulderCap.position.set(s*.177,.357,0);shoulderCap.rotation.z=s*.44
  oval(proxy,skin,elbow,[.061,.062,.061])
  line(proxy,skin,.049,elbow,hand)
  oval(proxy,skin,hand,[.05,.05,.05])
 }
 const direction=shaft
 const tip=top.clone().addScaledVector(direction,3.16)
 line(paddle,0x803623,.024,top.clone().addScaledVector(direction,-.075).toArray(),tip.toArray())
 oval(paddle,0x6b321c,top.clone().addScaledVector(direction,-.075).toArray(),[.026,.026,.026])
 const blade=part(paddle,new T.SphereGeometry(1,24,16).scale(.16,.51,.087),0xc37232)
 blade.position.copy(tip).addScaledVector(direction,.26)
 blade.quaternion.setFromUnitVectors(new V(0,1,0),direction)
 batch(paddle)
 batch(proxy)
 batch(torso)
 const silk=new T.PlaneGeometry(1,1,8,28)
 const band=new T.Mesh(silk,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 const strands=[]
 for(let j=0;j<=28;j++)for(let i=0;i<=8;i++){
  strands.push(...new T.Color(i===0||i===8||j===24||j===26?0xa52422:0xd63728).toArray())
 }
 silk.setAttribute('color',new T.Float32BufferAttribute(strands,3))
 torso.add(band)
 const {head,animate}=navigatorHead(torso,proxy,rig.bind)
 head.position.y=.67;torso.add(head)
 let glance=1,previous=0,lean=0,rock=0,heel=0,swing=0,drag=0
 const bladeEnd=tip.clone().addScaledVector(direction,.77),contact=new V()
 return {root,head,paddle,ready:()=>!proxy.visible||head.userData.loadFailed,bladeEnd:()=>paddle.localToWorld(contact.copy(bladeEnd)),pose(t:number,turn:number,idle:boolean,speed:number,shot?:number,swim=false,swimPitch=0,roll=0,pitch=0){
  const cycle=t*1.63,dt=T.MathUtils.clamp(t-previous,0,.1)
  glance=T.MathUtils.damp(glance,idle?1:0,3,dt);previous=t
  const {pull,lift,phase}=rig.stroke(dt,proxy.visible?0:speed,turn,glance,swim)
  // Load the front leg on the catch. The hips initiate the pull, then the
  // shoulders unwind while the hem and pendant continue behind the motion.
  const damp=T.MathUtils.damp,clamp=T.MathUtils.clamp
  lean=damp(lean,swim?0:turn,6,dt)
  rock=damp(rock,swim?0:clamp(roll,-.26,.26),7,dt)
  heel=damp(heel,swim?0:clamp(pitch,-.23,.23),6,dt)
  const load=Math.max(0,-lift*.86+pull*.48)
  const shift=swim?0:.033*lean+.07*rock+.021*pull+.006*Math.sin(cycle)
  const drop=swim?0:.008+.042*load+.029*Math.abs(lean)+.07*Math.abs(heel)
  const reach=swim?0:.028*lift-.021*pull+.067*heel
  for(const flex of flexLegs)flex(shift,drop,reach)
  hip.position.set(shift,.96-drop,reach)
  drag=damp(drag,.11*lean+.095*pull-.043*lift,5,dt)
  hip.rotation.set(swim?.07*Math.sin(phase):-.65*reach,drag,.68*shift-.067*drag)
  torso.position.copy(hip.position)
  torso.position.y+=.004*Math.sin(cycle-.38)
  // Pivot at the cord so the shell swings independently of the torso.
  swing=damp(swing,.14*lean+.088*pull+.055*lift+.19*rock,6,dt)
  pendant.rotation.z=swing+.021*Math.sin(t*2.8)
  pendant.position.set(.344*Math.sin(pendant.rotation.z),.344*(1-Math.cos(pendant.rotation.z)),.002*(lift+1))
  torso.rotation.set(-.04+.023*Math.cos(cycle)+.083*pull-.058*lift+.38*heel,-.18+.65*glance+.04*Math.sin(cycle)+lean*.21+.14*pull+.032*lift,.026*Math.sin(cycle)+lean*.14+.051*lift+.48*rock)
  head.rotation.y=.60+.66*glance+.048*Math.sin(t*.74)-lean*.47-.085*pull
  for(let j=0;j<=28;j++){
   const a=j/28
   for(let i=0;i<=8;i++){
    const u=(i/8-.5)*.11,k=7*a-t*4
    silk.attributes.position.setXYZ(j*9+i,
     .173+u+.24*a+.075*a*Math.sin(k*.62),
     .025-a*.37+.083*a*Math.sin(k)+u*.45,
     -.04-.51*a+.065*a*Math.cos(k)+u*.65)
   }
  }
  silk.attributes.position.needsUpdate=true;silk.computeVertexNormals()
  head.rotation.x=.044+.042*Math.cos(t*1.37)-.061*pull-.24*heel
  for(let i=0;i<legs.length;i++)legs[i].rotation.x=swim?.31*Math.sin(2*phase+i*Math.PI):0
  if(swim){
   torso.rotation.set(-.04,.18*Math.sin(phase),.11*Math.cos(phase))
   head.rotation.x=-.69*swimPitch+.04*Math.sin(phase*2)
   head.rotation.y=-.24*Math.sin(phase)
   band.visible=false
  }else band.visible=true
  animate(t,lean,dt,speed,shot)
  head.rotation.z-=.31*rock+.023*lift
  return phase
 }}
}
