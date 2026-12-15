import {encounters} from './encounters'
import {Helm,dist,bearing,wrap,clamp,shores,pushOff,setSolids,advancePatrol,cameraFraction,type Point} from './helm'
import {gardens} from './gardens'
import {foredeck} from './foredeck'
import {fleet} from './fleet'
import {score} from './score'
import {wildlife} from './wildlife'
import {performances} from './performances'
import {Adventure} from './adventure'
import {sites} from './story'
import {scenery} from './scenery'
import {chart} from './chart'
import {controls} from './controls'
import {passage} from './voyage'
import {supportingCast} from './cast'

import {cinema,compose,duration} from './cinema'
import {flotation} from './flotation'
import {traceCoast} from './shoreline'
import {stormRidge} from './stormRidge'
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

const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.append(renderer.domElement)
const gl=renderer.getContext()
const debug=gl.getExtension('WEBGL_debug_renderer_info')
const device=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):''
const deviceLabel=$('#device')
deviceLabel.textContent=device.match(/RTX [0-9]+(?: Ti)?|Intel.*?(?:Graphics|Arc)|Radeon[^,(]*/i)?.[0]??(device?'WebGL 2':'GPU hidden')
deviceLabel.title=device
const camera=new T.PerspectiveCamera(49,1,.12,1200)
const scene=new T.Scene()
const cast=supportingCast(scene)
const encounter=encounters(scene)

scene.fog=new T.FogExp2(0x9cd8ee,.006)
const sun=new T.DirectionalLight(0xffdfa2,3.2)
sun.position.set(-.48,.51,-1)
scene.add(new T.HemisphereLight(0xb8d9ff,0x547a77,.64),sun)
const bounce=new T.DirectionalLight(0xffebd1,1.14)
bounce.position.set(-5,8,4);scene.add(bounce)
const squall=weatherFront(scene,sun,bounce)
const reflect=environment(scene)
const finish=cinema(renderer)
const grove=gardens(scene)
const deck=foredeck()
scene.add(deck)
const boat=canoe()
const sailor=mariner()
const updatePassage=passage(scene,boat)
boat.add(sailor.root)
const motion=flotation()
const jets=spray()
scene.add(jets.drops)
scene.add(boat)
const updateSun=sunlight(scene,boat)
const ridge=stormRidge(scene)
const islands=shores.map(([x,z,r,h])=>island(x,z,r,h))
scene.add(...islands)
const birds=Array.from({length:9},()=>{const b=gull();scene.add(b);return b})
const falls=cascade()
const westFalls=cascade()
westFalls.position.set(-21.8,0,27);westFalls.rotation.y=.86;westFalls.scale.set(1.2,1.36,1.2)
scene.add(westFalls)
const arch=seaArch()
scene.add(falls,arch)
for(const group of [...islands,arch,falls,westFalls,ridge.base]){
 group.updateMatrixWorld(true)
 for(const mesh of group.children){
  if(!(mesh instanceof T.Mesh)||!(mesh.material instanceof T.MeshLambertMaterial)||mesh.userData.silhouette)continue
  traceCoast(mesh)
  traceCoast(mesh,2.35)
 }
}
bakeShade(renderer,[...islands,falls,westFalls,arch])
const speech=performances()
const fishing=fleet(scene)
const creatures=wildlife(scene)
const world=scenery(scene)
const helm=new Helm(),atlas=chart(helm)
let game=new Adventure()
const input=controls(renderer.domElement,handle)
let density=1,frames=0,seconds=0,moon=0
let state='menu',reel=0,portrait=false,follow=0,saving=0,tracking=false,sceneTime=0,previousScene=-1
let study=new URLSearchParams(location.search).get('view')
let preview=study==='lagoon'||study==='storm',onDeck=false
const saveKey='tidebound.open.v1'
let resume:ReturnType<Adventure['snapshot']>|null=null
try{resume=JSON.parse(localStorage.getItem(saveKey)??'null')}catch{}
function save(){
 if(state!=='sail'||game.scene||preview||helm.swimmer)return
 resume=game.snapshot(helm)
 try{localStorage.setItem(saveKey,JSON.stringify(resume))}catch{}
}
window.addEventListener('pagehide',save)
const quality=$('#quality') as HTMLSelectElement
try{const saved=localStorage.getItem('tidebound.graphics');if(saved&&['high','ultra','auto'].includes(saved))quality.value=saved}catch{}
quality.onchange=()=>{
 try{localStorage.setItem('tidebound.graphics',quality.value)}catch{}
 density=1;frames=seconds=0;resize()
}
function resize(){
 camera.aspect=innerWidth/innerHeight
 const ultra=quality.value==='ultra',auto=quality.value==='auto'
 const pixels=ultra?8300000:auto?2600000:4150000
 renderer.setPixelRatio(Math.min(Math.max(ultra?1.5:1,devicePixelRatio),2,Math.sqrt(pixels/(innerWidth*innerHeight)))*density)
 renderer.setSize(innerWidth,innerHeight)
}
resize();window.addEventListener('resize',resize)
function change(next:string){
 if(next==='pause'||next==='chart')save()
 speech.stop()
 state=next;input.reset()
 const sailing=next==='sail',menu=next==='menu',paused=next==='pause'
 if(!sailing)portrait=false
 if(next==='menu'){density=1;resize()}
 if(next!=='story')cast.hide()
 for(const s of ['main','#shade','footer'])$(s).hidden=!menu&&!paused
 $('header').hidden=!menu&&!paused&&!sailing
 $('#watch').hidden=!menu;$('#leave').hidden=next!=='showcase'
 $('#deck').hidden=$('#camera').hidden=$('#pause').hidden=$('#voyage').hidden=!sailing
 $('#story').hidden=next!=='story'
 $('#chart').hidden=next!=='chart'
 $('#sceneTitle').hidden=$('#exchange').hidden=true
 $('#dissolve').style.opacity='0'
 document.body.classList.toggle('showing',next==='showcase')
 document.body.classList.toggle('playing',sailing)
 document.body.classList.toggle('cinematic',sailing&&game.scene)
 $('#restart').hidden=!(menu&&resume||paused)
 $('#restart').textContent=paused?'Return to title':'New voyage'
 $('#camera').setAttribute('aria-pressed',String(portrait))
 if(menu||paused){
  $('h1').textContent=paused?'Paused':'Tidebound'
  $('p').textContent=paused?'Drag to look around. Use the stick or WASD to sail. M opens the chart. F follows a course. E interacts.':'A reef has fallen silent. Follow the voices across the islands and return the Heart.'
  $('#play span').textContent=paused?'Resume':resume?'Continue voyage':'Set sail'
 }
}
let final=false
function book(end:boolean){
 final=end
 change('story')
 cast.show(end?8:0,!end)
 const img=$('#frame img') as HTMLImageElement
 img.src=end?new URL('./story/return.jpg',import.meta.url).href:new URL('./story/tala.jpg',import.meta.url).href
 img.alt=end?'The island blooms':'Gramma Tala'
 $('#story small').textContent=end?'Moana · Motunui':'Gramma Tala · Motunui'
 $('#story h2').textContent=end?'The reef sings again':'Before the tide turns'
 $('#story blockquote').textContent=end?'“Two beats, Gramma. One under my feet and one beyond the reef.”':'“When the reef goes quiet, listen here. The Heart still knows the way.”'
 $('#task').textContent=end?(game.companion?'Maui came home with us. ':'Maui brought the fishing boats home. ')+game.found.length+' of 10 shells · '+Math.floor(game.total/60)+' min '+Math.floor(game.total%60)+' sec':'Sail to Tala beneath the arch. Steer with the stick or WASD. Tap Set course for help, then Interact when you’re close.'
 $('#advance').textContent=end?'Explore the islands':'Leave Motunui'
 $('#advance').focus({preventScroll:true})
}
function begin(load:boolean){
 if(!audio&&localStorageEnabled())$('#audio').click()

 preview=false;onDeck=false;Object.assign(helm,new Helm());helm.z=64;game=new Adventure()
 tracking=false;previousScene=-1;sceneTime=saving=0
 if(load&&resume){
  const s=resume
  Object.assign(helm,{x:s.x,z:s.z,heading:s.heading})
  Object.assign(game,{done:[...s.done],found:[...s.found],total:s.total,companion:s.companion})
  setSolids(game.active,game.done)
  pushOff(helm)
  if(s.escort&&game.active.includes(5))Object.assign(game,{phase:'escort',task:5,lead:{...s.escort.lead},progress:s.escort.progress})
  follow=helm.heading
  change('sail')
 }else{follow=0;book(false)}
}
$('#advance').onclick=()=>{change('sail');save()}
$('#play').onclick=()=>state==='pause'?change('sail'):begin(true)
$('#restart').onclick=()=>{if(state==='pause'){game=new Adventure();Object.assign(helm,new Helm());change('menu')}else begin(false)}
$('#pause').onclick=()=>change('pause')
$('#watch').onclick=()=>{reel=0;change('showcase')}
$('#leave').onclick=()=>change('menu')
$('#camera').onclick=()=>handle('camera')
$('#deck').onclick=()=>handle('deck')
$('#radarButton').onclick=()=>handle('map')
$('#sailTo').onclick=()=>handle('plot')
$('#closeChart').onclick=()=>change('sail')
$('#plot').onclick=()=>{if(atlas.commit()){tracking=false;change('sail')}}
$('#alt').onclick=()=>handle(game.pattern?'plot':'alt')
const pads=Array.from(document.querySelectorAll<HTMLButtonElement>('#keys button'))
pads.forEach((b,i)=>b.onclick=()=>handle(['left','up','right'][i]))
window.onblur=()=>{if(state==='sail')change('pause')}
function courseEvent(){
 const end=helm.path.at(-1)
 return (end&&game.active.find(i=>dist(end,game.target(i))<sites[i].radius))??game.closest(helm)
}
function target(){
 const i=courseEvent()
 return i<0?{x:0,z:0}:game.target(i)
}
function handle(code:string){
 if(code==='hud'&&state==='sail'&&!game.scene){document.body.classList.toggle('clean');return}
 if(code==='map'||code==='back'||code==='act')document.body.classList.remove('clean')
 if(!code)return
 if(state==='menu'){if(code==='act')begin(true);return}
 if(state==='showcase'){if(code==='back'||code==='act')change('menu');return}
 if(state==='pause'){if(code==='back'||code==='act')change('sail');return}
 if(state==='story'){if(code==='act')$('#advance').click();return}
 if(state==='chart'){
  if(code==='back'||code==='map')change('sail')
  if(code==='act'||code==='plot')$('#plot').click()
  if(code==='right'||code==='left')atlas.cycle(code==='left'?-1:1)
  if(code==='up')atlas.toggle()
  return
 }
 if(code==='back'){change('pause');return}
 if(code==='reset'){input.reset();return}
 if(helm.swimmer){if(code==='act')helm.board();return}
 if(game.scene){
  if(game.pattern){
   if(code==='plot'&&game.task===3){game.progress=game.timer=0;return}
   const index=['left','up','right'].indexOf(code)
   if(index!==-1&&!game.listening){
    game.strike(index)
    note(game.task===3?[147,220,294][index]:330,.5)
   }
   return
  }
  if(!game.restoring&&(code==='act'||code==='alt'||code==='plot'&&game.phase==='choice')){
   const previous=game.progress
   game.act(helm,code!=='act')
   if(game.progress>previous&&game.task===6){note(294);note(440,1,.14)}
   if(!game.scene){input.reset();save()}
  }
  return
 }
 if(code==='map'){
  atlas.update(target(),game.active,game.done,game.found);change('chart');atlas.open()
 }
 if(code==='deck'){onDeck=!onDeck;portrait=false;input.reset();$('#camera').setAttribute('aria-pressed','false')}
 if(code==='camera'){portrait=!portrait;$('#camera').setAttribute('aria-pressed',String(portrait))}
 if(code==='plot'){
  if(helm.path.length||tracking){helm.path=[];tracking=false}
  else if(game.active.length>1)handle('map')
  else if(game.phase==='escort')tracking=true
  else helm.plot(target())
 }
 if(code==='act'){
  if(game.phase==='escort'){handle('plot');return}
  if(game.engage(helm)){portrait=false;$('#camera').setAttribute('aria-pressed','false');input.reset();tracking=false}
  else game.notice('Sail closer or choose Set course')
 }
}
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function localStorageEnabled(){
 try{return localStorage.getItem('tidebound.mute')!=='1'}catch{return true}
}
let music:ReturnType<typeof score>|undefined
let audio:AudioContext|undefined,wind:GainNode
$('#audio').onclick=async()=>{
 if(!audio){
  audio=new AudioContext()
  music=score(audio)
  speech.load(audio)
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter()
  wind=audio.createGain()
  const buf=audio.createBuffer(1,audio.sampleRate*8,audio.sampleRate),data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*(.6+.3*Math.sin(i/data.length*Math.PI*4))
  source.buffer=buf;source.loop=true;filter.frequency.value=680;wind.gain.value=.27
  source.connect(filter).connect(wind).connect(audio.destination);source.start()
 }else if(audio.state==='running')await audio.suspend();else await audio.resume()
 $('#audio').setAttribute('aria-pressed',String(audio.state==='running'))
 try{localStorage.setItem('tidebound.mute',audio.state==='running'?'0':'1')}catch{}
}
function note(freq:number,length=.8,delay=0){
 if(!audio||audio.state!=='running')return
 const at=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain()
 osc.frequency.setValueAtTime(freq*1.025,at);osc.frequency.exponentialRampToValueAtTime(freq,at+.08)
 gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.078,at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+length)
 osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+length)
}
change(new URLSearchParams(location.search).get('showcase')==='1'?'showcase':'menu')
if(preview){
 onDeck=study==='storm'
 if(clean)document.body.classList.add('clean')
 helm.z=study==='storm'?-214:64
 helm.heading=follow=study==='storm'?-.14:0
 if(study==='storm')game.done=[0,2]
 change('sail')
}
let swimDrive=0,entryLens=0,entryArc=0
const entryEye=new T.Vector3(),entryAim=new T.Vector3(),entryFeet=new T.Vector3()
const easeSwim=T.MathUtils.smoothstep
const aim=new T.Vector3(),eye=new T.Vector3(),offset=new T.Vector3()
let last=performance.now(),radarAt=0
function hud(pad:boolean){
 const id=courseEvent(),site=sites[id],goal=target(),next=helm.path[0]??goal
 const close=site&&dist(goal,helm)<=site.radius
 const angle=wrap(bearing(helm,next)-helm.heading)
 const position=helm.path.at(-1)??goal
 const set=(q:string,v:string)=>{const n=$(q);if(n.textContent!==v)n.textContent=v}
 $('#radarButton').hidden=$('#sailTo').hidden=!!helm.swimmer
 if(helm.swimmer){
  const gap=helm.swimGap(),near=helm.canBoard
  $('#act').hidden=!near||!!helm.climb
  $('#camera').hidden=$('#deck').hidden=$('#exchange').hidden=true
  set('#log small','OVERBOARD')
  set('#log strong','Back to the canoe')
  set('#log output',helm.entry<1?'Over the rail…':gap.toFixed(1)+' m away')
  set('#course',helm.entry<1?'':helm.climb?'Climbing aboard…':near?'Within reach':'↑ Swim forward')
  set('#lesson',helm.entry<1||near||helm.climb?'':'Push forward on the stick or hold W to swim')
  set('#act','Board canoe'+(pad?' · A':' · E'))
  return
 }
 document.body.classList.toggle('cinematic',game.scene)
 $('#deck').hidden=$('#camera').hidden=game.scene
 $('#deck').setAttribute('aria-pressed',String(onDeck&&!portrait))
 $('#sceneTitle').hidden=!game.scene||sceneTime>3.8
 $('#pattern').hidden=!game.pattern
 $('#pattern').classList.toggle('trial',game.trial)
 if(game.trial)$('#sceneTitle').hidden=true
 const drums=game.pattern&&game.task===3
 $('#alt').hidden=game.phase!=='choice'&&(!drums||game.listening)
 set('#alt',drums?'Replay · F':'Guide the fleet')
 if(game.pattern){
  pads.forEach((button,i)=>{
   button.textContent=(drums?['Low','Mid','High'][i]+' ':'')+['←','↑','→'][i]
   const cue=game.task===10?(Math.abs(game.lane)<.27?-1:game.lane>0?0:2):game.trial&&game.cue===1&&game.timer<game.interval*.42?-1:game.cue
   button.classList.toggle('hit',drums?game.tone===i&&game.beat>.19:game.trial?cue===i:game.expected===i)
   button.disabled=game.listening
  })
  set('#notes',game.trial?(game.interval-game.timer).toFixed(1)+'s · '+(3-game.strain)+' lives'+(game.guard?' · Maui ♥':'')+(game.task===10?' · '+(Math.abs(game.lane)<.65?'Balanced':game.lane>0?'←':'→'):''):drums?game.rhythm.map((v,i)=>i<game.progress?'✓':game.listening&&game.timer>=.45+i*.8?['←','↑','→'][v]:'·').join('   '):'')
 }
 $('#act').hidden=game.pattern||game.restoring||!game.scene&&(!close||game.phase==='escort')
 if(game.scene){
  set('#sceneTitle small','THE HEART RETURNS   /   '+String(game.done.length+1).padStart(2,'0'))
  set('#sceneTitle h2',sites[game.task].name)
 }else{
  const visit=game.phase==='roam'?atlas.visitName():''
  set('#log small',(visit?'FREE SAIL':game.active.length>1?'CHOOSE A VOICE':site?'THE HEART RETURNS':'FREE SAIL')+' · '+game.found.length+'/10 SHELLS')
  set('#log strong',visit?visit:game.phase==='escort'?'Follow the blue ray':site?.name??'The open sea')
  set('#log output',helm.speed.toFixed(1)+' m/s · '+Math.round(dist(helm,position))+' m · '+(helm.path.length?'Following course':site?.hint??'Home'))
  set('#course',helm.grounded?'Shallows · Turn away':close&&!helm.path.length?'Within reach':Math.abs(angle)<.15?'◆ Ahead':(angle<0?'← Left ':'Right → ')+Math.round(Math.abs(angle)*180/Math.PI)+'°')
  set('#sailTo',helm.path.length||tracking?'Take helm':game.phase==='escort'?'Follow ray':game.active.length>1?'Choose path':site?'Set course':'Sail home')
 }
 const prompt=game.scene?game.button:game.phase==='escort'?'Follow ray':site?.verb??''
 set('#act',prompt+(pad?' · A':' · E'))
 const line=game.speech
 $('#exchange').hidden=!line
 if(line){const [speaker,text]=line.split('|');set('#exchange b',speaker);set('#exchange span',text)}
 const info=game.toastTime>0&&!line?game.toast:game.scene?game.hint:line?'':game.phase==='escort'?'Follow the ray. She waits when you fall behind.':game.total<15?pad?'Left stick to sail · Y chart · X course · A interact':'Drag the stick to sail · Drag the sea to look · M chart · F course':''
 const raid=helm.raid
 if(raid.target&&!game.scene&&!raid.impact){
  set('#log small','COCONUT PIRATES · '+(3-raid.hits)+' HITS LEFT')
  set('#log strong',raid.airborne?'Dodge the raider!':'Boarding party!')
  set('#log output',raid.airborne?'Sail clear of the ring':'Move now · The crew is taking aim')
  set('#course',Math.max(0,raid.warning+raid.flight-raid.elapsed).toFixed(1)+' s to impact')
  set('#lesson',pad?'Push the stick to escape':'Hold W or ↑ to sail out of the ring')
 }else if(!game.scene&&(raid.impact||raid.cooldown>0&&raid.hits)){
  set('#log small','COCONUT PIRATES · '+(3-raid.hits)+' HITS LEFT')
  set('#log strong',raid.landed?'Boarding party':'Clear of the splash')
  set('#log output','Keep moving to escape the fleet')
  set('#course','Next attack in '+(raid.impact+raid.cooldown+(raid.impact?1.1:0)).toFixed(1)+' s')
  set('#lesson',info)
 }else set('#lesson',info)
 $('#act').classList.toggle('pulse',game.phase==='play'&&game.window)
 $('#meter').hidden=game.pattern||game.phase!=='play'
 $('#meter i').style.width=(game.task===2?Math.min(game.progress,1):game.timer%game.period/game.period)*100+'%'
 $('#meter').classList.toggle('ember',game.task===2)
 if(game.total>=radarAt||radarAt>game.total+.2){atlas.update(goal,game.active,game.done,game.found);radarAt=game.total+.08}
}
function render(now:number){
 const dt=clamp((now-last)/1000,0,.1);last=now
 if(quality.value==='auto'&&state==='sail'&&!game.scene&&!portrait){
  frames++;seconds+=dt
  if(seconds>3){
   const fps=frames/seconds
   const ratio=clamp(density+(fps<26?-.1:fps>52?.05:0),.7,1)
   if(Math.abs(ratio-density)>.01){density=ratio;resize()}
   frames=seconds=0
  }
 }
 const controls=input.read(dt)
 music?.(state==='sail',!!game.speech,game.phase==='play'&&game.task===3,game.restoring)
 if(audio)wind.gain.value=state==='pause'||state==='chart'?0:.18+storm.value*.24+Math.abs(helm.speed)*.008
 if(state==='story'){cast.portrait(dt);return}
 if(state==='chart'){
  if(controls.pad)atlas.move(controls.stickX,controls.stickY,dt)
  return
 }
 if(state==='pause')return
 const filming=state==='showcase',playing=state==='sail'
 if(filming&&sailor.ready()){reel+=dt;if(reel>=duration){change('menu');return}}
 const t=time.value+=dt
 if(playing){
  if(!game.scene){
   if(controls.turn||controls.thrust||controls.brake)tracking=false
   if(tracking&&game.phase==='escort'&&dist(helm,game.lead)>6&&(!helm.path.length||dist(helm.path.at(-1)!,game.lead)>6))helm.plot(game.lead)
   advancePatrol(helm,helm.swimmer?0:dt,t)
   setSolids(game.active,game.done)
   helm.step(dt,controls.turn,controls.thrust,controls.brake)
  }
  const attack=helm.raid.update(dt,helm,game.phase==='roam'&&!game.done.includes(8),game.companion)
  if(attack==='warn')note(196,.38)
  else if(attack){
   note(attack==='miss'?440:92,.52)
   game.notice(attack==='miss'?'Dodged the boarding party!':attack==='guard'?'Maui blocked the raider!':attack==='fall'?'Overboard!':'Boarding hit · '+helm.raid.hits+'/3')
   game.toastTime=1.4
  }
  const prev=game.beat,found=game.found.length
  if(helm.swimmer){
   tracking=portrait=onDeck=false
   document.body.classList.remove('clean')
   $('#camera').setAttribute('aria-pressed','false')
  }else game.tick(dt,helm,controls.held,controls.turn)
  if(game.beat>prev)note(game.task===3?[147,220,294][game.tone]:184,.48)
  if(found<game.found.length){note(659);note(988,.9,.16)}
  if(game.phase!=='escort')tracking=false
  if(game.restoring&&game.timer>=14){
   game.done.push(7);game.task=-1;game.phase='roam';save();book(true);return
  }
  if(game.total>saving){save();saving=game.total+3}

  hud(controls.pad);
 }
 const home=game.restoring&&game.timer>=8?game.timer-8:-1
 const x=home>=0?0:playing?helm.x:0,z=home>=0?34-home*5:playing?helm.z:filming?75-5*reel:0
 const heading=playing&&home<0&&game.task<8?helm.heading:0,speed=home>=0?5:playing?Math.abs(helm.speed):filming?5:0
 const turn=playing?helm.rudder:0,restore=game.restoring?game.timer:0
 const ids=playing&&home<0?game.active:[]
 const moonlight=playing&&ids.includes(5)?T.MathUtils.smootherstep(-x,12,80):0
 moon=playing?T.MathUtils.damp(moon,moonlight,1.6,dt):0
 squall(z,x,moon)
 fishing({x,z},t,game.done.includes(2)||game.task===2&&game.phase==="after",home,game.companion)
 creatures(t,{x,z},heading,speed,playing&&!game.scene,game.lead)
 ridge.update(z)
 const {h,pitch,roll,impact,followHeight}=motion(x,z,heading,speed,t,dt)
 boat.position.set(x,h,z);boat.rotation.set(pitch,-heading,roll,'YXZ')
 encounter(game,helm,boat,t,dt,playing&&home<0)
 const swimmer=playing?helm.swimmer:null
 const root=sailor.root
 sailor.paddle.visible=!swimmer
 const moving=swimmer&&helm.entry===1&&!helm.climb&&helm.swimGap()>1.18
 swimDrive=swimmer?T.MathUtils.damp(swimDrive,moving?Math.min(1,Math.hypot(controls.turn,controls.thrust)):0,7,dt):0
 const swimAngle=swimmer?(helm.entry<1?helm.rebound:bearing(swimmer,helm)):0
 const sx=Math.sin(swimAngle),sz=-Math.cos(swimAngle)
 let swimPitch=.59+.61*swimDrive
 let surfaceHeight=0
 if(swimmer){
  if(root.parent!==scene){
   entryEye.copy(camera.position);entryAim.copy(aim);entryLens=camera.fov
   const start=Math.atan2(entryEye.x-swimmer.x,entryEye.z-swimmer.z)
   entryArc=wrap(start+helm.rebound+Math.atan2(1.72,camera.aspect<.8?4.25:3.55))
   // Pass the outrigger side so the sail stays out of the shot.
   if(helm.rebound!==helm.impactHeading&&entryArc< -2.5)entryArc+=Math.PI*2
   entryFeet.set(-.85,.675,.48).applyQuaternion(boat.quaternion).add(boat.position)
   scene.add(root)
  }
  const fall=helm.entry,climb=helm.climb
  const u=easeSwim(fall,0,1)*(1-easeSwim(climb,0,1))
  if(climb)root.position.set(-.85,.675,.48).applyQuaternion(boat.quaternion).add(boat.position)
  else root.position.copy(entryFeet)
  // Rotate about the shoulders. Sample both sides and the water under the chin
  // so the leading edge of a steep wave lifts her before it covers her face.
  const level=(ahead:number,right:number)=>wave(swimmer.x+sx*ahead-sz*right,swimmer.z+sz*ahead+sx*right,t)
  const slope=Math.atan2(level(.18,0)-level(-1,0),1.18)
  swimPitch=clamp(swimPitch-.86*slope*swimDrive,.48,1.32)
  const chin=.36*Math.sin(swimPitch)
  surfaceHeight=Math.max(level(0,0),level(0,.22)-.045,level(0,-.22)-.045,level(chin,0)-.06)
  const shoulder=1.32*root.scale.y
  const height=surfaceHeight+.123+.027*Math.sin(t*4.6)
  // Slide off the deck without an upward impulse. On return, lift the torso
  // before transferring weight across the rail and settling onto the deck.
  const deckY=root.position.y
  const waterY=height-shoulder*Math.cos(swimPitch)
  const slide=climb?1-easeSwim(climb,.09,.96):easeSwim(fall,0,1)
  root.position.lerp(offset.set(swimmer.x-sx*shoulder*Math.sin(swimPitch),
   waterY,swimmer.z-sz*shoulder*Math.sin(swimPitch)),slide)
  const lift=climb?easeSwim(climb,0,.82):1-easeSwim(fall,.04,1)
  root.position.y=waterY+(deckY-waterY)*lift
  const yaw=climb?heading:helm.impactHeading
  root.rotation.set(swimPitch*u+pitch*(1-u),Math.PI-yaw-wrap(swimAngle-yaw)*u,roll*(1-u)+.095*Math.sin(u*Math.PI),'YXZ')
 }else if(root.parent!==boat){
  boat.add(root);root.position.set(-.85,.675,.48);root.rotation.set(0,Math.PI,0)
 }
 const shape=speech.cue(playing?game.speech:'',audio)
 sailor.head.userData.vowel=game.speech.startsWith('Moana|')?shape:0
 // Brace into the heel of the canoe and keep paddling through dodges.
 const effort=game.trial&&playing
 const brace=effort?clamp(-boat.rotation.z*5,-1,1):turn
 const stroke=sailor.pose(t,brace,state==='menu'||game.scene&&!effort,swimmer?1.5+6.5*swimDrive:effort?6+3*Math.abs(brace):speed,filming?reel:undefined,!!swimmer,swimPitch)
 updatePassage(ids.includes(6),t,playing&&home<0&&!game.done.includes(7)&&(!game.scene||game.restoring),restore)
 world(t,dt,{x,z},ids,game.done,game.found,game.task,game.progress,game.lead,game.beat)
 const swimming=!!swimmer&&helm.entry>.83&&helm.climb<.25
 const reach=Math.sin(stroke)>0?.53:-.53
 const hand=swimmer?offset.set(swimmer.x-sz*reach+sx*.16,-4,swimmer.z+sx*reach+sz*.16):sailor.bladeEnd()
 jets.update(dt,t,impact,boat,hand,swimming,!!swimmer)
 birds.forEach((b,i)=>{
  const phase=t*.46+i*2.3
  b.position.set(x+Math.sin(phase)*12+(i%3-1)*6,5+i*.6+Math.sin(phase)+storm.value*6,z-11-i*2.4+Math.cos(phase)*18)
  b.rotation.y=phase-Math.PI/2;b.rotation.z=Math.sin(phase)*.28
  const cycle=t*(5.3+i*.17)+i
  const flap=(Math.sin(cycle)+.16*Math.sin(2*cycle))*T.MathUtils.smoothstep(Math.cos(phase),-.25,.55)
  b.children[1].rotation.z=-(b.children[2].rotation.z=.14+.56*flap)
  b.position.y+=2.35-.11*flap;b.rotation.x=.08*Math.sin(phase*2)
 })
 const fast=quality.value==='auto'
 islands.forEach((mesh,i)=>{
  const distance=Math.hypot(x-mesh.position.x,z-mesh.position.z)-shores[i][2]
  mesh.visible=distance<275
  mesh.userData.detail(distance,fast)
 })
 westFalls.visible=z> -69
 falls.visible=z> -145&&z<73
 arch.visible=z>-230
 const phone=camera.aspect<.8
 boat.visible=true
 birds.forEach(b=>b.visible=(!game.scene||home>=0)&&moonlight<.5)
 camera.fov=phone?69:49+speed*.44
 eye.set(-5.8,phone?4.5:4,z+(phone?12:10))
 aim.set(phone?.5:-3.4,phone?4.55:1.95,z-1)
 if(playing){
  follow+=wrap(heading-follow)*(1-Math.exp(-dt*6))
  const a=follow+controls.orbit,r=(phone?13:10.6)*controls.zoom,c=Math.cos(a),s=Math.sin(a)
  const height=.29+controls.tilt+(game.phase==='escort'?.23:0)
  const distance=r*Math.cos(height)
  eye.set(x-s*distance-2.9*c,1.72+r*Math.sin(height)+followHeight*.48+.4*storm.value,z+c*distance-2.9*s)
  aim.set(x+s*5,1.91+.23*followHeight,z-c*5)
  if(game.phase==='escort'){
   eye.x-=c*3.1;eye.z-=s*3.1
   aim.x+=c*1.42;aim.z+=s*1.42
  }

  if(game.scene){
   if(previousScene!==game.task)sceneTime=0
   sceneTime+=dt
   const answer=game.task===2&&game.phase==='after'
   const ally=game.task===6&&game.speech.startsWith('Maui|')&&game.companion
   const [cx,cy,cz,radius]=ally?[9,3,-609,10]:[[4,3,-47,8],[114,.45,-161,6],[x,1.85,z,9],[-107,2.28,-91,8.5],[106,3,-402,9],[game.lead.x,1.8,game.lead.z-6,11],[-10,10,-624,37],[0,5.5,-742,20]][game.task]??[x,3,z-9,24]
   const a=ally?-.4:game.task===3?1.48:game.task===1?.86:game.task===5?.5:game.task===0||game.task===4?Math.atan2(x-cx,z-cz)+.62:0
   const angle=a-.42+.17*Math.sin(sceneTime*.52)
   const zoom=radius*(phone?1.16:1)*(1-.12*T.MathUtils.smootherstep(sceneTime,0,6))
   const ease=T.MathUtils.smootherstep(sceneTime,0,1.12)
   eye.lerp(offset.set(cx+Math.sin(angle)*zoom,cy+zoom*(game.task===1?.66:game.task===5?.47:.14),cz+Math.cos(angle)*zoom),ease)
   aim.lerp(offset.set(cx,cy,cz),ease)
   camera.fov-=ease*3
   // Cut back to the navigator on her replies. Keep foreground rigging clear of insert shots.
   const reverse=game.speech.startsWith('Moana|')&&game.line>0&&game.phase==='talk'&&game.task!==1
   boat.visible=ease<.42||reverse||(game.task===2&&!answer)
   if(answer){
    eye.set(3,5,-263)
    aim.set(-6,2,-280)
   }
   if(game.restoring){
    const rise=T.MathUtils.smootherstep(restore,0,2.8)
    const wide=T.MathUtils.smootherstep(restore,4.7,8)
    // Track the stone from the deck, then lift above the flowering lagoon.
    eye.set(x-4.4,4.1,z+6.1).lerp(offset.set(-4.4+restore*.9,7+wide*9,-724+wide*12),rise)
    aim.set(x,2,z).lerp(offset.set(0,5.65+wide*.5,-741),rise)
    camera.fov=phone?64:50
    boat.visible=restore<1.35
   }
   if(home>=0){
    boat.visible=true
    const pull=T.MathUtils.smootherstep(home,0,6)
    eye.set(-3.8-3.2*pull,4.8+9*pull,z+12+13*pull)
    aim.set(-.5,2.95,z-5)
    camera.fov=phone?73:57
   }
   if(game.task===6&&game.phase==='play'){
    camera.fov=phone?70:48
    eye.set(16,11,phone?-565:-578);aim.set(-1,7,-619)
   }
   if(game.task>=8){
    boat.visible=true
    camera.fov=phone?74:54
    eye.set(x+(phone?2:6),8,z+(phone?20:14));aim.set(x-(phone?1:1.6),1.8,z-8)
   }
   if(game.task===8){
    const wide=game.phase==='talk'&&game.line===0
    const close=game.phase==='talk'&&game.line===1
    camera.fov=phone?68:wide?49:56
    eye.set(x-3,wide?7:6.1,z+(phone?39:wide?21:14))
    aim.set(x,wide?8.1:4.85,z-12)
    if(close){
     boat.visible=false
     eye.set(x+11.8+.7*Math.sin(sceneTime*.46),5.78,z-(phone?3.2:6.4))
     aim.set(x+10.83,3.79,z-14)
     camera.fov=phone?63:44
    }
   }
   if(game.phase==='talk'&&game.task===9){
    boat.visible=false
    eye.set(x+2.4*Math.cos(sceneTime*.32),6.8,z-14+(phone?26:16.5))
    aim.set(x,2.88,z-13)
    camera.fov=phone?66:46
   }
   if(reverse){
    eye.set(-2.73,2.42,-1.47).applyQuaternion(boat.quaternion).add(boat.position)
    aim.set(-.85,2.35,.42).applyQuaternion(boat.quaternion).add(boat.position)
    camera.fov=phone?54:33
   }
  }
  previousScene=game.scene?game.task:-1
 }
 if(swimmer){
  // An offset chase view keeps the swimmer in front of the hull and the sail.
  const back=phone?4.25:3.55
  const enter=easeSwim(helm.fall,0,1.95),exit=easeSwim(helm.climb,0,1)
  const startDistance=Math.hypot(entryEye.x-swimmer.x,entryEye.z-swimmer.z)
  const radius=T.MathUtils.lerp(startDistance,Math.hypot(back,1.72),easeSwim(helm.fall,0,1.2))
  const azimuth=-swimAngle-Math.atan2(1.72,back)+entryArc*(1-enter)
  const behind={x:swimmer.x+radius*Math.sin(azimuth),z:swimmer.z+radius*Math.cos(azimuth)}
  const away=Math.max(0,(swimmer.x-behind.x)*sx+(swimmer.z-behind.z)*sz)
  const cameraY=Math.max(surfaceHeight+2.5,h+1.76,wave(behind.x,behind.z,t)+1.75)+.68*Math.max(0,back-away)
  eye.lerp(offset.set(behind.x,T.MathUtils.lerp(entryEye.y,cameraY,enter),behind.z),1-exit)
  aim.lerp(offset.set(swimmer.x+sx*1.16,surfaceHeight*.79+h*.21+.38,swimmer.z+sz*1.16).lerp(entryAim,1-easeSwim(helm.fall,0,1.15)),1-exit)
  camera.fov=T.MathUtils.lerp(T.MathUtils.lerp(entryLens,phone?74:61,enter),camera.fov,exit)
 }
 if(playing&&!game.scene){
  const focus=swimmer??helm
  const f=cameraFraction(focus,eye)
  if(f<1){
   eye.x=focus.x+(eye.x-focus.x)*f
   eye.z=focus.z+(eye.z-focus.z)*f
   eye.y+=(swimmer?4:6)*(1-f)
   camera.fov+=(phone?6:13)*(1-f)
   aim.x+=(focus.x-aim.x)*(1-f)
   aim.z+=(focus.z-aim.z)*(1-f)
  }
 }
 eye.y=Math.max(eye.y,wave(eye.x,eye.z,t)+1.38)
 deck.visible=playing&&onDeck&&!portrait&&!game.scene
 if(deck.visible){
  boat.visible=false
  deck.position.copy(boat.position)
  deck.rotation.set(pitch*.62,-heading,roll*.65,'YXZ')
  const a=heading+controls.orbit
  camera.fov=clamp((phone?75:57)/controls.zoom,36,96)
  eye.set(0,1.58,.54).applyQuaternion(deck.quaternion).add(deck.position)
  const waterline=preview&&study==='storm'
  if(waterline){
   deck.visible=false
   eye.copy(boat.position)
   eye.y=Math.max(2.46+eye.y*.55,eye.y+1.52)
  }
  const altitude=(waterline ? .023+pitch*.1 : -.055+pitch*.28)+controls.tilt
  aim.copy(eye).add(offset.set(Math.sin(a),Math.tan(altitude),-Math.cos(a)))
 }
 if(portrait){
  camera.fov=phone?54:35
  eye.set(-2.35,2.46,-1.22).applyQuaternion(boat.quaternion).add(boat.position)
  aim.set(-.76,2.33,.46).applyQuaternion(boat.quaternion).add(boat.position)
 }
 cast.update(dt,helm,ids,t,restore,game.companion,game.done.includes(6)?1:game.task===6?(game.phase==='after'?1:game.progress/3):0,game.speech,shape,game.scene,game.beat,boat,playing&&home<0)
 const fade=playing&&game.restoring?clamp(1-Math.abs(restore-8)/.69,0,1):0
 $('#dissolve').style.opacity=String(fade)
 const lens=filming?compose(reel,boat,camera,eye,aim,t):35
 camera.updateProjectionMatrix()
 camera.position.copy(eye);camera.lookAt(aim)
 camera.rotateZ(-turn*.025+roll*.1*storm.value)
 grove.update(eye,fast,camera);updateSun(camera,game.task===2&&game.phase==='play'?game.progress:0)
 camera.layers.disable(1)
 // The shallow reflection cannot resolve fine hair or cloth. Keep the hull and sail.
 const showNavigator=sailor.root.visible
 sailor.root.visible=false
 reflect(renderer,camera,fast)
 sailor.root.visible=showNavigator
 camera.layers.enable(1)
 if(filming||portrait||playing&&game.scene&&game.task<8)finish(scene,camera,sailor.head,filming||portrait?lens:13)
 else renderer.render(scene,camera)
}
renderer.setAnimationLoop(render)
