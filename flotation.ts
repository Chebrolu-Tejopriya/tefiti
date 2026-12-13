import * as T from 'three'
import {hull,storm,wave,trail} from './ocean'

// Spring response to the water plane, integrated in small steps on slow frames.
class Axis {
 value=0
 velocity=0
 step(target:number,frequency:number,dt:number,reset:boolean){
  if(reset){this.value=target;this.velocity=0}
  const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps
  for(let i=0;i<steps;i++){
   this.velocity+=(frequency*frequency*(target-this.value)-1.65*frequency*this.velocity)*h
   this.value+=this.velocity*h
  }
  return this.value
 }
}

export function flotation(){
 const heave=new Axis(),pitchAxis=new Axis(),bank=new Axis(),camera=new Axis()
 const previous=new T.Vector4()
 let lastTime=-1,lastBow=0,impact=0
 return (x:number,z:number,heading:number,speed:number,t:number,dt:number)=>{
  const dx=Math.sin(heading),dz=Math.cos(heading)
  const reset=lastTime<0||z>previous.y+.01||previous.y-z>3
  const sample=(forward:number,side:number)=>wave(x+dx*forward+dz*side,z-dz*forward+dx*side,t)
  const bow=sample(2.22,0),stern=sample(-2.22,0),middle=sample(0,0)
  const port=sample(0,-1.65),starboard=sample(0,.59)
  const target=(middle*3+bow+stern+port+starboard)/7
  const pitchTarget=Math.atan2(bow-stern,4.44)
  const turnRate=reset?0:(heading-previous.z)/Math.max(.01,dt)
  const rollTarget=Math.atan2(starboard-port,2.24)*.77-heading*.105-.052*turnRate
  const pitch=pitchAxis.step(pitchTarget,10,dt,reset)
  const roll=bank.step(rollTarget,8,dt,reset)
  const h=heave.step(target,13,dt,reset)
  // Reserve buoyancy when a short crest strikes the bow or outrigger.
  const support=Math.max(middle-.24,bow-2.22*Math.sin(pitch)-.36,
    stern+2.22*Math.sin(pitch)-.37,port+1.65*Math.sin(roll)-.26)
  const y=Math.max(h,support)+storm.value*.07
  const closing=(bow-lastBow)/Math.max(dt,.01)-heave.velocity
  impact=reset?0:Math.max(impact*Math.exp(-dt*5.8),
    T.MathUtils.smoothstep(closing+.6*(bow-y-2.22*pitch),.55,3.8)*Math.min(speed/6,1))
  lastBow=bow

  // The route progresses toward -Z. Store each metre crossed, including its
  // original speed and timestamp, so old foam stays put while the canoe turns.
  if(reset){
   for(const point of trail)point.set(x,heading,t-9,0)
  }else{
   for(let k=Math.floor(-previous.y)+1;k<=Math.floor(-z);k++){
    const u=(k+previous.y)/(previous.y-z)
    const item=trail.pop()!
    item.set(T.MathUtils.lerp(previous.x,x,u),T.MathUtils.lerp(previous.z,heading,u),
      T.MathUtils.lerp(lastTime,t,u),T.MathUtils.lerp(previous.w,speed,u))
    trail.unshift(item)
   }
  }
  previous.set(x,z,heading,speed)
  hull.value.copy(previous)
  lastTime=t
  return {h:y,pitch,roll,impact,followHeight:camera.step(y,5.2,dt,reset)}
 }
}
