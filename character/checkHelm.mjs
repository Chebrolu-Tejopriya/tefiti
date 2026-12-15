import {Helm,dist,pushOff,clear} from '../helm.ts'
let seed=77291
const random=()=>((seed=seed*16807%2147483647)/2147483647)
let faults=0
for(let n=0;n<500;n++){
 const h=new Helm();h.x=random()*432-216;h.z=80-random()*940;pushOff(h)
 const start={x:h.x,z:h.z}
 const p=pushOff({x:random()*432-216,z:80-random()*940},3.6)
 h.plot(p)
 for(let i=0;i<1800&&h.path.length;i++)h.step(.1,0,0,false)
 if(dist(h,p)>3){
  if(faults<6)console.log(start,p,h.x,h.z,h.path.length,clear(h,h),clear(p,p))
  faults++
 }
}
console.log(faults+' failed courses out of 500')
if(faults)process.exitCode=1
