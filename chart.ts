import {symbols} from './emblems'
import {bounds,clamp,dist,Helm,shores,patrol,route,type Point} from './helm'
import {sites,shells,rayPath} from './story'

export function chart(helm:Helm){
 const canvas=document.querySelector<HTMLCanvasElement>('#atlas')!
 const mini=document.querySelector<HTMLCanvasElement>('#radar')!
 const chart=document.querySelector<HTMLElement>('#chart')!
 const ctx=canvas.getContext('2d')!,radar=mini.getContext('2d')!
 let target:Point={x:0,z:0},active:number[]=[],done:number[]=[],collected:number[]=[],medals:number[]=[]
 let cursor:Point={x:0,z:0},moving=false
 let points:Point[]=[],chosen=-1,scale=1,landscape=true
 const dx=bounds.right-bounds.left,dz=bounds.bottom-bounds.top
 function project(p:Point){
  return landscape?[(bounds.bottom-p.z)*scale,(p.x-bounds.left)*scale]:[(p.x-bounds.left)*scale,(p.z-bounds.top)*scale]
 }
 const names=['Tala','Tangled net','Storm rescue','Drum circle','Maui','Spirit ray','Te Kā','Te Fiti','Coconut pirates','Blue hole','Cyclone']
 const landmarks=[8,6,7]
 const actions=['Hear Tala’s warning','Free the trapped turtle','Shield the ember to guide a lost canoe','Repeat the five drum notes','Choose how Maui helps','Escort the ray through the western passage','Match three heartbeats to pass the fire','Return the Heart','Dodge the coconut raiders','Outwit the crab and recover the hook','Steer against the wind']
 const detour=document.querySelector<HTMLButtonElement>('#detour')!
 const plot=document.querySelector<HTMLButtonElement>('#plot')!
 const branches=new Map<number,Point[]>()
 const links=[[0,1],[0,2],[0,3],[1,4],[2,4],[3,4],[4,8],[8,9],[9,5],[5,10],[10,6],[6,7]]
 const legs=links.map(([a,b])=>a===5?[...rayPath,...route(rayPath.at(-1)!,sites[b])]:[sites[a],...route(sites[a],sites[b])])
 const position=(i:number)=>i===5&&active.includes(5)?target:sites[i]
 let via=-1,alternative=-1
 const length=(path:Point[])=>path.reduce((sum,q,i)=>sum+dist(q,i?path[i-1]:helm),0)
 function select(p:Point,id=-1,useShell=false){
  chosen=id;cursor={...p}
  const locked=id>=0&&!active.includes(id)&&!done.includes(id)
  const visit=locked&&landmarks.includes(id)
  points=locked&&!visit?[]:route(helm,p)
  alternative=-1
  let best=Infinity
  if(active.includes(id))shells.forEach((shell,i)=>{
   if(collected.includes(i)||dist(helm,shell)<4)return
   // Give each encounter a distinct discovery along its approach.
   const preferred=[0,2,5,1,6,4,7,9,3,6,7][id]
   const score=i===preferred?0:dist(helm,shell)+dist(shell,p)
   if(score<best){best=score;alternative=i}
  })
  via=useShell?alternative:-1
  if(via>=0){
   const first=route(helm,shells[via]),second=route(shells[via],p)
   if(first.length)Object.assign(first.at(-1)!,{stop:true})
   points=first.length&&second.length?[...first,...second]:[]
  }
  const missing=[1,2,3].filter(i=>!done.includes(i)).map(i=>names[i])
  const unlock=id<=3?'Meet Tala first':id===4?'Still needed · '+missing.join(' / '):'Finish '+names[links.find(pair=>pair[1]===id)?.[0]??0]+' first'
  const shell=shells.findIndex((s,i)=>!collected.includes(i)&&dist(p,s)<1)
  const title=id>=0?sites[id].name:shell>=0?'Shell '+(shell+1):'Dropped pin'
  document.querySelector('#destination')!.textContent=title+(locked&&!visit?' · Locked':' · '+Math.ceil(length(points))+' m')
  document.querySelector('#detailRoute')!.textContent=visit?'Visit now · '+unlock+' to start the encounter':locked?unlock:done.includes(id)?'Completed · Revisit this island':id<0?'Sail here or select a story marker':(via>=0?'Collect shell '+(via+1)+' first · ':'')+actions[id]
  plot.disabled=!points.length
  detour.hidden=alternative<0
  detour.textContent=via>=0?'Direct route':'Via shell '+(alternative+1)
  document.querySelectorAll('#places button').forEach((el,j)=>el.setAttribute('aria-pressed',String(active[j]===id)))
  draw()
 }
 function toggle(){if(alternative>=0)select(position(chosen),chosen,via<0)}
 detour.onclick=toggle
 function trail(path:Point[],color:string,width:number,dash:number[]){
  ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath()
  path.forEach((p,i)=>{const [x,y]=project(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})
  ctx.stroke();ctx.setLineDash([])
 }
 function pick(p:Point){
  const nearest=sites.map((_,i)=>i).sort((a,b)=>dist(p,position(a))-dist(p,position(b)))[0]
  const shell=shells.find((q,i)=>!collected.includes(i)&&dist(p,q)*scale<10)
  if(shell&&dist(p,shell)<dist(p,position(nearest)))select(shell)
  else if(dist(p,position(nearest))*scale<17)select(position(nearest),nearest)
  else select(p)
 }
 // A continuous skyline, sunlit slopes and overlapping foothills in island-radius units (100).
 const relief=[
  ['#153f39',new Path2D('M-69 24 Q-57 14 -47 -10 Q-41 -23 -30 -19 L-22 -16 Q-17 -18 -12 -34 Q-7 -48 3 -47 Q11 -47 16 -35 L29 -9 Q39 -25 48 -9 Q54 8 69 22 Q41 35 14 30 Q-21 41 -69 24Z')],
  ['#82aa69',new Path2D('M-61 21 Q-53 14 -44 -8 Q-39 -19 -32 -15 L-25 -11 L-42 15Z M-45 22 Q-22 -4 -9 -32 Q-4 -46 5 -42 Q-1 -31 1 -24 Q3 -17 -6 -7 L-18 13Z M22 13 Q36 -19 42 -11 Q36 -4 37 3Z')],
  ['#427e50',new Path2D('M-61 23 Q-36 3 -18 11 Q-6 16 8 5 Q23 -8 37 5 L61 22 Q43 30 18 26 Q-15 36 -61 23Z')],
  ['#94b96e',new Path2D('M-52 21 Q-33 5 -17 15 Q-35 14 -52 21Z M-18 26 Q-6 23 10 8 Q19 0 28 4 Q17 6 10 16 Q3 25 -18 26Z')]
 ] as const
 function island(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,i:number){
  for(const [s,c] of [[1.26,'#20838366'],[1.1,'#56b4a088'],[1,'#e9c789'],[.88,'#4e9873'],[.61,'#286759'],[.34,'#174f4a']] as const){
   ctx.fillStyle=c;ctx.beginPath()
   for(let j=0;j<=60;j++){
    const a=j*Math.PI/30,k=r*s*(.97+.13*Math.sin(3*a+i*4)+.11*Math.sin(5*a+i)+.07*Math.sin(9*a-i)+.04*Math.cos(15*a+i*5))
    ctx.lineTo(x+k*Math.cos(a),y+k*Math.sin(a))
   }
   ctx.fill()
  }
  if(ctx===radar||r<8)return
  ctx.save();ctx.translate(x,y);ctx.scale(r/100,r/100)
  for(const [color,path] of relief){ctx.fillStyle=color;ctx.fill(path)}
  ctx.restore()
 }
 function marker(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()
 }
 // Draw once in a common 24-unit square. The chart sets the ink by quest state.
 const emblems=symbols.map(d=>new Path2D(d))
 const shellIcon=new Path2D('M8 21L2 11Q0 5 6 5Q9 0 12 3Q16 0 18 5Q24 5 22 11L16 21ZM7 7L10 17M12 5V17M17 7L14 17')
 function emblem(path:Path2D,x:number,y:number,size:number,ink:string){
  ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);ctx.translate(-12,-12)
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=2.4;ctx.strokeStyle=ink;ctx.stroke(path);ctx.restore()
 }
 function ship(ctx:CanvasRenderingContext2D,x:number,y:number,angle:number){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle)
  ctx.fillStyle='white';ctx.strokeStyle='#092c40';ctx.lineWidth=2
  ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }
 function draw(){
  if(chart.hidden)return
  landscape=innerWidth>innerHeight
  const box=canvas.parentElement!.getBoundingClientRect()
  scale=Math.min(box.width/(landscape?dz:dx),box.height/(landscape?dx:dz))
  const w=(landscape?dz:dx)*scale,h=(landscape?dx:dz)*scale
  canvas.width=w*2;canvas.height=h*2;canvas.style.width=w+'px';canvas.style.height=h+'px'
  ctx.scale(2,2)
  const g=ctx.createRadialGradient(w*.52,h*.45,1,w*.6,h*.5,w*.85)
  g.addColorStop(0,'#176779');g.addColorStop(1,'#061e34');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  ctx.lineWidth=.7;ctx.strokeStyle='#92dfda33'
  for(let i=0;i<Math.max(w,h);i+=scale*65){
   ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,h);ctx.moveTo(0,i);ctx.lineTo(w,i);ctx.stroke()
  }
  ctx.save();ctx.translate(34,36);if(landscape)ctx.rotate(Math.PI/2)
  for(let j=0;j<16;j++){
   ctx.rotate(Math.PI/8);ctx.fillStyle=j===15?'#ffe5a4':'#e4e6c97a'
   ctx.beginPath();ctx.moveTo(0,j%4===3?-23:-12);ctx.lineTo(-2,0);ctx.lineTo(2,0);ctx.fill()
  }
  ctx.restore();ctx.fillStyle='#ffe5a4';ctx.font='bold 11px Georgia';ctx.fillText('N',landscape?61:30,landscape?40:11)
  // Fine wind marks and rhumb lines sit behind islands and every live course.
  ctx.strokeStyle='#b2ece837';ctx.lineWidth=.65
  for(let i=0;i<135;i++){
   const x=(.5+.48*Math.sin(17.036*i))*w,y=(.5+.48*Math.cos(13.7*i))*h
   ctx.beginPath()
   for(let j=0;j<=16;j++)ctx.lineTo(x+j,y+1.4*Math.sin(.8*j))
   ctx.stroke()
  }
  ctx.strokeStyle='#f5d38b23'
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   ctx.beginPath();ctx.moveTo(w*.5,h*.5);ctx.lineTo(w*.5+w*Math.sin(a),h*.5+h*Math.cos(a));ctx.stroke()
  }
  // Each branch follows navigable water. The ray leads the final western crossing.
  legs.forEach((path,j)=>{
   const [a,b]=links[j]
   trail(path,done.includes(a)&&done.includes(b)?'#65e6bd':active.includes(b)?'#f5c570':'#b6d7db91',1.7,[3,5])
  })
  shores.forEach(([x,z,r],i)=>{const [a,b]=project({x,z});island(ctx,a,b,r*scale,i)})
  const [x,y]=project(helm)
  for(const [i,leg] of branches)if(i!==chosen)trail(leg,'#ffc46d',1.8,[4,6])
  if(points.length){
   trail([helm,...points],'#06283bda',5,[])
   trail([helm,...points],'#ffe897',2.6,[8,4])
  }
  shells.forEach((p,i)=>{
   if(collected.includes(i))return
   const [a,b]=project(p)
   marker(ctx,a,b,7,'#062c3e')
   emblem(shellIcon,a,b,13,i===via?'#ffda70':'#a4faff')
  })
  const compact=scale<.56
  sites.forEach((_,i)=>{
   const [a,b]=project(position(i))
   const complete=done.includes(i),open=active.includes(i)
   const ink=complete?'#7ff5bd':open?'#ffda78':i===7?'#a4ffce':i===6?'#ff9061':i===8?'#ffc384':'#bdcfdb'
   const r=compact?9:13
   if(open||landmarks.includes(i))marker(ctx,a,b,r+6,ink+'3a')
   marker(ctx,a,b,r+1.5,ink);marker(ctx,a,b,r,'#062c3e')
   ctx.fillStyle=ink;ctx.textAlign='center'
   ctx.font='bold '+(compact?12:16)+'px Georgia'
   if(complete)ctx.fillText(medals.includes(i)?'★':'✓',a,b+(compact?4:5))
   else emblem(emblems[i],a,b,r*1.66,ink)
   ctx.font=compact?'bold 10px Georgia':Math.min(14,10+scale*2)+'px Motunui, Georgia'
   const label=names[i],pad=ctx.measureText(label).width/2+4
   // The fire ridge and cyclone sit almost directly above one another in portrait.
   const side=!landscape&&(i===6||i===10)
   const tx=clamp(side?a+(i===6?-1:1)*(r+pad+2):a,pad,w-pad)
   const ty=side?b+4:b+(i===3||i===5||i===10||i===9?-r-6:r+13)
   ctx.lineWidth=4;ctx.strokeStyle='#06283b';ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty)
  })
  ctx.textAlign='left';ctx.fillStyle='#ffe5ae';ctx.font='bold '+(compact?9:11)+'px Arial'
  ctx.fillText('✦ Open    ✓ Done',10,h-10)
  const keyX=ctx.measureText('✦ Open    ✓ Done').width+24
  emblem(shellIcon,keyX,h-14,12,'#a4faff')
  ctx.fillText('Shell    · · · Path',keyX+9,h-10)
  if(points.length){
   const [a,b]=project(points.at(-1)!)
   ctx.strokeStyle='#ffe6a3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a,b,compact?13:18,0,Math.PI*2);ctx.stroke()
  }
  if(moving){
   const [u,v]=project(cursor)
   ctx.lineWidth=2;ctx.strokeStyle='#fff'
   ctx.beginPath();ctx.arc(u,v,10,0,Math.PI*2);ctx.stroke()
   ctx.beginPath();ctx.moveTo(u-16,v);ctx.lineTo(u+16,v);ctx.moveTo(u,v-16);ctx.lineTo(u,v+16);ctx.stroke()
  }
  // Keep the heading arrow visible against both terrain and course lines.
  const radius=compact?12:15
  marker(ctx,x,y,radius+5,'#48edff45')
  marker(ctx,x,y,radius+1.5,'#66f5ff')
  marker(ctx,x,y,radius,'#063955')
  ship(ctx,x,y,helm.heading+(landscape?Math.PI/2:0))
 }
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect(),u=(e.clientX-r.left)/scale,v=(e.clientY-r.top)/scale
  const p=landscape?{x:bounds.left+v,z:bounds.bottom-u}:{x:bounds.left+u,z:bounds.top+v}
  pick(p)
 }
 function update(p:Point,ids:number[],visited:number[],found:number[],earned:number[]=[]){
  target=p;active=ids;done=visited;collected=found;medals=earned
  radar.setTransform(2,0,0,2,0,0);radar.clearRect(0,0,140,140)
  radar.save();radar.translate(70,70);radar.rotate(-helm.heading)
  const k=.55
  shores.forEach(([x,z,r],i)=>{if(dist({x,z},helm)<145+r)island(radar,(x-helm.x)*k,(z-helm.z)*k,r*k,i)})
  shells.forEach((p,i)=>{if(!found.includes(i))marker(radar,(p.x-helm.x)*k,(p.z-helm.z)*k,2,'#a7ffff')})
  for(const [q,ink] of [[patrol,'#ffb773'],[sites[6],'#ff6342'],[sites[7],'#a4ffce']] as const){
   if(dist(q,helm)<115)marker(radar,(q.x-helm.x)*k,(q.z-helm.z)*k,4,ink)
  }
  radar.strokeStyle='#ffe594';radar.lineWidth=1.4;radar.setLineDash([2,4]);radar.beginPath();radar.moveTo(0,0)
  for(const pt of helm.path.length?helm.path:[p])radar.lineTo((pt.x-helm.x)*k,(pt.z-helm.z)*k)
  radar.stroke()
  const dest=helm.path.at(-1)??p,f=Math.min(k,54/(dist(dest,helm)||1))
  marker(radar,(dest.x-helm.x)*f,(dest.z-helm.z)*f,5,'#ffce6b')
  radar.fillStyle='#fff';radar.font='bold 12px Georgia';radar.fillText('N',-4,-56);radar.restore()
  ship(radar,70,70,0)
 }
 function open(){
  moving=false;chart.hidden=false
  branches.clear()
  if(active.length>1)for(const i of active)branches.set(i,[helm,...route(helm,position(i))])
  const list=document.querySelector('#places')!
  list.replaceChildren()
  document.querySelector('#chapters')!.textContent=done.length+'/'+sites.length+' EVENTS   ·   '+collected.length+'/10 SHELLS · ★ '+medals.length+'/6'
  for(const i of active){
   const button=document.createElement('button')
   button.textContent=names[i];button.onclick=()=>select(i===5?target:sites[i],i);list.append(button)
  }
  const id=active.find(i=>i===5||dist(target,sites[i])<1)
  select(target,id)
 }
 function move(x:number,y:number,dt:number){
  if(x||y){
   const step=dt*200
   cursor.x=clamp(cursor.x+(landscape?y:x)*step,bounds.left,bounds.right)
   cursor.z=clamp(cursor.z+(landscape?-x:y)*step,bounds.top,bounds.bottom)
   moving=true;draw()
  }else if(moving){moving=false;pick(cursor)}
 }
 window.addEventListener('resize',draw)
 function visitName(){
  const goal=helm.path.at(-1)
  const i=landmarks.find(i=>!active.includes(i)&&dist(goal??helm,sites[i])<(goal?2:sites[i].radius))
  return i===undefined?'':names[i]
 }
 return {update,open,move,visitName,commit(){if(moving)pick(cursor);moving=false;if(!points.length)return false;helm.path=points.slice();return true},toggle,cycle(dir=1){
  const choices=[...new Set([...active,...landmarks])]
  const i=choices[(choices.indexOf(chosen)+dir+choices.length)%choices.length]
  select(position(i),i)
 }}
}

