import * as T from 'three'
import {hull,storm,wave,ripples} from './ocean'

// Drops leave the boat in world space. Larger impacts eject a wider fan.
export function spray(){
 const count=760,g=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const life=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
 const velocity=new Float32Array(count*3)
 g.setAttribute('position',xyz)
 g.setAttribute('life',life)
 const drops=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{storm},
  vertexShader:`
   attribute float life;
   varying float opacity;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*view;
    float size=fract(float(gl_VertexID)*.618034);
    gl_PointSize=clamp((14.+47.*size*size)/max(1.,-view.z),1.,10.);
    opacity=smoothstep(0.,.23,life)*(.38+.52*size);
   }`,
  fragmentShader:`
   varying float opacity;uniform float storm;
   void main(){
    float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(mix(vec3(.94,1.,1.),vec3(.64,.8,.93),storm),opacity*(1.-smoothstep(.045,.5,r)));
   }`
 }))
 drops.frustumCulled=false
 drops.layers.set(1)
 let cursor=0,carry=0,lastSplash=-1,wet=false
 const origin=new T.Vector3()
 function update(dt:number,t:number,impact:number,boat:T.Group,blade:T.Vector3,swimming=false,overboard=false){
  const {x,z:angle,w:speed,y:z}=hull.value
  const dx=Math.sin(angle),dz=Math.cos(angle)
  const level=wave(blade.x,blade.z,t)
  const immersed=swimming||!overboard&&blade.y<level&&speed>1
  if(immersed&&(!wet||t-lastSplash>(swimming?.34:.15))){
   const hit=ripples.pop()!
   hit.set(blade.x,blade.z,t,wet?.63:1)
   ripples.unshift(hit)
   lastSplash=t
   for(let j=0;j<(wet?6:swimming?74:26);j++){
    const i=cursor++%count,k=i*3
    xyz.setXYZ(i,blade.x,level+.066,blade.z)
    velocity[k]=Math.random()*2.8-1.4
    velocity[k+1]=.8+Math.random()*(wet?1.15:2.24)
    velocity[k+2]=Math.random()*2.3-1.4
    life.setX(i,.48)
   }
  }
  wet=immersed
  carry+=dt*Math.min(speed/7,1)*(175+1340*impact)
  while(carry>=1){
   carry--
   const i=cursor++%count,k=i*3,side=Math.random()<.5?-1:1
   const outrigger=Math.random()<.19
   origin.set((outrigger?-1.85:0)+side*(outrigger?.115:.32),0,
    (outrigger?-1.68:-2.39)+Math.random()*.75).applyQuaternion(boat.quaternion).add(boat.position)
   const water=wave(origin.x,origin.z,t)
   if(origin.y>water+.23)continue
   const scale=outrigger?.66:1
   const outward=side*(.7+Math.random()*1.92+impact*1.6)*scale
   const forward=speed*(.09+.37*Math.random())
   velocity[k]=outward*dz+forward*dx
   velocity[k+1]=(.85+Math.random()*1.65+impact*(1.6+Math.random()*2))*scale
   velocity[k+2]=outward*dx-forward*dz
   const age=dt*Math.random()
   xyz.setXYZ(i,origin.x+velocity[k]*age,water+.04+velocity[k+1]*age,origin.z+velocity[k+2]*age)
   life.setX(i,.39+Math.random()*.21+.31*impact)
  }
  for(let i=0;i<count;i++){
   const remaining=life.getX(i)
   if(remaining<=0)continue
   const k=i*3,px=xyz.getX(i),pz=xyz.getZ(i)
   velocity[k+1]-=9.81*dt
   const py=xyz.getY(i)+velocity[k+1]*dt
   xyz.setXYZ(i,px+velocity[k]*dt,py,pz+velocity[k+2]*dt)
   const landed=velocity[k+1]<0&&py<wave(px,pz,t)
   life.setX(i,landed||Math.abs(px-x)+Math.abs(pz-z)>22?0:remaining-dt)
  }
  life.needsUpdate=xyz.needsUpdate=true
 }
 return {drops,update}
}
