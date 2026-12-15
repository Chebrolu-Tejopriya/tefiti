export type Point={x:number,z:number}
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v))
export const bearing=(a:Point,b:Point)=>Math.atan2(b.x-a.x,a.z-b.z)
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export const bounds={left:-234,right:234,top:-888,bottom:102}
export const shores=[
 [-25,-26,17,20],[33,-45,23,33],[52,-64,24,41],[16,-19,7,3],
 [-39,-70,26,37],[-26,-110,17,6],[48,-136,30,49],
 [26,-179,17,9],[-52,-196,36,49],[-58,-250,21,21],[55,-290,41,63],
 [-34,-312,18,15],[39,-359,23,35],[-46,-414,24,20],[32,-466,16,18],[-39,-498,21,25],[52,-547,28,40],
 [-47,-626,32,39],[29,-662,18,15],[-32,-690,21,7],
 [0,-796,55,88],[-44,-792,34,51],[45,-803,38,57],
 [-139,-78,29,42],[-98,-136,17,17],[154,-162,32,38],[98,-106,16,14],
 [-152,-322,32,34],[-98,-363,19,23],[153,-403,31,46],[86,-434,17,13],
 [-48,13,30,39],[49,6,32,41],[-57,44,20,12],[66,48,21,16],
 [147,-576,33,36],[-139,-542,26,31],[-147,-716,31,38],[150,-731,38,47]
]
// Shared mooring coordinates for the rendered village and navigation.
export const drumStage={x:-106,z:-91,deckOffset:-.91}
export const villageHuts=Array.from({length:3},(_,i)=>({x:-115-i*4,z:-83-i*7}))
// Overlapping discs cover the plank corners and projecting float tips.
// Use the same footprints for steering, swept routes, recoil and swimming.
const village=[
 ...[-1.35,0,1.35].map(dx=>[drumStage.x+drumStage.deckOffset+dx,drumStage.z,2.36]),
 ...villageHuts.map(({x,z})=>[x,z,3.75])
]
// The hull reaches 3m, the leeward spar sweeps over 4m when heeled.
// Low decks can pass under the rig, tall objects must clear its full arc.
const tall=(x:number,z:number,r:number)=>[x,z,r,1.45]
const falls=(x:number,z:number,a:number,s:number)=>Array.from({length:6},(_,i)=>{
 const u=(i*2-5)*1.18,v=-3.55+Math.abs(u)*.31
 return tall(x+s*(Math.cos(a)*u+Math.sin(a)*v),z+s*(Math.cos(a)*v-Math.sin(a)*u),3.48*s)
})
// Keep the formation rigid and leave clearance for all three hulls.
export const patrol={x:125,z:-323,hunting:false}
// Same order as the three GLB vessels. The chart uses the swept radius,
// while actual contacts use the narrower deck and individual hulls.
export const formation=[-1,0,1].map(dir=>({
 x:14*dir,z:dir?-2:-17,yaw:-dir*.48,scale:dir?1:1.17,
 rail:dir?3.74:7.74,end:dir?4.62:7.37,
 half:dir?7:10.5,width:dir?1.34:2.2,
 keels:dir?[-2.17,2.17]:[-4.34,0,4.34]
}))
const ships=formation.map(f=>tall(patrol.x+f.x,patrol.z+f.z,f.keels.length===3?14.25:8.1))
export const fleetYaw=(i:number,t:number)=>formation[i].yaw+.035*Math.sin(t+i)
let patrolTime=0
let patrolPhase=0,chartX=125,chartZ=-323
export function advancePatrol(p:Point,dt:number,t=patrolTime+dt,pursue=false){
 patrolTime=t
 const free=clamp((dist(p,patrol)-43)/28,0,1)
 patrolPhase+=dt*.16*free
 const range=Math.hypot(p.x-125,p.z+323)
 patrol.hunting=pursue&&range<(patrol.hunting?88:69)
 const goal=patrol.hunting?p:{x:125+10*Math.sin(patrolPhase),z:-323}
 const step=Math.min(1,dt*(patrol.hunting?7.6:4)/Math.max(.001,dist(goal,patrol)))
 const x=clamp(patrol.x+(goal.x-patrol.x)*step,105,151)
 const z=clamp(patrol.z+(goal.z-patrol.z)*step,-346,-313)
 if(!dt||ships.some(([, ,r],i)=>{
  const cx=x+formation[i].x,cz=z+formation[i].z
  return Math.hypot(cx-p.x,cz-p.z)<r+6||Math.hypot(cx-125,cz+309)<r+4.5||
    shores.some(([sx,sz,sr])=>Math.hypot(cx-sx,cz-sz)<sr+r+1)
 }))return
 patrol.x=x;patrol.z=z
 ships.forEach((s,i)=>{s[0]=x+formation[i].x;s[1]=z+formation[i].z})
}
const reefHome={x:-10,z:-624}
const crabHome={x:0,z:-439}
const crabBody=tall(crabHome.x,crabHome.z,6.2)
const fireBody=tall(reefHome.x,reefHome.z,6)
const fixed=[
 ...ships,fireBody,tall(0,-742,7),
 ...shores.map(([x,z,r])=>tall(x,z,r)),...village,
 tall(20,-248,10.7),tall(-27,-64,14.6),tall(29,-56,15),
 ...falls(10.4,-39,-1.22,1),...falls(-21.8,27,.86,1.2)
]
let rocks=fixed
let reefMoved=false
let configuration=''
export function setSolids(active:number[],done:number[]){
 const key=active.join(',')+':'+done.includes(1)+':'+done.includes(2)+':'+done.includes(9)
 if(key===configuration)return
 configuration=key
 rocks=fixed.slice()
 if(!done.includes(1))rocks.push([114,-161,2.12])
 if(done.includes(2))rocks.push(tall(-6,-280,3.85),tall(-14,-286,3.85))
 if(active.includes(0))rocks.push([4,-47,1.25])
 if(active.includes(4))rocks.push(tall(106,-402,2))
 if(!done.includes(9))rocks.push(crabBody)
 if(active.includes(10))rocks.push(tall(0,-556,5))
 rebuild()
}
function padding(pad:number,extra=0){return pad+(pad>=2.9?extra:0)}
// Clip the entire camera boom, not just its endpoint.
export function cameraFraction(p:Point,eye:Point){
 const dx=eye.x-p.x,dz=eye.z-p.z,d2=dx*dx+dz*dz
 if(d2<.0001)return 1
 let fraction=1
 if(dist(p,patrol)<55){
  const steps=Math.ceil(Math.sqrt(d2)/.24)
  for(let j=1;j<=steps;j++){
   if(fleetContact(p.x+dx*j/steps,p.z+dz*j/steps,.47,true)){fraction=(j-1)/steps;break}
  }
 }
 for(const o of rocks){
  if(ships.includes(o))continue
  const [x,z,r]=o
  const u=x-p.x,v=z-p.z,dot=u*dx+v*dz
  if(dot<=0)continue
  const disc=dot*dot-d2*(u*u+v*v-(r+.52)**2)
  if(disc>0)fraction=Math.min(fraction,Math.max(0,(dot-Math.sqrt(disc))/d2))
 }
 return fraction
}
export function pushOff(p:Point,pad=3){
 for(let i=0;i<32;i++){
  p.x=clamp(p.x,bounds.left,bounds.right);p.z=clamp(p.z,bounds.top,bounds.bottom)
  let hit=false
  for(const [x,z,r,extra] of rocks){
   const margin=padding(pad,extra)
   const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
   if(d>=r+margin)continue
   hit=true
   p.x=x+(d?dx/d:1)*(r+margin+.01)
   p.z=z+(d?dz/d:0)*(r+margin+.01)
  }
  if(!hit)return p
 }
 // Resolve the narrow cusp of two intersecting footprints.
 if(!clear(p,p,pad-.03)){
  for(let r=.2;r<90;r+=.5)for(let j=0;j<24;j++){
   const q={x:p.x+r*Math.cos(j*Math.PI/12),z:p.z+r*Math.sin(j*Math.PI/12)}
   if(clear(q,q,pad))return Object.assign(p,q)
  }
 }
 return p
}
export function clear(a:Point,b:Point,pad=2.95){
 const dx=b.x-a.x,dz=b.z-a.z
 return rocks.every(([x,z,r,extra])=>{
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  return (x-a.x-t*dx)**2+(z-a.z-t*dz)**2>=(r+padding(pad,extra))**2
 })
}
// A visibility graph around the coasts allows a course to cross the central
// reef in either direction. Build neighbours once, then search on chart taps.
const nodes:Point[]=[]
const edges=new Map<number,number[]>()
function rebuild(){
 reefMoved=false
 chartX=patrol.x;chartZ=patrol.z
 nodes.length=0
 edges.clear()
 for(const [x,z,r,extra=0] of rocks)for(let i=0;i<14;i++){
  const angle=i*Math.PI/7,arm=(r+extra+4.5)/Math.cos(Math.PI/14)
  const p={x:x+arm*Math.cos(angle),z:z+arm*Math.sin(angle)}
  if(clear(p,p,3.6))nodes.push(p)
 }
}
rebuild()
export function route(start:Point,end:Point):Point[]{
 const goal=pushOff({...end},3.6)
 // A hand-steered canoe may be closer to shore than the chart permits.
 if(!clear(start,start)){
  const exit=pushOff({...start},3.6)
  if(!clear(exit,exit))return []
  return [exit,...route(exit,goal)]
 }
 if(clear(start,goal))return [goal]
 if(reefMoved||chartX!==patrol.x||chartZ!==patrol.z)rebuild()
 const cost=nodes.map(p=>clear(start,p)?dist(p,start):Infinity)
 const parent=nodes.map(()=>-1),remaining=new Set(nodes.keys())
 while(remaining.size){
  let best=Infinity,i=-1
  for(const j of remaining){
   const estimate=cost[j]+dist(nodes[j],goal)
   if(estimate<best){i=j;best=estimate}
  }
  if(i<0)break
  remaining.delete(i)
  const p=nodes[i]
  if(clear(p,goal)){
   const path=[goal]
   for(let j=i;j!==-1;j=parent[j])path.unshift(nodes[j])
   return path
  }
  if(!edges.has(i))edges.set(i,nodes.flatMap((q,j)=>dist(p,q)<190&&clear(p,q,3.3)?[j]:[]))
  for(const j of edges.get(i)!){
   const next=cost[i]+dist(p,nodes[j])
   if(next<cost[j]){cost[j]=next;parent[j]=i}
  }
 }
 return []
}
// Free sailing has its own attack cycle. Aiming ends before the leap, so
// sailing out of the marked patch always dodges, regardless of frame rate.
export class PatrolRaid {
 ship=0
 dodges=0
 respite=0
 hits=0
 guarded=false
 elapsed=0
 target:Point|null=null
 cooldown=0
 impact=0
 landed=false
 readonly warning=1.05
 readonly flight=1.35
 readonly radius=2.65
 get airborne(){return this.target!==null&&this.elapsed>=this.warning}
 get progress(){return clamp((this.elapsed-this.warning)/this.flight,0,1)}
 update(dt:number,h:Helm,enabled:boolean,companion:boolean){
  this.respite=Math.max(0,this.respite-dt)
  this.impact=Math.max(0,this.impact-dt)
  const nearest=Math.min(...ships.map(([x,z])=>Math.hypot(h.x-x,h.z-z)))
  if(!enabled||this.respite>0||h.swimmer||h.grace>0||nearest>54){
   this.target=null
   this.dodges=this.elapsed=this.impact=this.hits=0
   this.cooldown=h.swimmer||h.grace>0?2:0
   this.guarded=false
   return
  }
  if(!this.target){
   this.cooldown=Math.max(0,this.cooldown-dt)
   if(nearest>(patrol.hunting?46:42)||this.cooldown>0)return
   for(let i=0;i<ships.length;i++){
    this.ship=(this.ship+1)%ships.length
    const [x,z]=ships[this.ship]
    if(Math.hypot(h.x-x,h.z-z)<=46)break
   }
   this.target={x:h.x,z:h.z}
   this.elapsed=0
   return 'warn'
  }
  if(this.impact>0)return
  if(this.elapsed>=this.warning+this.flight){
   this.target=null
   this.cooldown=1.1
   return
  }
  this.elapsed+=dt
  if(!this.airborne){
   this.target.x=h.x;this.target.z=h.z
   return
  }
  if(this.elapsed<this.warning+this.flight)return
  this.impact=.65
  this.landed=dist(h,this.target)<=this.radius
  if(!this.landed){
   h.wind=Math.min(1,h.wind+.35)
   if(++this.dodges===3){this.respite=30;h.wind=1;return 'escape'}
   return 'miss'
  }
  this.dodges=0
  if(companion&&!this.guarded){this.guarded=true;return 'guard'}
  h.speed*=.28
  if(++this.hits>=3){
   h.overboard()
   return 'fall'
  }
  return 'hit'
 }
}
type Edge={x:number,z:number,dx:number,dz:number,len2:number,high:boolean}
const cells=new Map<number,Edge[]>()
const cell=(v:number)=>Math.floor(v/3)
export function addShoreEdge(x:number,z:number,bx:number,bz:number,high=false){
 const dx=bx-x,dz=bz-z,len2=dx*dx+dz*dz
 if(len2<1e-10)return
 const edge={x,z,dx,dz,len2,high}
 for(let i=cell(Math.min(x,bx));i<=cell(Math.max(x,bx));i++)
  for(let j=cell(Math.min(z,bz));j<=cell(Math.max(z,bz));j++){
   const key=i*1024+j
   if(!cells.has(key))cells.set(key,[])
   cells.get(key)!.push(edge)
  }
}
// Taper the contact points to match the canoe and its smaller port float.
const probes:number[][]=[]
for(let i=-10;i<=10;i++){
 const a=i/10
 probes.push([0,2.84*a,.66-.51*a*a],[-1.85,1.94*a,.27-.16*a*a])
}
for(const z of [-1.25,1.25])probes.push([.81,z,.12],[-.91,z,.34])
for(let i=1;i<=9;i++)probes.push([3.48*i/9,-1.25*i/9,.23,1])
const traced=new Set(fixed.filter(o=>!village.includes(o)&&!ships.includes(o)&&o!==fixed[3]&&o!==fixed[4]))
// Narrow phase in each vessel's local coordinates. The deck overhang
// catches the sail without turning a rigging scrape into a hull impact.
function fleetContact(x:number,z:number,r:number,high:boolean,
 contact?:(dx:number,dz:number,r:number,rig:boolean)=>void){
 let touch=false
 for(let i=0;i<ships.length;i++){
  const [cx,cz,bound]=ships[i],dx=x-cx,dz=z-cz
  if(dx*dx+dz*dz>(bound+r)**2)continue
  const f=formation[i],a=fleetYaw(i,patrolTime),c=Math.cos(a),s=Math.sin(a)
  const u=(c*dx-s*dz)/f.scale,v=(s*dx+c*dz)/f.scale
  const report=(du:number,dv:number,radius:number)=>{
   const reach=r+radius*f.scale
   if((du*du+dv*dv)*f.scale*f.scale>=reach*reach)return
   touch=true
   contact?.((c*du+s*dv)*f.scale,(c*dv-s*du)*f.scale,reach,high)
  }
  if(high){
   const du=u-clamp(u,-f.rail,f.rail),dv=v-clamp(v,-f.end,f.end)
   if(du||dv)report(du,dv,.19)
   else if(f.rail-Math.abs(u)<f.end-Math.abs(v))report(Math.sign(u)||1,0,1.19+f.rail-Math.abs(u))
   else report(0,Math.sign(v)||1,1.19+f.end-Math.abs(v))
  }
  // Sample the same tapered planking function as character/fleet.py.
  for(const keel of f.keels){
   if(Math.abs(u-keel)>f.width+.3+r/f.scale)continue
   const mid=Math.round(20*v/f.half)
   for(let j=Math.max(-20,mid-6);j<=Math.min(20,mid+6);j++){
    const taper=Math.cos(j*Math.PI/40)**.57
    report(u-keel,v-j*f.half/20,.14+f.width*taper)
   }
   if(high)report(u-keel,v-Math.sign(v)*(f.half+.28),.46)
  }
 }
 return touch
}
// Test the swim corridor against the waterline, including beaches that
// lie inside the conservative route planner's exclusion circles.
function swimClear(a:Point,b:Point){
 if(!cells.size&&dist(a,patrol)>55)return clear(a,b,1.42)
 const dx=b.x-a.x,dz=b.z-a.z
 const count=Math.ceil(Math.hypot(dx,dz)/.45)||1
 for(let n=0;n<=count;n++){
  const x=a.x+dx*n/count,z=a.z+dz*n/count
  for(let i=cell(x-.68);i<=cell(x+.68);i++)for(let j=cell(z-.68);j<=cell(z+.68);j++){
   const edges=cells.get(i*1024+j)
   if(!edges)continue
   for(const e of edges){
    if(e.high)continue
    const u=x-e.x,v=z-e.z,f=clamp((u*e.dx+v*e.dz)/e.len2,0,1)
    if((u-f*e.dx)**2+(v-f*e.dz)**2<.68**2)return false
   }
  }
  if(fleetContact(x,z,.55,false))return false
  for(const o of rocks)if(!ships.includes(o)&&!traced.has(o)&&(x-o[0])**2+(z-o[1])**2<(o[2]+.68)**2)return false
 }
 return true
}
function resolveHull(p:Point,yaw:number){
 const first=separate(p,yaw)
 if(first.depth&&dist(p,patrol)<40){
  // A bow and an adjacent deck can touch on the same frame.
  for(let i=0;i<12;i++){
   const next=separate(p,yaw)
   if(!next.depth)break
   if(i===11)return {...first,blocked:true}
  }
 }
 return {...first,blocked:false}
}
function separate(p:Point,yaw:number){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 let nx=0,nz=0,depth=0,rig=false
 function test(dx:number,dz:number,r:number,high:boolean){
  const d2=dx*dx+dz*dz
  if(d2>=r*r||d2<1e-12)return
  const d=Math.sqrt(d2)
  if(r-d>depth){depth=r-d;nx=dx/d;nz=dz/d;rig=high}
 }
 if(cells.size)for(const [side,along,r,high] of probes){
  const x=p.x+c*side-s*along,z=p.z+s*side+c*along
  for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
   const edges=cells.get(i*1024+j)
   if(!edges)continue
   for(const e of edges){
    if(e.high!==!!high)continue
    const u=x-e.x,v=z-e.z,f=clamp((u*e.dx+v*e.dz)/e.len2,0,1)
    test(u-f*e.dx,v-f*e.dz,r,e.high)
   }
  }
 }
 for(const o of rocks){
  // Headless navigation tests have no render geometry.
  if(ships.includes(o)||cells.size&&traced.has(o))continue
  const [cx,cz,r]=o
  if(Math.abs(cx-p.x)>r+4||Math.abs(cz-p.z)>r+4)continue
  for(const [side,along,size,high] of probes){
   if(high)continue
   test(p.x+c*side-s*along-cx,p.z+s*side+c*along-cz,r+size,false)
  }
 }
 if(Math.abs(p.x-patrol.x)<29&&Math.abs(p.z-patrol.z)<37){
  for(const [side,along,r,high] of probes){
   fleetContact(p.x+c*side-s*along,p.z+s*side+c*along,r+(high?.24:0),!!high,test)
  }
  // Mast, pennant and the curved portion of the wind-filled sail.
  for(const [side,along,r] of [[0,0,.52],[-1.4,.35,.46],[1.6,-1.1,.6],[2.52,-1.34,.52]]){
   fleetContact(p.x+c*side-s*along,p.z+s*side+c*along,r,true,test)
  }
 }
 if(depth){p.x+=nx*(depth+.001);p.z+=nz*(depth+.001)}
 return {nx,nz,depth,rig}
}

// The reef guardian commits to a position before striking. Moving after the
// warning always works, even if the canoe is still inside the pursuit radius.
class ReefChase {
 x:number;z:number;yaw=.11
 readonly home:Point
 readonly body:number[]
 readonly crab:boolean
 constructor(home:Point,body:number[]){
  this.home=home;this.body=body;this.crab=home===crabHome
  this.x=home.x;this.z=home.z
 }
 active=false
 target:Point|null=null
 elapsed=0
 rest=0
 side=1
 combo=0
 get windup(){return this.crab?1.65:1.65-.16*this.combo}
 readonly radius=3.3
 get warning(){return !!this.target&&this.elapsed<this.windup}
 get reach(){
  if(!this.target)return 0
  const u=clamp(1+(this.elapsed-this.windup)/.48,0,1)
  return u*u*(3-2*u)*clamp(1-(this.elapsed-this.windup)/.66,0,1)
 }
 private move(x:number,z:number){
  if(this.x===x&&this.z===z)return
  this.x=this.body[0]=x;this.z=this.body[1]=z
  reefMoved=true
 }
 reset(){
  this.move(this.home.x,this.home.z)
  this.active=false;this.target=null;this.rest=this.elapsed=this.combo=0;this.yaw=.11
 }
 update(dt:number,h:Helm,enabled:boolean){
  if(!enabled){this.reset();return}
  const range=dist(h,this.home),gap=dist(h,this)
  const escaped=this.active&&range>52
  // Finish the follow-through even when this strike caused a fall.
  if(this.target&&!this.warning){
   this.elapsed+=dt
   this.rest=Math.max(0,this.rest-dt)
   if(this.elapsed>=this.windup+.66){
    this.target=null
    if(!this.crab)this.combo=(this.combo+1)%3
   }
   return
  }
  if(h.swimmer||h.grace>0||escaped){
   this.active=false;this.target=null;this.combo=0;this.rest=1
   if(h.swimmer||h.grace>0)return
  }
  const spotted=!this.active&&range<37
  if(spotted)this.active=true
  this.rest=Math.max(0,this.rest-dt)
  if(this.target){
   const before=this.elapsed
   this.elapsed+=dt
   if(before<this.windup&&this.elapsed>=this.windup){
    this.rest=this.crab?2:this.combo===2?2.15:.87
    if(dist(this.target,h)<=this.radius){
     h.overboard()
     return 'caught'
    }
    return 'dodge'
   }
   return
  }
  const aim=this.active?h:this.home
  const d=dist(this,aim)
  const angle=this.active?Math.atan2(h.x-this.x,h.z-this.z):.11
  this.yaw+=clamp(wrap(angle-this.yaw),-dt*3,dt*3)
  if(this.active&&gap<=(this.crab?12.8:15)&&this.rest===0&&Math.abs(wrap(angle-this.yaw))<.14){
   this.yaw=angle;this.target={x:h.x,z:h.z};this.elapsed=0;this.side*=-1
   return 'warn'
  }
  const step=Math.min(d-(this.active?(this.crab?10.8:12):0),dt*(this.active?(this.crab?7.8:8.3):4.5))
  if(step>0){
   const x=this.x+(aim.x-this.x)*step/d,z=this.z+(aim.z-this.z)*step/d
   if((!this.active||dist({x,z},this.home)<30)&&dist({x,z},h)>10&&
      shores.every(([sx,sz,r])=>Math.hypot(x-sx,z-sz)>r+4))
    this.move(x,z)
  }
  if(escaped)return 'escape'
  if(spotted)return 'pursuit'
 }
}
export const reef=new ReefChase(reefHome,fireBody)
export const pincers=new ReefChase(crabHome,crabBody)

export class Helm {
 x=0;z=0;heading=0;speed=0;rudder=0;path:(Point & {stop?:boolean})[]=[];grounded=false
 swimmer:Point|null=null
 fall=0
 climb=0
 driftHeading=0
 impactHeading=0
 rebound=0
 readonly raid=new PatrolRaid()
 wind=1
 burst=0
 shells=0
 get rechargeDistance(){return 160-8*Math.min(10,this.shells)}
 catchWind(){
  if(this.swimmer||this.wind<1||this.burst>0)return false
  this.path=[]
  this.wind=0
  this.burst=2
  return true
 }
 overboard(){
  this.burst=0
  this.path=[]
  this.swimmer={x:this.x,z:this.z}
  this.fall=this.climb=0
  this.impactHeading=this.heading
  this.rebound=this.heading+(this.speed>=0?Math.PI:0)
  this.speed=-Math.sign(this.speed||1)*(9.65+Math.min(1,Math.abs(this.speed)/17)*1.25)
  // In a narrow channel, glance along the shore instead of pinning
  // the swimmer under the turning hull against a second rock.
  this.driftHeading=this.heading
  const run=this.speed/1.85
  for(let i=0;i<=48;i++){
   const a=this.heading+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/24
   const end={x:this.x+Math.sin(a)*run,z:this.z-Math.cos(a)*run}
   if(end.x<bounds.left||end.x>bounds.right||end.z<bounds.top||end.z>bounds.bottom||!clear(end,end,3))continue
   this.driftHeading=a
   break
  }
  this.rudder=0
 }
 get entry(){return clamp(this.fall/.96,0,1)}
 grace=0
 // Distance from the swimmer's shoulders to the hull or outrigger, in boat space.
 swimGap(p=this.swimmer){
  if(!p)return Infinity
  const dx=p.x-this.x,dz=p.z-this.z,c=Math.cos(this.heading),s=Math.sin(this.heading)
  const lateral=c*dx+s*dz,along=Math.abs(c*dz-s*dx)
  const hull=Math.hypot(Math.max(0,Math.abs(lateral)-.63),Math.max(0,along-2.96))
  const float=Math.hypot(Math.max(0,Math.abs(lateral+.96)-1.18),Math.max(0,along-2))
  return Math.min(hull,float)
 }
 get canBoard(){return !!this.swimmer&&this.entry===1&&this.swimGap()<1.57&&!this.climb}
 board(){
  if(this.canBoard)this.climb=.01
 }
 plot(p:Point){this.path=route(this,p)}
 step(dt:number,turn:number,thrust:number,brake:boolean){
  this.grace=Math.max(0,this.grace-dt)
  if(this.swimmer){
   this.fall+=dt
   if(this.fall<=0)return
   // Drift away from contact while turning gradually.
   const turnBack=clamp((this.fall-.46)/1.96,0,1)
   this.heading=this.impactHeading+(this.rebound-this.impactHeading)*turnBack*turnBack*(3-2*turnBack)
   if(this.climb){
    this.climb+=dt/1.65
    if(this.climb>=1){this.heading=this.rebound;this.speed=0;this.grounded=false;this.swimmer=null;this.grace=1.3;this.climb=0;return}
   }else if(this.entry===1){
    // Screen-relative swimming. Forward always closes the distance to the canoe.
    const a=bearing(this.swimmer,this)
    const stride=dt*2.45/Math.max(1,Math.hypot(thrust,turn))
    const p=this.swimmer
    const old={...p}
    p.x+=(Math.sin(a)*thrust+Math.cos(a)*turn)*stride
    p.z+=(-Math.cos(a)*thrust+Math.sin(a)*turn)*stride
    if(!cells.size&&dist(this,patrol)>55)pushOff(p,1.52)
    // Leave space for the bow to swing past during the rebound.
    const turning=turnBack<1&&this.rebound!==this.impactHeading
    if(dist(this,p)>16||(turning&&dist(this,p)<4.11)||this.swimGap(p)<1.07||!swimClear(this,p))Object.assign(p,old)
   }
   const decay=Math.exp(-1.85*dt)
   const drift=this.speed*(1-decay)/1.85
   this.speed*=decay
   const back={x:this.x+Math.sin(this.driftHeading)*drift,z:this.z-Math.cos(this.driftHeading)*drift}
   resolveHull(back,this.heading)
   if(swimClear(back,this.swimmer)){this.x=back.x;this.z=back.z}
   else this.speed=0
   return
  }
  if(turn||thrust||brake)this.path=[]
  if(brake||thrust<0||this.path.length)this.burst=0
  const boosting=this.burst>0
  this.burst=Math.max(0,this.burst-dt)
  const startX=this.x,startZ=this.z
  let target=boosting?23:brake?0:thrust>0?thrust*17:thrust<0?thrust*6:0
  const point=this.path[0]
  if(point){
   const gap=dist(this,point)
   const error=wrap(bearing(this,point)-this.heading)
   turn=clamp(error*2.5,-1,1)
   target=clamp(gap*1.5,1.1,15)*Math.max(0,Math.cos(error*1.75))*(Math.abs(error)<1?1:0)
   if(gap<1.3&&(this.path.length===1||clear(this,this.path[1]))){
    this.path.shift()
    if(!this.path.length)target=0
   }
  }
  this.rudder+=(turn-this.rudder)*(1-Math.exp(-dt*9))
  const oldHeading=this.heading
  this.heading+=this.rudder*dt*(1.9-.036*Math.abs(this.speed))
  this.speed+=(target-this.speed)*(1-Math.exp(-dt*(boosting||brake||point?5:thrust?2.2:1.8)))
  // Sweep rotation as well as travel. Even at 10 fps a tip moves less
  // than its radius per slice, so it cannot skip through a thin ledge.
  const yaw=this.heading-oldHeading
  const navigating=point&&clear(this,this)
  const steps=navigating?1:Math.max(1,Math.ceil((Math.abs(this.speed*dt)+4*Math.abs(yaw))/.1))
  this.grounded=false
  for(let j=1;j<=steps;j++){
   const lastX=this.x,lastZ=this.z,lastYaw=oldHeading+yaw*(j-1)/steps
   this.heading=oldHeading+yaw*j/steps
   const vx=Math.sin(this.heading)*this.speed,vz=-Math.cos(this.heading)*this.speed
   this.x+=vx*dt/steps;this.z+=vz*dt/steps
   const edgeX=clamp(this.x,bounds.left,bounds.right),edgeZ=clamp(this.z,bounds.top,bounds.bottom)
   if(edgeX!==this.x||edgeZ!==this.z){
    this.x=edgeX;this.z=edgeZ;this.grounded=true;this.speed=0
    break
   }
   if(navigating){
    const x=this.x,z=this.z
    pushOff(this)
    if(Math.hypot(this.x-x,this.z-z)>.01){this.grounded=true;this.speed*=.7;break}
    continue
   }
   const hit=resolveHull(this,this.heading)
   if(!hit.depth)continue
   this.grounded=true
   if(hit.blocked){
    this.x=lastX;this.z=lastZ;this.heading=lastYaw
    this.speed=this.rudder=0
    break
   }
   const closing=Math.max(0,-vx*hit.nx-vz*hit.nz)
   const ratio=closing/Math.max(.01,Math.abs(this.speed))
   if(!point&&!this.grace&&!hit.rig&&closing>=4.5&&ratio>=.48){
    this.overboard()
    this.fall=-.14
    return
   }
   // Keep tangential travel when grazing, dissipate head-on motion.
   this.speed*=Math.max(0,1-ratio*ratio)
   if(Math.abs(this.speed)<.25)this.speed=0
  }
  if(!boosting&&!point&&!this.grounded&&this.speed>4){
   this.wind=Math.min(1,this.wind+Math.hypot(this.x-startX,this.z-startZ)/this.rechargeDistance)
  }
  if(this.grounded){
   this.burst=0
   if(point&&this.path.length){
    // Keep an explicit shell stop when a collision forces a new approach.
    const stop=this.path.findIndex(q=>q.stop)
    if(stop<0)this.plot(this.path.at(-1)!)
    else{
     const approach=route(this,this.path[stop])
     this.path=approach.length?[...approach,...this.path.slice(stop+1)]:[]
    }
   }
  }
 }
}
