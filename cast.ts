import {wave} from './ocean'
import {castSurface} from './castSurface'
import {dialogue} from './dialogue'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const roster=[
 {url:new URL('./character/Tala.glb',import.meta.url),name:'Gramma Tala',color:'#618dff',rim:0x61caff,x:4,z:-47,y:.25,size:1.55},
 {url:new URL('./character/Maui.glb',import.meta.url),name:'Maui',color:'#46c2d3',rim:0xffcb79,x:-6,z:-135,y:.68,size:1.65},
 {url:new URL('./character/TeKa.glb',import.meta.url),name:'Te Kā',color:'#e54c12',rim:0xff5012,x:-10,z:-324,y:-8,size:9},
 {url:new URL('./character/TeFiti.glb',import.meta.url),name:'Te Fiti',color:'#add64b',rim:0xffea86,x:0,z:-442,y:-6.25,size:6},
 {url:new URL('./character/Drummer.glb',import.meta.url),name:'Drummer',color:'#ffe793',rim:0xffcf89,x:-107.55,z:-91,y:.41,size:1.04}
]
const roles=[0,1,1,0,1,0,2,-1,3]

export function supportingCast(scene:T.Scene){
 const frame=document.querySelector<HTMLElement>('#frame')!
 const still=frame.querySelector('img')!
 const voice=dialogue()
 const clock={value:0}
 const studio=new T.Scene()
 const lens=new T.PerspectiveCamera(29,2,.1,12)
 lens.position.set(0,2.4,3.8)
 const key=new T.DirectionalLight(0xffe3c9,2.35)
 key.position.set(-3,4,5)
 const rim=new T.DirectionalLight()
 rim.position.set(3,2,-3)
 studio.add(key,rim,new T.HemisphereLight(0xfffaff,0xb68d8f,.98))
 let screen:T.WebGLRenderer|undefined
 let selected=-1
 const loader=new GLTFLoader()
 // Blend a directed gesture over the authored loop after each mixer sample.
 const rotation=new T.Quaternion(),angles=new T.Euler()
 const ease=T.MathUtils.smootherstep
 const actors=roster.map(({url,x,y,z,size},index)=>{
  const anchor=new T.Group()
  anchor.position.set(x,y,z)
  anchor.rotation.y=-x*.036
  anchor.scale.setScalar(size)
  anchor.visible=false
  scene.add(anchor)
  if(index===1){
   const rock=new T.Mesh(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x574945}))
   rock.position.y=-.49
   rock.scale.set(1.24,.54,.95)
   anchor.add(rock)
  }
  let mixer:T.AnimationMixer|undefined
  let model:T.Group|undefined
  const channels:{weights:number[],slot:number,name:string}[]=[]
  let elapsed=0,attention=0,settled=0
  const joints=new Map<string,T.Object3D>()
  function direct(name:string,weight:number,pitch:number,turn:number,roll:number){
   joints.get(name)?.quaternion.slerp(rotation.setFromEuler(angles.set(pitch,turn,roll,'YZX')),weight)
  }
  function place(){
   if(!model)return
   const parent=selected===index?studio:anchor
   if(model.parent!==parent)parent.add(model)
  }
  loader.load(url.href,file=>{
   model=file.scene
   for(const name of ['Head','Wrist','Wrist001','Shoulder','Shoulder001','Elbow','Elbow001']){
    const joint=model.getObjectByName(name)
    if(joint)joints.set(name,joint)
   }

   // Keep the faces readable under the storm sky and backlit cliffs.
   model.traverse(node=>{
    if(node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial){
     for(const [name,slot] of Object.entries(node.morphTargetDictionary??{})){
      channels.push({weights:node.morphTargetInfluences!,slot,name})
     }
     node.material=node.material.clone()
     castSurface(node,index,clock)
     const mat=node.material
     if(!mat.emissive.getHex())mat.emissive.copy(mat.color).multiplyScalar([.26,.19,.06,.14,.18][index])
    }
   })
   mixer=new T.AnimationMixer(model)
   for(const clip of file.animations){
    // Blender previews include a neutral performance. The game drives the same keys from dialogue.
    clip.tracks=clip.tracks.filter(track=>!track.name.endsWith('.morphTargetInfluences'))
    if(!clip.tracks.length)continue
    mixer.clipAction(clip).play()
   }
   place()
  },undefined,error=>console.warn('Cast asset unavailable',url.pathname,error))
  return {anchor,place,ready:()=>!!model,play:(dt:number,inWorld=false,ally=false,calm=0,restore=0,talking=false,shape=0,beat=0,acting=false)=>{
   if(!inWorld)clock.value+=dt
   mixer?.update(dt)
   elapsed+=dt
   const t=elapsed+index*.31
   const pulse=(period:number,offset:number,width:number)=>{
    const d=(t+period-offset)%period
    return Math.exp(-Math.pow(Math.min(d,period-d)/width,2))
   }
   const intent=pulse(4.6,1.27,.67)
   const spoken=index<2?voice.pose():undefined
   if(spoken&&index===1)spoken.Seal*=spoken.Seal===1?1:.23
   const pose:Record<string,number>={
    Jaw:index===2?.2+.71*intent:0,Seal:index===3?.34:0,
    Grin:index===3?.32+.61*intent:0,Purse:0,...spoken,
    LiftLeft:(index===1?.87:.52)*intent,
    LiftRight:.43*pulse(4.6,1.42,.61)+.36*pulse(4.6,3.58,.48),
    Close:index===2?.21*intent:Math.max(pulse(4.35,2.06,.102),pulse(7.19,4.71,.115))
   }
   attention=T.MathUtils.damp(attention,acting?1:0,3,dt)
   settled=T.MathUtils.damp(settled,calm,3,dt)
   if(inWorld&&index===0){
    const goodbye=1-attention
    direct('Shoulder',.87,-.48-.4*attention,0,-.52-.94*goodbye)
    direct('Elbow',.96,-.51-.67*attention,0,-1.36+.36*Math.sin(t*5)*goodbye+.92*attention)
    direct('Wrist',.78,-.19,.3*Math.sin(2*t),.23*Math.sin(t*4.6))
    direct('Head',.84,.07+.16*intent,-.09+.11*Math.sin(t*1.3),-.09+.08*Math.cos(t))
    pose.Grin=.51+.18*intent
   }else if(inWorld&&index===1){
    // His open hand drops as he admits taking the stone.
    const reach=ally?.92:1-attention*.76
    const rest=attention*(1-intent)
    direct('Shoulder001',.89,-.32-.41*rest,0,.21+1.2*reach)
    direct('Elbow001',.93,-.18-1.59*rest,0,.16-.49*rest)
    direct('Wrist001',.8,.35*rest,.32*intent,.23*Math.cos(t*2))
    direct('Head',.92,.04+.22*rest+.05*Math.sin(t*3),.31*reach+.1*Math.sin(t),.09-.17*rest)
    pose.Grin=ally?.02:.1+.32*reach
    pose.LiftLeft=.3+.42*intent
   }else if(inWorld&&index===2){
    const soften=settled
    direct('Head',soften,.42,.12,-.13)
    for(const side of [-1,1]){
     const suffix=side<0?'':'001'
     direct('Shoulder'+suffix,soften,-.48,0,side*.18)
     direct('Elbow'+suffix,soften,-1.78,0,-side*.34)
     direct('Wrist'+suffix,soften,.42,-.31,-.28)
    }
    pose.Jaw*=1-soften
    pose.Close=.6*soften
   }else if(inWorld&&index===3){
    const receive=ease(restore,0,2.3),bow=ease(restore,2.1,3.5)-ease(restore,3.6,5.8)
    for(const suffix of ['','001']){
     direct('Wrist'+suffix,receive,-.5+.36*bow,suffix?.7:-.7,0)
     direct('Shoulder'+suffix,receive,-.64,0,suffix?-.21:.21)
     direct('Elbow'+suffix,receive,-1.24,0,suffix?-.44:.44)
    }
    direct('Head',receive,.12+.43*bow,0,.08)
    pose.Close=Math.max(pose.Close,bow)
    pose.Grin=.12+.84*ease(restore,3,5)
   }
   if(index===4){
    const hit=Math.max(beat,.18*Math.pow(.5+.5*Math.cos(2*Math.PI*(t/1.45-.49)),6))
    direct('Head',.85,talking?-.06:.14+.18*hit,.12*Math.sin(t),.09*Math.sin(2*t))
    for(const side of [-1,1]){
     const end=side>0?'001':''
     direct('Shoulder'+end,1,-1.52+.32*hit,0,-side*.36)
     direct('Elbow'+end,1,-.64+.71*hit,0,-side*.18)
     direct('Wrist'+end,1,.16+.42*hit,0,.1*side)
    }
    pose.Grin=.64
   }
   if(talking){
    pose.Jaw=shape===2?.93:shape===4?.65:shape===0||shape===21?0:.24
    pose.Seal=shape===21?1:shape===0?.55:.08
    pose.Purse=[7,8,13].includes(shape)?.8:0
   }
   for(const {weights,slot,name} of channels){
    const target=pose[name]??0
    weights[slot]=name==='Close'?target:T.MathUtils.damp(weights[slot],target,25,dt)
   }
  }}
 })
 function hide(){
  voice.stop()
  selected=-1
  actors.forEach(actor=>actor.place())
  still.style.display=''
  if(screen)screen.domElement.hidden=true
  frame.style.background=''
 }
 function show(chapter:number,speaking:boolean){
  hide()
  if(speaking)voice.begin(chapter)
  selected=roles[chapter]
  if(selected<0)return
  const role=roster[selected]
  if(!screen){
   try{screen=new T.WebGLRenderer({alpha:true,antialias:true})}
   catch{selected=-1;return}
   screen.domElement.hidden=true
   frame.append(screen.domElement)
  }
  screen.domElement.setAttribute('aria-label',role.name)
  screen.domElement.setAttribute('role','img')
  frame.style.background='radial-gradient(ellipse at 46% 55%, '+role.color+', #07182c 87%)'
  lens.position.x=[-.78,.67,0,-.59][selected]
  lens.position.z=[3.19,3.43,4.06,3.25][selected]
  lens.position.y=selected===2?2.54:2.423
  lens.lookAt(0,lens.position.y,0)
  rim.color.setHex(role.rim)
  rim.intensity=4
  actors[selected].place()
 }
 function portrait(dt:number){
  if(!screen||selected<0||!actors[selected].ready())return
  const w=frame.clientWidth,h=frame.clientHeight
  if(!h||!w)return
  if(screen.domElement.width!==w*2||screen.domElement.height!==h*2){
   screen.setSize(w*2,h*2,false)
   lens.aspect=w/h
   lens.updateProjectionMatrix()
  }
  actors[selected].play(dt)
  screen.render(studio,lens)
  still.style.display='none'
  screen.domElement.hidden=false
 }
 function update(dt:number,p:{x:number,z:number},ids:number[],t:number,restore:number,companion:boolean,calm:number,spoken:string,shape:number,acting:boolean,beat:number,boat:T.Group,voyaging:boolean){
  clock.value=t
  actors.forEach(({anchor,play,ready},i)=>{
   const ally=i===1&&ids.includes(6)&&companion&&acting
   if(i===1){
    const aboard=companion&&ids.length>0&&!ally&&!ids.includes(4)
    anchor.children[0].visible=!aboard
    anchor.children[0].scale.set(1.24,ally?1.62:.54,.95)
    anchor.children[0].position.y=ally?-1.53:-.49
    anchor.scale.setScalar(aboard?.81:roster[i].size)
    if(aboard){
     anchor.visible=ready()&&boat.visible
     anchor.position.set(-.97,.67,-.79).applyQuaternion(boat.quaternion).add(boat.position)
     anchor.quaternion.copy(boat.quaternion);anchor.rotateY(Math.PI+.24)
     const lean=T.MathUtils.clamp(boat.rotation.z,-.26,.26)
     anchor.rotateZ(lean*.74)
     play(dt,true,beat>.2,calm,restore,false,0,beat,acting)
     return
    }
    anchor.rotation.set(0,0,0)
   }
   const [x,z]=ally?[9,-609]:[[4,-47],[106,-402],[-10,-624],[0,-742],[-107.55,-91]][i]
   const distance=Math.hypot(p.x-x,p.z-z)
   // These two landmarks stay above water before and after their dialogue.
   const landmark=i===2||i===3
   anchor.visible=ready()&&(landmark?voyaging:(ids.includes([0,4,6,7,3][i])||ally)&&distance<135)
   if(!anchor.visible)return
   anchor.position.set(x,roster[i].y,z)
   anchor.rotation.y=i===3?0:i===2?.11:Math.atan2(p.x-x,p.z-z)
   if(ally)anchor.position.y=2.1+.18*wave(x,z,t)
   if(i===0)anchor.position.y+=.16*Math.sin(2*t)
   if(i===4){
    anchor.position.y+=.36*wave(-106,-91,t)
    anchor.rotation.y=1.57
   }
   const talking=spoken.startsWith(['Tala|','Maui|','~','Te Fiti|','Child|'][i])
   play(dt,true,ally,calm,restore,talking,shape,beat,acting)
  })
 }
 return {show,hide,portrait,update}
}

