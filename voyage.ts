import * as T from 'three'
import {noise,wave} from './ocean'

export const chapters=[
 {name:'The singing reef',speaker:'Gramma Tala',line:'When the reef goes quiet, listen here. The Heart still knows the way.',task:'The last flower on Motunui has closed. Take the Heart through the turquoise lights on the left.',at:70,x:-4,swing:0,width:3.9,art:new URL('./story/tala.jpg',import.meta.url)},
 {name:'The moving sea',speaker:'Maui',line:'I was going to race that wave. Then I noticed it had a door.',task:'Follow the moving opening in the wave.',at:154,x:5,swing:2.8,width:4,art:new URL('./story/maui.jpg',import.meta.url)},
 {name:'One quiet beat',speaker:'Maui',line:'Hear that? Even the storm takes a breath. Ease the sail.',task:'Stay between the lights. Hold ↓ to cross at 5 m/s or less.',at:226,x:0,swing:0,width:4.5,art:new URL('./story/wave.jpg',import.meta.url)},
 {name:'The fire pass',speaker:'Moana  /  Te Kā',line:'That light in the cracks… it beats when the Heart beats.',task:'Slip through the moving gap in the lava.',at:317,x:4,swing:2.3,width:3.8,art:new URL('./story/fire.jpg',import.meta.url)},
 {name:'A way through',speaker:'Moana',line:'I know what you lost. Let me bring it back.',task:'Sail left through the parted sea.',at:391,x:-3,swing:0,width:4,art:new URL('./story/moana.jpg',import.meta.url)},
 {name:'Te Fiti',speaker:'Moana',line:'This belongs to you.',task:'Bring the Heart to shore.',at:432,x:0,swing:0,width:6,art:new URL('./story/island.jpg',import.meta.url)}
]
export const center=(index:number,t:number)=>chapters[index].x+chapters[index].swing*Math.sin(.76*t+index)
export function crossing(index:number,t:number,x:number,speed:number){
 if(Math.abs(x-center(index,t))>chapters[index].width)return 'The canoe missed the opening. Aim between the two turquoise lights.'
 if(index===2&&speed>5)return 'The current spun the canoe around. Hold ↓ before the lights until speed falls to 5 m/s.'
 return ''
}

export function passage(scene:T.Scene,boat:T.Group){
 const light=new T.MeshBasicMaterial({color:0x7affed,fog:false})
 const clock={value:0},heat={value:0}
 const stone=new T.ShaderMaterial({
  uniforms:{clock,heat},
  vertexShader:`varying vec3 p,n;
  void main(){
   p=(modelMatrix*vec4(position,1.)).xyz;
   n=normal;
   float rough=sin(p.x*4.+p.y*2.)*sin(p.z*5.-p.y*3.)*.095+.09*sin(p.x*2.4+p.z);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position*(1.+rough),1.);
  }`,
  fragmentShader:noise+`
  varying vec3 p,n;uniform float heat,clock;
  void main(){
   vec2 uv=p.xy+.65*p.zy;
   float rock=fb(uv*2.);
   float fissure=abs(fb(uv*.87+.38*rock)-.51);
   float hot=(1.-smoothstep(.012,.065,fissure))*heat;
   vec3 c=mix(vec3(.014,.009,.023),vec3(.14,.131,.153),rock)*(.45+.74*max(0.,n.y));
   c+=vec3(1.6,.106,.007)*hot*(.73+.26*sin(3.*clock+uv.y));
   c+=vec3(.92,.55,.036)*heat*(1.-smoothstep(.002,.018,fissure));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 })
 const sphere=new T.SphereGeometry(1,18,14)
 const group=new T.Group()
 scene.add(group)
 const basalt=new T.Group(),walls=new T.Group(),marks=new T.Group()
 group.add(basalt,walls,marks)
 const water=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{clock},
  vertexShader:`
   uniform float clock;varying vec2 v;
   void main(){
    v=uv;
    vec3 p=position;
    float ridge=sin(p.x*1.7+clock)+.4*sin(4.*p.x-clock*1.9);
    p.y+=v.y*(ridge*.46+.68*sin(clock*1.25+p.x*.35));
    p.z+=pow(v.y,4.)*1.55+.19*sin(v.y*8.+p.x*.7-clock*2.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:noise+`
   uniform float clock;varying vec2 v;
   void main(){
    vec2 uv=v*vec2(27.,9.)-vec2(.23,.56)*clock;
    float rolls=fb(uv*.62);
    float foam=fb(uv*3.6+rolls*2.);
    float lace=abs(fb(uv*1.76+3.*foam)-.51);
    vec3 c=mix(vec3(.005,.047,.115),vec3(.017,.46,.52),pow(v.y,2.4)*(.45+rolls));
    c+=vec3(.034,.15,.16)*smoothstep(.43,.79,foam);
    c=mix(c,vec3(.75,.96,1.),smoothstep(.92,1.06,v.y+.20*(foam-.36))+.16*(1.-smoothstep(.002,.054,lace)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })

 const posts:T.Group[]=[]
 for(const side of [-1,1]){
  const post=new T.Group();marks.add(post);posts.push(post)
  const pole=new T.Mesh(new T.CylinderGeometry(.065,.15,5,10),light)
  const jewel=new T.Mesh(new T.OctahedronGeometry(.61),light)
  jewel.position.y=3;post.add(pole,jewel)
  const wall=new T.Mesh(new T.PlaneGeometry(35,11,144,20),water)
  wall.position.set(side*17.5,1.2,0);walls.add(wall)
  for(let i=0;i<11;i++){
   const rock=new T.Mesh(sphere,stone)
   const h=2.4+1.15*Math.sin(i*3.74+side)+.6*Math.cos(i*2.1)
   rock.scale.set(2.48,h+2,1.85);rock.position.set(side*(2.28+i*3),-1.52,Math.sin(i*6.7))
   rock.rotation.z=.24*Math.sin(i);basalt.add(rock)

  }
 }
 const heart=new T.Mesh(new T.OctahedronGeometry(.34,2),new T.MeshBasicMaterial({color:0xaaff89,fog:false}))
 const glow=new T.PointLight(0x65ff93,4,5)
 heart.add(glow);scene.add(heart)
 const bloom=new T.Group();scene.add(bloom)
 const pink=new T.MeshBasicMaterial({color:0xff6482}),gold=new T.MeshBasicMaterial({color:0xffdf65})
 const petal=new T.SphereGeometry(1,10,8)
 for(let i=0;i<26;i++){
  const flower=new T.Group()
  const a=i*2.4,r=2+Math.sqrt(i)*1.8
  flower.position.set(Math.sin(a)*r,0,-439+Math.cos(a)*r*.62)
  for(let j=0;j<6;j++){
   const p=new T.Mesh(petal,pink)
   p.rotation.y=j*Math.PI/3;p.rotation.x=-.28;p.scale.set(.2,.13,.55)
   p.position.set(.39*Math.sin(p.rotation.y),.07,.39*Math.cos(p.rotation.y))
   flower.add(p)
  }
  const core=new T.Mesh(petal,gold);core.scale.setScalar(.24);core.position.y=.2;flower.add(core)
  bloom.add(flower)
 }
 const start=new T.Vector3(),end=new T.Vector3(0,4,-443)
 return (index:number,t:number,active:boolean,restore:number)=>{
  const stage=chapters[index],x=center(index,t)
  clock.value=t
  group.visible=active&&index<5&&Math.abs(boat.position.z+stage.at)<108
  group.position.set(x,0,-stage.at)
  walls.visible=index===1||index===4;basalt.visible=!walls.visible
  heat.value=index===3?1:0
  for(let i=0;i<2;i++){
   const side=i===0?-1:1
   const edge=side*stage.width
   const post=posts[i]
   post.position.set(edge,wave(x+edge,-stage.at,t)+1,-.1)
   post.children[1].rotation.y=t*1.6
   walls.children[i].position.x=side*17.5+edge
   for(let j=0;j<11;j++){
    const m=basalt.children[i*11+j]
    m.position.x=side*(stage.width+2.28+3*j)
   }
  }
  heart.visible=active
  if(!active){bloom.visible=false;return}
  start.set(.22,1.42,1.3).applyQuaternion(boat.quaternion).add(boat.position)
  const f=T.MathUtils.smootherstep(restore,0,2.5)
  heart.position.copy(start).lerp(end,f)
  heart.position.y+=Math.sin(Math.PI*f)*3+.09*Math.sin(t*2.)
  heart.scale.setScalar(.55+1.6*f);heart.rotation.y=t
  glow.intensity=2+18*f
  bloom.visible=restore>1.5
  if(bloom.visible)bloom.children.forEach((flower,i)=>{
   flower.position.y=wave(flower.position.x,flower.position.z,t)+.06
   flower.scale.setScalar(T.MathUtils.smootherstep(restore,1.5+i*.055,2.6+i*.055))
  })
 }
}
