import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const roster=[
 {url:new URL('./character/Tala.glb',import.meta.url),name:'Gramma Tala',color:'#618dff',rim:0x61caff,x:4,z:-47,y:.25,size:1.55},
 {url:new URL('./character/Maui.glb',import.meta.url),name:'Maui',color:'#46c2d3',rim:0xffcb79,x:-6,z:-135,y:.68,size:1.65},
 {url:new URL('./character/TeKa.glb',import.meta.url),name:'Te Kā',color:'#e54c12',rim:0xff5012,x:-10,z:-324,y:-8,size:9},
 {url:new URL('./character/TeFiti.glb',import.meta.url),name:'Te Fiti',color:'#add64b',rim:0xffea86,x:0,z:-445,y:-6.25,size:6}
]
const roles=[0,1,1,2,-1,3]

export function supportingCast(scene:T.Scene){
 const frame=document.querySelector<HTMLElement>('#frame')!
 const still=frame.querySelector('img')!
 const studio=new T.Scene()
 const lens=new T.PerspectiveCamera(29,2,.1,12)
 lens.position.set(0,2.4,3.8)
 const key=new T.DirectionalLight(0xffeed8,2.1)
 key.position.set(-3,4,5)
 const rim=new T.DirectionalLight()
 rim.position.set(3,2,-3)
 studio.add(key,rim,new T.HemisphereLight(0xfffaff,0xcba5bb,1.44))
 let screen:T.WebGLRenderer|undefined
 let selected=-1
 const loader=new GLTFLoader()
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
  function place(){
   if(!model)return
   const parent=selected===index?studio:anchor
   if(model.parent!==parent)parent.add(model)
  }
  loader.load(url.href,file=>{
   model=file.scene
   // Keep the faces readable under the storm sky and backlit cliffs.
   model.traverse(node=>{
    if(node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial){
     const mat=node.material
     if(!mat.emissive.getHex())mat.emissive.copy(mat.color).multiplyScalar([.26,.19,.06,.14][index])
    }
   })
   mixer=new T.AnimationMixer(model)
   for(const clip of file.animations)mixer.clipAction(clip).play()
   place()
  },undefined,error=>console.warn('Cast asset unavailable',url.pathname,error))
  return {anchor,place,ready:()=>!!model,play:(dt:number)=>mixer?.update(dt)}
 })
 function hide(){
  selected=-1
  actors.forEach(actor=>actor.place())
  still.style.display=''
  if(screen)screen.domElement.hidden=true
  frame.style.background=''
 }
 function show(chapter:number){
  hide()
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
  lens.position.z=[3.85,3.97,4.5,3.85][selected]
  lens.position.y=selected===2?2.5:2.35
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
 function update(dt:number,distance:number,chapter:number,active:boolean,t:number){
  actors.forEach(({anchor,play,ready},i)=>{
   const role=roster[i]
   const ahead=-role.z-distance
   anchor.visible=active&&ready()&&roles[chapter]===i&&ahead>-6
   if(!anchor.visible)return
   if(i===0)anchor.position.y=role.y+.16*Math.sin(2*t)
   play(dt)
  })
 }
 return {show,hide,portrait,update}
}
