// Head-local metres. Each guide owns a pinned root and six free points.
// The shader interpolates the resulting offsets across the existing curl mesh.
const links=6, lanes=5, step=1/120
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
export function hairMotion(){
 const rest=new Float64Array(lanes*(links+1)*3)
 const offsets=new Float32Array(rest.length)
 const lengths=new Float64Array(rest.length/3)
 for(let i=0;i<lanes;i++){
  const side=(i-2)/2
  for(let j=0;j<=links;j++){
   const f=j/links,k=(i*7+j)*3
   rest[k]=side*(.178+.047*f)+.245*f*f
   rest[k+1]=-.034-(.49-.045*side)*f
   rest[k+2]=-.078-.155*(1-side*side)-.31*f
   if(j)lengths[k/3]=Math.hypot(rest[k]-rest[k-3],rest[k+1]-rest[k-2],rest[k+2]-rest[k-1])
  }
 }
 const p=rest.slice(),prev=rest.slice()
 let previousYaw=NaN,acc=0,turn=0
 function solve(t:number,side:number,aft:number,storm:number,delta:number){
  for(let i=0;i<lanes;i++){
   const root=i*21,outer=Math.abs(i-2)/2
   for(let j=1;j<=links;j++){
    const k=root+3*j,f=j/links
    const delayed=t-.055*j
    const gust=Math.sin(.92*delayed+i*.19)+.53*Math.sin(2.26*delayed-i*.29)
    const ripple=Math.sin(4.7*delayed+i*1.31)+.43*Math.sin(7.8*delayed+i)
    const wind=clamp(.078*aft+.17*storm+.115*gust,-.35,1.1)
    const response=1+.28*outer
    const pull=(84-55*f)/response
    const sway=clamp((side-3.4)*.022+.043*gust+.022*ripple+.023*(i-2),-.19,.21)
    const lift=wind*(.18+.044*outer)+.035*ripple+.022*(i-2)-.052
    for(let axis=0;axis<3;axis++){
     const a=k+axis
     const goal=axis===0?sway:axis===1?lift:-.092*wind+.016*ripple
     const velocity=(p[a]-prev[a])*.946
     prev[a]=p[a]
     p[a]+=velocity+step*step*pull*(rest[a]+goal*f-p[a])
    }
    // Rotate previous and current positions together to preserve inertia.
    const shift=delta*f*(.15+.17*f)
    p[k]+=shift;prev[k]+=shift
   }
   for(let pass=0;pass<12;pass++){
    for(let j=1;j<=links;j++){
     const k=root+3*j
     const x=p[k]-p[k-3],y=p[k+1]-p[k-2],z=p[k+2]-p[k-1]
     const error=1-lengths[k/3]/Math.max(.000001,Math.hypot(x,y,z))
     const correction=error*(j===1?1:.5)
     p[k]-=x*correction;p[k+1]-=y*correction;p[k+2]-=z*correction
     if(j>1){
      p[k-3]+=x*correction;p[k-2]+=y*correction;p[k-1]+=z*correction
     }
     // Keep the central guides behind the neck and shoulder line.
     const shoulder=clamp((-.09-p[k+1])/.15,0,1)
     p[k+2]=Math.min(p[k+2],-.056-.086*shoulder-.065*(1-outer))
    }
   }
  }
 }
 return {offsets,lengths,rest,update(t:number,dt:number,yaw:number,heading:number,speed:number,storm:number){
  const world=yaw-heading
  if(Number.isFinite(previousYaw))turn+=clamp(world-previousYaw,-.25,.25)
  previousYaw=world
  acc+=clamp(dt,0,.1)
  const n=Math.floor((acc+1e-10)/step)
  const cross=3.4+3.5*storm
  const side=cross*Math.cos(world)+speed*Math.sin(yaw)
  const aft=speed*Math.cos(yaw)-cross*Math.sin(world)
  if(n){
   for(let j=0;j<n;j++){
    acc-=step
    solve(t-acc,side,aft,storm,turn/n)
   }
   turn=0
   for(let k=0;k<p.length;k++)offsets[k]=p[k]-rest[k]
  }
  return .2+.8*Math.min(1.2,Math.hypot(side,aft)/12)
 }}
}
