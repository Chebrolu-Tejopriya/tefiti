import {supportingCast} from './cast'
import {chapters,passage,crossing,center} from './voyage'
import {cinema,compose,duration} from './cinema'
import {flotation} from './flotation'
import {lookout} from './beacon'
import {weatherFront} from './squall'
import {spray} from './spray'
import {bakeShade} from './shade'
import {sunlight} from './light'
import {mariner} from './mariner'
import {cascade} from './cascade'
import * as T from 'three'
import {environment,time,wave,storm} from './ocean'
import {canoe,gull,island,rand,seaArch} from './art'
const clean=new URLSearchParams(location.search).get('hud')==='0'
if(clean)document.body.classList.add('clean')
const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
const camera=new T.PerspectiveCamera(49,1,.12,1200)
const scene=new T.Scene()
const cast=supportingCast(scene)
scene.fog=new T.FogExp2(0x9cd8ee,.006)
const sun=new T.DirectionalLight(0xffe1aa,3.2)
sun.position.set(.39,.51,-1)
scene.add(new T.HemisphereLight(0xa9c4e8,0x5a4636,.5),sun)
const bounce=new T.DirectionalLight(0xffebd1,1.14)
bounce.position.set(-5,8,4);scene.add(bounce)
const squall=weatherFront(scene,sun,bounce)
const reflect=environment(scene)
const finish=cinema(renderer)
const boat=canoe()
const sailor=mariner()
const updatePassage=passage(scene,boat)
boat.add(sailor.root)
const motion=flotation()
const jets=spray()
scene.add(jets.drops)
scene.add(boat)
const updateSun=sunlight(scene,boat)
const shores=[
 [-25,-26,17,20],[33,-45,23,33],[52,-64,24,41],[16,-19,7,3],
 [-39,-70,26,37],[-26,-110,17,6],[48,-136,30,49],
 [26,-179,17,9],[-52,-196,36,49],[-32,-250,21,21],[55,-290,41,63],
 [-47,-326,32,39],[29,-362,18,15],[-32,-390,21,7],
 [0,-496,55,88],[-44,-492,34,51],[45,-503,38,57]]
const updateBeacon=lookout(scene)
const islands=shores.map(([x,z,r,h])=>island(x,z,r,h))
scene.add(...islands)
const birds=Array.from({length:9},()=>{const b=gull();scene.add(b);return b})
const falls=cascade()
const arch=seaArch()
scene.add(falls,arch)
bakeShade(renderer,[...islands,falls,arch])
const pearls=[0,-5,4,7,-5,-8,4,-6,6,0].map((lane,i)=>{
 const pearl=new T.Group()
 const ring=new T.Mesh(new T.TorusGeometry(1,.065,8,48),new T.MeshBasicMaterial({color:0xff8d19}))
 const core=new T.Mesh(new T.SphereGeometry(.42,20,16),new T.MeshStandardMaterial({color:0xffebad,emissive:0xaa5700,roughness:.2}))
 pearl.add(core,ring);pearl.position.set(lane,1.5,-30-i*42)
 pearl.visible=false;scene.add(pearl);return pearl
})
let score=0,arrival=0,portrait=false
function toggleCamera(){
 portrait=!portrait
 document.body.classList.toggle("portrait",portrait)
 $('#camera').setAttribute('aria-pressed',String(portrait))
 $('#camera').title=portrait?'Return to sailing view (C)':'Navigator view (C)'
}
$('#camera').onclick=toggleCamera
const keys=new Set<string>()
let state='menu',x=0,z=0,speed=0,heading=0,follow=0,elapsed=0
let reel=0,chapter=0,retries=0,restore=0
type Page='intro'|'miss'|'offer'|'finish'
let page:Page='intro'
function story(next:Page,reason=''){
 page=next
 change('story')
 const stage=chapters[chapter]
 const final=page==='finish',miss=page==='miss'
 const image=$('#frame img') as HTMLImageElement
 image.src=final?new URL('./story/return.jpg',import.meta.url).href:stage.art.href
 cast.show(chapter)
 image.alt=final?'Moana and Te Fiti':stage.name
 $('#story small').textContent=final?'Moana · Motunui':miss?'Try the crossing again':stage.speaker
 $('#story h2').textContent=final?'The Heart returns':stage.name
 $('#story blockquote').textContent=final?'“Somewhere behind me, the first flower is opening at home.”':miss?reason:'“'+stage.line+'”'
 $('#task').textContent=final?Math.ceil(elapsed)+' seconds · '+score+' of 10 pearls · '+retries+' retries':page==='offer'?'Let the ocean carry the Heart to Te Fiti.':stage.task
 $('#advance').textContent=final?'Sail again':miss?'Retry crossing':page==='offer'?'Return the Heart':chapter===0?'Leave Motunui':'Continue sailing'
 $('#advance').focus({preventScroll:true})
}
function begin(){
 chapter=retries=restore=arrival=x=z=elapsed=heading=follow=speed=score=0
 pearls.forEach(p=>p.visible=true)
 story('intro')
}
$('#advance').onclick=()=>{
 if(page==='finish'){begin();return}
 if(page==='offer'){speed=0;change('restore');return}
 if(page==='miss'){
  z=-(chapters[chapter].at-42)
  x=heading=follow=speed=0
 }
 change('sail')
}
function showcase(on:boolean){
 state=on?'showcase':'menu'
 reel=0
 z=on?75:0
 speed=on?5:0
 keys.clear()
 document.body.classList.toggle('showing',on)
 for(const s of ['main','#shade','footer'])$(s).hidden=on
 $('#leave').hidden=!on
 $(on?'#leave':'#watch').focus({preventScroll:true})
}
$('#watch').onclick=()=>showcase(true)
$('#leave').onclick=()=>showcase(false)
if(new URLSearchParams(location.search).get('showcase')==='1')showcase(true)
function resize(){
 camera.aspect=innerWidth/innerHeight
 renderer.setPixelRatio(Math.min(Math.max(1,devicePixelRatio),2,Math.max(1,Math.sqrt(3840000/(innerWidth*innerHeight)))))
 renderer.setSize(innerWidth,innerHeight)
}
resize();window.addEventListener('resize',resize)
function change(next:string){
 if(next!=='story')cast.hide()
 const play=next==='sail'
 $('#story').hidden=next!=='story'
 const modal=next==='story'||next==='restore'
 $('header').hidden=modal
 $('#camera').hidden=!play
 if(!play&&portrait)toggleCamera()
 $('#watch').hidden=true
 state=next;keys.clear()
 for(const s of ['main','#shade','footer'])$(s).hidden=play||modal
 for(const s of ['#hud','aside','#pause'])$(s).hidden=!play
 if(next==='pause'){
  $('h1').textContent='Paused'
  $('p').textContent=chapters[chapter].task
  $('#play span').textContent='Resume'
 }
}
$('#play').onclick=()=>state==='pause'?change('sail'):begin()
$('#pause').onclick=()=>change('pause')
window.onblur=()=>{if(state==='sail')change('pause')}
window.onkeydown=e=>{
 if(state==='story'){
  if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)$('#advance').click()}
  return
 }
 if(state==='showcase'&&e.key==='Escape'){showcase(false);return}
 if(e.code==='KeyC'&&state==='sail'&&!e.repeat)toggleCamera()
 if(e.key==='Escape'&&!e.repeat){if(state==='sail')change('pause');else if(state==='pause')change('sail')}
 keys.add(e.key.toLowerCase())
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
document.querySelectorAll<HTMLButtonElement>('aside button').forEach(btn=>{
 const k=btn.dataset.key!.toLowerCase()
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(k)}
 btn.onlostpointercapture=()=>keys.delete(k)
})
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
let audio:AudioContext|undefined
$('#audio').onclick=async()=>{
 if(!audio){
 audio=new AudioContext()
 const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain()
 const buf=audio.createBuffer(1,audio.sampleRate*8,audio.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*(.63+.31*Math.sin(i/data.length*Math.PI*4))
 source.buffer=buf;source.loop=true;filter.frequency.value=780;volume.gain.value=.29
 source.connect(filter).connect(volume).connect(audio.destination);source.start()
 }else if(audio.state==='running')await audio.suspend();else await audio.resume()
 $('#audio').setAttribute('aria-pressed',String(audio.state==='running'))
}
const down=(dir:string,key:string)=>Number(keys.has('arrow'+dir)||keys.has(key))
const aim=new T.Vector3(),eye=new T.Vector3()
let last=performance.now()
function render(now:number){
 const dt=T.MathUtils.clamp((now-last)/1000,0,.1);last=now
 if(state==='story'){cast.portrait(dt);return}
 if(state==='pause')return
 if(state==='showcase'&&sailor.ready()){
  reel+=dt
  z=75-5*reel
  if(reel>=duration)showcase(false)
 }
 const filming=state==='showcase'
 const sailing=state==='sail'
 const t=time.value+=dt
 if(sailing){
 elapsed+=dt
 const steer=down('right','d')-down('left','a')
 const target=down('down','s')?1.6:down('up','w')?12:7.5
 speed+=(target-speed)*(1-Math.exp(-dt*2))
 heading+=(steer*.76-heading)*(1-Math.exp(-dt*3))
 const next=Math.max(-432,z-Math.cos(heading)*dt*speed)
 let min=-23,max=23
 for(const [cx,cz,r] of shores){
 if(cz<-440)continue
 const width=Math.sqrt(Math.max(0,(r+2.6)**2-(next-cz)**2))
 if(width>0){if(cx<0)min=Math.max(min,cx+width);else max=Math.min(max,cx-width)}
 }
 if(Math.abs(next+248)<10)max=Math.min(max,16-Math.sqrt(100-(next+248)**2))
 x=T.MathUtils.clamp(x+Math.sin(heading)*dt*speed,min,max)
 z=next
 if(z<-388)x*=Math.exp(-dt*.42)
 follow+=(heading-follow)*(1-Math.exp(-dt*2.4))
 pearls.forEach((p,i)=>{
 p.position.y=1.55+wave(p.position.x,p.position.z,t)*.84+.12*Math.sin(t*2+i)
 if(p.position.z>z+3)p.visible=false
 if(p.visible&&Math.hypot(p.position.x-x,p.position.z-z)<2.45){p.visible=false;score++}
 })
 const gate=chapters[chapter]
 const dx=center(chapter,t)-x
 const slow=chapter===2&&gate.at+z<22&&speed>5
 $('#hud b').textContent=chapter<5?(chapter+1)+' / 5 · '+gate.name:'Te Fiti'
 $('#course').textContent=chapter===5?'Follow the light':slow?'Hold ↓ · Slow to 5 m/s':Math.abs(dx)<gate.width-.7?'◆ On course':dx>0?'Steer right →':'← Steer left'
 $('#pearls').textContent='◉  '+score+' / 10 pearls · '+speed.toFixed(1)+' m/s'
 $('output').textContent=Math.max(0,Math.ceil(gate.at+z))+' m to '+(chapter===5?'shore':'crossing')
 $('#track div').style.width=Math.min(100,-z/4.32)+'%'
 if(-z>=gate.at){
  if(chapter===5){story('offer');return}
  const reason=crossing(chapter,t,x,speed)
  if(reason){retries++;story('miss');return}
  chapter++
  if(chapter<5){story('intro');return}
 }
 }
 if(state==='restore'){
  restore+=dt
  if(restore>=5){story('finish');return}
 }
 squall(z)
 updateBeacon(z)
 const {h,pitch,roll,impact,followHeight}=motion(x,z,heading,speed,t,dt)
 boat.position.set(x,h,z)
 sailor.pose(t,heading,state==='menu'||state==='restore',speed,filming?reel:undefined)
 boat.rotation.set(pitch,-heading,roll,'YXZ')
 updatePassage(chapter,t,sailing||state==='restore',restore)
 cast.update(dt,-z,chapter,sailing||state==='restore',t)
 jets.update(dt,t,impact,boat,sailor.bladeEnd())
  birds.forEach((b,i)=>{
 const phase=t*.46+i*2.3
 b.position.set(Math.sin(phase)*6+(i%3-1)*3,4+i*.36+Math.sin(phase)+storm.value*6,z-13-i*2.4+Math.cos(phase)*4)
 b.rotation.y=-Math.cos(phase)*.88
 b.rotation.z=Math.sin(phase)*.28
 const cycle=t*(5.3+i*.17)+i
 const effort=T.MathUtils.smoothstep(Math.cos(phase),-.25,.55)
 const flap=(Math.sin(cycle)+.16*Math.sin(2*cycle))*effort
 b.children[1].rotation.z=-(b.children[2].rotation.z=.14+.56*flap)
 b.position.y-=.11*flap
 b.rotation.x=.08*Math.sin(phase*2.)
 })
 islands.forEach((mesh,i)=>{mesh.visible=Math.abs(z-mesh.position.z)<190+shores[i][2]})
 arch.visible=z>-106
 const phone=camera.aspect<.8
 // Distance cues keep the waterfall reveal and open-sea dip aligned at any speed.
 const ease=T.MathUtils.smootherstep
 const passage=(a:number,b:number,c:number,d:number)=>ease(-z,a,b)*(1-ease(-z,c,d))
 const fallsPass=passage(2,18,32,53)
 const low=passage(65,105,162,200)+passage(246,275,301,341)
 const overlook=passage(0,14,19,37)+passage(323,352,368,409)
 const rise=passage(181,217,231,262)+passage(320,369,385,425)
 const beaconPass=passage(180,211,223,241)
 const launch=ease(elapsed,0,3.5)
 if(state==='restore')arrival=Math.min(1,restore/4)
 const landing=ease(arrival,0,1)
 camera.fov=(phone?68:49+speed*.42)+low*4-landing*3+fallsPass*6+beaconPass*7
 camera.updateProjectionMatrix()
 eye.set(x-5.8,phone?4.5:4,z+(phone?12:10))
 aim.set(x+(phone?.5:-3.4),phone?4.55:1.95,z-1)
 const drift=-3.3-3.7*passage(126,154,165,189)-2.25*fallsPass+1.65*low-1.5*rise-Math.sin(follow)*4
 eye.lerp(new T.Vector3(x+drift,(phone?5:4.35)-1.65*low+4.8*rise+overlook*4.7,z+(phone?12:10)+rise*3+overlook*3),launch)
 aim.lerp(new T.Vector3(x+Math.sin(follow)*4+fallsPass*1.5+beaconPass*3.5,2.12+.38*low-.45*rise+1.3*fallsPass+2.24*beaconPass,z-5-overlook*3),launch)
 eye.y+=followHeight*(.32+.35*low)+.049*Math.sin(t*.94)+.86*storm.value
 eye.y=Math.max(eye.y,wave(eye.x,eye.z,t)+1.28)
 aim.y+=storm.value*(.42*followHeight+.58*pitch)+.046*impact
 eye.x+=.22*Math.sin(t*.46)
 eye.lerp(new T.Vector3(-5,5.4,z+8),landing)
 aim.lerp(new T.Vector3(0,6.2,z-11),landing)
 if(portrait){
  camera.fov=phone?54:35
  camera.updateProjectionMatrix()
  eye.set(-2.35,2.46,-1.22).applyQuaternion(boat.quaternion).add(boat.position)
  aim.set(-.76,2.33,.46).applyQuaternion(boat.quaternion).add(boat.position)
 }
 const lens=filming?compose(reel,boat,camera,eye,aim,t):35
 camera.position.copy(eye)
 camera.lookAt(aim)
 camera.rotateZ(-overlook*.032-follow*.048+roll*.135*storm.value)
 updateSun(camera)
 camera.layers.disable(1)
 reflect(renderer,camera)
 camera.layers.enable(1)
 if(filming||portrait)finish(scene,camera,sailor.head,lens)
 else renderer.render(scene,camera)
}
renderer.setAnimationLoop(render)
