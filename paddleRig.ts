import * as T from 'three'

const V=T.Vector3
export const top=new V(.113,.261,.286), grip=new V(.466,.057,.017)
export const shaft=grip.clone().sub(top).normalize()
const smooth=T.MathUtils.smoothstep

// The lengths and elbow planes come from the Blender bind pose, in torso space.
function arm(side:number){
 const shoulder=new V(.183*side,.363,0)
 const elbow=side>0?new V(.270,.112,-.085):new V(-.193,.134,.177)
 const wrist=side>0?new V(.447,.063,-.004):new V(.094,.267,.265)
 const hand=side>0?grip:top
 const upper=elbow.clone().sub(shoulder),lower=wrist.clone().sub(elbow)
 const a=upper.length(),b=lower.length()
 const axis=wrist.clone().sub(shoulder).normalize()
 const pole=upper.clone().addScaledVector(axis,-axis.dot(upper)).normalize()
 const upperLine=new T.Line3(shoulder,elbow),lowerLine=new T.Line3(elbow,wrist)
 const q1=new T.Quaternion(),q2=new T.Quaternion(),joint=new V()
 const p1=new V(),p2=new V()
 return {
  weight(p:T.Vector3){
   const d1=upperLine.closestPointToPoint(p,true,p1).distanceTo(p)
   const d2=lowerLine.closestPointToPoint(p,true,p2).distanceTo(p)
   const fore=smooth(d1-d2,-.047,.047)
   const radial=Math.hypot(p.x,p.z*1.37)
   const edge=.147+.048*smooth(p.y,.16,.34)
   // Blend the shoulder into the chest across the clavicle. Gradually give
   // the whole arm to the joint below the cap, including its inner surface.
   const along=p1.distanceTo(shoulder)
   const cap=1-smooth(along,.045,.15)
   const outer=smooth(side*p.x,.12,.255)
   const free=T.MathUtils.lerp(smooth(radial,edge-.026,edge+.028),outer,cap)
   const palm=1-smooth(p.distanceTo(hand),.078,.139)
   // Leave the entire deltoid inside the fully weighted radius. Cutting
   // through its outer skin produces a moving band in the specular lobe.
   const radius=.072+.011*cap
   const amount=Math.max(palm,(1-smooth(Math.min(d1,d2),radius,radius+.023))*free)
   const offset=p1.copy(p).sub(hand)
   const curl=palm*smooth(-offset.dot(back),.003,.032)*smooth(offset.dot(across),-.021,.002)
   return {amount,fore,palm,curl}
  },
  solve(paddle:T.Group,swim:boolean,phase:number){
   const target=wrist.clone().applyQuaternion(paddle.quaternion).add(paddle.position)
   if(swim){
    const a=phase+(side>0?Math.PI:0)
    // Reach forward, sweep down through the water, then recover elbow first.
    target.set(side*(.365+.15*Math.sin(a)**2),.36+.347*Math.cos(a),.047+.231*Math.sin(a))
   }
   const dir=target.clone().sub(shoulder)
   const d=T.MathUtils.clamp(dir.length(),Math.abs(a-b)+.001,a+b-.001)
   dir.normalize()
   const along=(a*a-b*b+d*d)/(2*d)
   const bend=pole.clone().addScaledVector(dir,-dir.dot(pole)).normalize()
   joint.copy(shoulder).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
   q1.setFromUnitVectors(upper.clone().normalize(),joint.clone().sub(shoulder).normalize())
   q2.setFromUnitVectors(lower.clone().normalize(),target.sub(joint).normalize())
  },
  deform(p:T.Vector3,fore:number,amount:number){
   p1.copy(p).sub(shoulder).applyQuaternion(q1).add(shoulder)
   p2.copy(p).sub(elbow).applyQuaternion(q2).add(joint)
   return p.lerp(p1.lerp(p2,fore),amount)
  }
 }
}

// Basis of the sculpted grip, in the same rest pose as character/build.py.
const back=new V(-.019,.006,-.021)
back.addScaledVector(shaft,-shaft.dot(back)).normalize()
const across=new V().crossVectors(shaft,back)

export function paddleRig(paddle:T.Group){
 const arms=[arm(-1),arm(1)]
 let swimming=false
 let deform=(_release:number)=>{}
 function bind(mesh:T.Mesh){
  const geometry=mesh.geometry,position=geometry.attributes.position
  const rest=position.clone(),p=new V()
  const weights=[]
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(rest,i)
   const w=arms.map(a=>a.weight(p))
   const index=w[0].amount>w[1].amount?0:1
   if(w[index].amount>.0001)weights.push({i,index,...w[index]})
  }
  const active=weights
  const held=new V()
  deform=release=>{
   for(const {i,index,amount,fore,palm,curl} of active){
    p.fromBufferAttribute(rest,i)
    // Feather the fingertips on recovery, keeping the heel of each hand seated.
    if(!swimming&&palm>0)held.copy(p).addScaledVector(back,-.004*release*curl)
     .addScaledVector(across,.009*release*curl).applyQuaternion(paddle.quaternion).add(paddle.position)
    arms[index].deform(p,fore,amount)
    if(!swimming&&palm>0)p.lerp(held,palm)
    position.setXYZ(i,p.x,p.y,p.z)
   }
   position.needsUpdate=true
   geometry.computeVertexNormals()
  }
 }
 let phase=0
 return {bind,stroke(dt:number,speed:number,turn:number,idle:number,swim=false){
  swimming=swim
  phase+=dt*(swim?2.25+.33*speed:1.55+.175*speed)
  const effort=(1-idle)*Math.min(1,speed/6)
  const pull=Math.sin(phase), lift=Math.cos(phase)
  // Pitch the blade down on the pull, feather it on the way back.
  const pivot=top.clone().lerp(grip,.43)
  paddle.quaternion.setFromEuler(new T.Euler(
   effort*(.085*pull-.08*turn),effort*(.19*pull+.085*turn),
   effort*(-.065-.185*lift-.058*turn)))
  paddle.position.copy(pivot).sub(pivot.applyQuaternion(paddle.quaternion))
  paddle.position.addScaledVector(new V(.024*lift,.047*lift,.058*pull),effort)
  for(const limb of arms)limb.solve(paddle,swim,phase)
  deform(effort*smooth(-lift,.25,1))
  return {pull:pull*effort,lift:lift*effort,phase}
 }}
}
