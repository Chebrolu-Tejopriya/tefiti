import {clamp} from './helm'

export function controls(canvas:HTMLCanvasElement,action:(code:string)=>void){
 const keys=new Set<string>(),touches=new Map<number,{x:number,y:number}>()
 let press={x:0,y:0}
 let side=0,drive=0,orbit=0,zoom=1,tilt=0,pinch=0,stick=-1,held=false,lastButtons:boolean[]=[]
 const $=(q:string)=>document.querySelector<HTMLElement>(q)!
 const pad=$('#stick'),nub=$('#stick i')
 function reset(){
  keys.clear();touches.clear();side=drive=0;held=false;stick=-1
  nub.style.transform='';orbit=tilt=0;zoom=1
 }
 function move(e:PointerEvent){
  if(stick!==e.pointerId)return
  const r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1
  const m=Math.max(1,Math.hypot(x,y))
  side=Math.abs(x)<.1?0:x/m;drive=Math.abs(y)<.1?0:-y/m
  nub.style.transform='translate('+x/m*r.width*.35+'px,'+y/m*r.height*.35+'px)'
 }
 pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);move(e)}
 pad.onpointermove=move
 pad.onlostpointercapture=()=>{side=drive=0;stick=-1;nub.style.transform=''}
 const button=$('#act')
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);held=true;action('act')}
 button.onlostpointercapture=()=>held=false
 button.onclick=e=>{if(e.detail===0)action('act')}
 canvas.onpointerdown=e=>{
  press={x:e.clientX,y:e.clientY}
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=0
 }
 canvas.onpointermove=e=>{
  const last=touches.get(e.pointerId)
  if(!last)return
  const dx=e.clientX-last.x,dy=e.clientY-last.y
  last.x=e.clientX;last.y=e.clientY
  if(touches.size===2){
   const [a,b]=Array.from(touches.values()),n=Math.hypot(a.x-b.x,a.y-b.y)
   if(pinch>0&&n>0)zoom=clamp(zoom*pinch/n,.6,2.25)
   pinch=n
  }else{
   orbit-=dx*.007;tilt=clamp(tilt+dy*.008,-.23,.73)
  }
 }
 canvas.onpointerup=e=>{
  const x=e.clientX-press.x,y=e.clientY-press.y
  if(Math.hypot(x,y)>36)action(Math.abs(x)>Math.abs(y)?x>0?'right':'left':'up')
 }
 canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
 canvas.ondblclick=()=>{orbit=tilt=0;zoom=1}
 canvas.onwheel=e=>{zoom=clamp(zoom+e.deltaY*.001,.6,2.25)}
 canvas.oncontextmenu=e=>e.preventDefault()
 window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const k=e.code
  if(k==='Enter'&&e.target instanceof HTMLButtonElement)return
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
  keys.add(k)
  if(!e.repeat)action(({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',KeyA:'left',KeyW:'up',KeyD:'right',Digit1:'left',Digit2:'up',Digit3:'right',KeyQ:'boost',KeyM:'map',KeyE:'act',Space:'act',Escape:'back',KeyC:'camera',KeyH:'hud',KeyV:'deck',KeyF:'plot',Enter:'act',KeyR:'reset'} as Record<string,string>)[k]??'')
 }
 window.onkeyup=e=>keys.delete(e.code)
 const axis=(v=0)=>Math.abs(v)<.14?0:v
 function read(dt:number){
  const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected)
  const b=pad?.buttons.map(v=>v.pressed)??[]
  const push=(n:number,code:string)=>{if(b[n]&&!lastButtons[n])action(code)}
  push(11,'boost');push(0,'act');push(1,'back');push(2,'plot');push(3,'map');push(9,'back');push(5,'camera');push(10,'deck');push(14,'left');push(15,'right');push(12,'up')
  lastButtons=b
  const key=(...names:string[])=>Number(names.some(n=>keys.has(n)))
  const turn=side+axis(pad?.axes[0])+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+Number(!!b[15])-Number(!!b[14])
  const thrust=drive-axis(pad?.axes[1])+key('KeyW','ArrowUp')-key('KeyS','ArrowDown')+(pad?.buttons[7]?.value??0)-(pad?.buttons[6]?.value??0)
  orbit+=axis(pad?.axes[2])*dt*2.1;tilt=clamp(tilt+axis(pad?.axes[3])*dt,-.23,.73)
  if(!touches.size&&!axis(pad?.axes[2])&&(turn||thrust))orbit*=Math.exp(-dt*2)
  return {stickX:axis(pad?.axes[0]),stickY:axis(pad?.axes[1]),turn:clamp(turn,-1,1),thrust:clamp(thrust,-1,1),orbit,tilt,zoom,held:held||!!b[0]||!!key('Space','KeyE','Enter'),brake:!!key('ShiftLeft','ShiftRight')||!!b[4],pad:!!pad}
 }
 return {read,reset}
}
