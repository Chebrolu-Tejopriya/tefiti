import * as T from 'three'
import {noise,wave,ripples,turtleWake} from './ocean'
import {surface,batch} from './sculpt'

const V=T.Vector3, tau=Math.PI*2
const {sin,cos,sqrt,abs}=Math
const smooth=T.MathUtils.smootherstep

// The dome and the net share the same tapered outline, widest at the shoulders.
function dome(x:number,z:number){
 const r=Math.hypot(x,z)
 return new V(x*.94*(1-.14*z),.084+.52*Math.max(0,1-r*r)**.68,1.23*z)
}

function finish(shell:boolean){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:shell?.45:.54})
 mat.customProgramCacheKey=()=>shell?'carapace':'turtleSkin'
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocal=position;')
  s.fragmentShader=noise+'varying vec3 local;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   vec2 p=local.xz;
   float grain=fb(24.*p+local.y*7.);
   ${shell?`
    p.y/=1.23;p.x/=.94*(1.-.14*p.y);
    float radius=length(p);
    // Five vertebral scutes, paired coastal plates and a band of small marginals.
    vec2 field=vec2(abs(p.x),p.y);
    float nearest=10.,second=10.,id=0.;
    vec2 delta=vec2(0.);
    for(int i=0;i<9;i++){
     float k=float(i);
     vec2 center=i<5?vec2(0.,(k-2.)*.376):vec2(.52-.05*abs(k-6.5),(k-6.5)*.39);
     vec2 d=(field-center)*vec2(1.,1.17);
     float gap=length(d);
     if(gap<nearest){second=nearest;nearest=gap;delta=d;id=k;}
     else second=min(second,gap);
    }
    float rim=radius-.845;
    float joint=min((second-nearest)*.51,abs(rim));
    if(rim>0.){
     float az=atan(p.y,p.x)*4.45634;
     joint=min(rim,abs(fract(az)-.5)*.22);
     id=floor(az+.5);nearest=radius-.85;
    }
    float w=clamp(fwidth(radius),.002,.027);
    float vein=fb(normalize(delta+.0001)*7.+nearest*3.+id);
    float growth=sin(nearest*115.+4.*vein+grain*3.);
    vec3 pigment=mix(vec3(.043,.067,.022),vec3(.42,.228,.05),smoothstep(.19,.87,vein+.12*growth+.18*(grain-.5)+.14*hash(vec2(id,4.))));
    pigment=mix(pigment,vec3(.65,.455,.155),smoothstep(.84,1.,radius)*.84);
    pigment+=vec3(.2,.122,.032)*(1.-smoothstep(.01,.04+w,joint));
    diffuseColor.rgb=mix(vec3(.032,.021,.011),pigment,smoothstep(.003,.01+w,joint));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.656,.29),smoothstep(.971,.998,radius));
   `:`
    // Irregular scale islands with pale seams and a warm underside.
    vec3 uv=local*10.5;
    vec3 tile=floor(uv);
    float first=5.,second=5.,tone=0.;
    for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec3 cell=tile+vec3(float(i),float(j),float(k));
     vec2 key=cell.xy+cell.z*vec2(29.,51.);
     vec3 center=cell+.19+.62*vec3(hash(key),hash(key+37.),hash(key+18.));
     float gap=length(uv-center);
     if(gap<first){second=first;first=gap;tone=hash(key+11.);}
     else second=min(second,gap);
    }
    float w=clamp(length(fwidth(uv)),.012,.45);
    vec3 base=mix(vec3(.028,.094,.068),vec3(.23,.32,.126),tone*.62+grain*.38);
    base=mix(base,vec3(.57,.56,.26),.58*(1.-smoothstep(.009,.065+w*.54,second-first)));
    diffuseColor.rgb=mix(vec3(.84,.667,.34),base,smoothstep(-.087,.018,local.y+.032*grain));
   `}
  `).replace('#include <opaque_fragment>',`
   float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
   outgoingLight+=diffuseColor.rgb*vec3(.4,.46,.42)+edge*vec3(.13,.21,.195);
   #include <opaque_fragment>
  `)
 }
 return mat
}

export function turtle(){
 const root=new T.Group(),head=new T.Group(),skin=finish(false)
 const fins:T.Group[]=[],eyes:T.Group[]=[],ties:T.Group[]=[]
 const sphere=new T.SphereGeometry(1,36,24)
 function oval(parent:T.Group,color:number|T.Material,x:number,y:number,z:number,a:number,b:number,c:number){
  const mat=typeof color==='number'?new T.MeshStandardMaterial({color,roughness:.42}):color
  const mesh=new T.Mesh(sphere,mat)
  mesh.position.set(x,y,z);mesh.scale.set(a,b,c);parent.add(mesh)
  return mesh
 }
 const shell=surface(128,56,(a,v)=>{
  const r=sin(v*Math.PI*.5)
  return dome(r*cos(a),r*sin(a))
 })
 root.add(new T.Mesh(shell,finish(true)))
 oval(root,0xe6bd70,0,.066,0,.936,.316,1.224)
 const lip=surface(128,12,(a,v)=>{
  const r=.995+.022*cos(tau*v)
  const pt=dome(r*cos(a),r*sin(a))
  pt.y=.079+.034*sin(tau*v)
  return pt
 })
 root.add(new T.Mesh(lip,new T.MeshStandardMaterial({color:0xe5b564,side:T.DoubleSide})))

 head.position.set(0,.183,-.83);root.add(head)
 // Continuous neck, cheeks and blunt, downturned beak.
 function profile(a:number,u:number){
  const radius=Math.max(0,sin(Math.PI*u))**.44
  const cheek=.248+.141*smooth(u,.22,.59)-.09*smooth(u,.75,1)
  const y=.12*smooth(u,.1,.62)-.055*smooth(u,.79,1)
  return new V(cos(a)*radius*cheek,y+sin(a)*radius*cheek*.87,.26-1.17*u)
 }
 head.add(new T.Mesh(surface(76,58,profile),skin))
 const mouth=Array.from({length:39},(_,j)=>{
  const a=(j-19)/19,u=.998-.246*a*a
  const point=profile(a>0?-.32:.32+Math.PI,u)
  point.x*=1.013;point.y=.011+.056*a*a;point.z-=.009
  return point
 })
 head.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(mouth),44,.009,6),new T.MeshStandardMaterial({color:0x42291a})))
 for(const side of [-1,1]){
  const eye=new T.Group()
  eye.position.set(side*.285,.164,-.557);eye.rotation.y=-side*.78
  head.add(eye);eyes.push(eye)
  oval(eye,0x99814a,0,0,0,.116,.121,.059)
  oval(eye,0x23180c,0,0,-.018,.103,.108,.068)
  oval(eye,0xcd7825,0,-.002,-.037,.084,.091,.059)
  oval(eye,new T.MeshStandardMaterial({color:0x0b1514,roughness:.15}),0,.006,-.058,.073,.082,.053)
  oval(eye,new T.MeshBasicMaterial({color:0xfff8dc}),-.027,.043,-.101,.018,.017,.01)
  oval(eye,new T.MeshBasicMaterial({color:0x8fe3ef}),.034,-.026,-.103,.007,.008,.005)
  const nose=profile(side>0?.32:Math.PI-.32,.956)
  oval(head,0x203425,nose.x,nose.y,nose.z,.023,.016,.02)
  for(const rear of [false,true]){
   const fin=new T.Group()
   root.add(fin);fins.push(fin)
   fin.position.set(side*(rear?.49:.68),rear?.042:.098,rear?.71:-.59)
   const blade=surface(36,48,(a,v)=>{
    const width=sin(Math.PI*v)**.61*(rear?.219:.325-.082*v)
    return new V(side*(rear?.41:1.27)*v,
     width*.39*sin(a)-.08*v*v+.16*v*width*cos(a),
     (rear?.73*v:-.37*v+.63*v*v*v)+width*cos(a))
   })
   fin.add(new T.Mesh(blade,skin))
  }
 }
 // Lay each crossing on the dome. A pair of cords slips off per knot.
 for(let j=0;j<3;j++){
  const tie=new T.Group()
  const shift=(j-1)*.39
  for(const side of [-1,1]){
   const end=sqrt(1-shift*shift)
   const points=Array.from({length:51},(_,k)=>{
    const u=end*sin((k/50-.5)*Math.PI)
    const pt=dome(.8*u-side*.6*shift,side*.6*u+.8*shift)
    pt.y+=.024+.009*side
    return pt
   })
   for(const sign of [-1,1]){
    const p=points[sign<0?0:50].clone()
    p.x*=1.035;p.z*=1.035;p.y=-.19
    if(sign<0)points.unshift(p);else points.push(p)
   }
   tie.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),68,.0175,7),new T.MeshBasicMaterial({color:side>0?0xcb542b:0x9f361b})))
  }
  for(let k=-1;k<=1;k++){
   const x=(k*.39-shift)/1.2,z=(k*.39+shift)/1.6
   const point=dome(x,z)
   const knot=new T.Mesh(new T.SphereGeometry(.039,9,7),new T.MeshBasicMaterial({color:0xef9451}))
   knot.position.copy(point);knot.position.y+=.029;tie.add(knot)
  }
  batch(tie);root.add(tie);ties.push(tie)
 }
 let travel=0,last=0
 return {root,animate(t:number,dt:number,freed:number,progress:number,boat:{x:number,z:number}){
  const swim=smooth(freed,0,1.75)
  const turn=smooth(freed,0,2.15)
  const yaw=-2.66+.086*sin(t*1.23)+2.05*turn
  // Follow the turn before diving so the turtle never swims backwards.
  if(!freed||freed<last){root.position.set(114,0,-161);travel=0}
  if(freed){
   const stride=dt*(.21+1.95*swim)
   root.position.x-=sin(yaw)*stride;root.position.z-=cos(yaw)*stride
   travel+=stride
  }
  last=freed
  const {x,z}=root.position
  const front=wave(x-sin(yaw),z-cos(yaw),t),back=wave(x+sin(yaw),z+cos(yaw),t)
  const right=wave(x+cos(yaw),z-sin(yaw),t),left=wave(x-cos(yaw),z+sin(yaw),t)
  const avoid=smooth(freed,0,1)*(1-smooth(Math.hypot(x-boat.x,z-boat.z),3.4,6))
  const dive=smooth(travel,1,6)
  const stroke=t*2.48+freed*1.28
  turtleWake.set(x,z,yaw,1-Math.max(dive,avoid))
  root.position.y=.015+(front+back+left+right)*.125+.5*wave(x,z,t)+.018*sin(stroke)-2.2*dive-1.72*avoid
  root.rotation.set(.45*(front-back)-.36*swim+.025*sin(stroke),yaw,.43*(right-left)+.036*sin(stroke+.7),'YXZ')
  head.rotation.set(.17+.068*sin(t*1.96)-.24*swim,.22*sin(t*1.19+.4),.07*sin(t*1.7))
  eyes.forEach(eye=>eye.scale.y=1-.94*Math.max(0,cos(t*1.64+.65))**210)
  fins.forEach((fin,i)=>{
   const side=i<2?-1:1,rear=i%2!==0
   const phase=stroke+side*.19+(rear?1.9:0)
   const lift=(rear?.18:.24+.4*swim)*sin(phase)-.02
   if(!rear&&fin.rotation.z*side>0&&lift<=0&&turtleWake.w>.5){
    const ripple=ripples.pop()!
    ripple.set(x+side*1.53*cos(yaw)-.54*sin(yaw),z-side*1.53*sin(yaw)-.54*cos(yaw),t,.32+.44*swim)
    ripples.unshift(ripple)
   }
   fin.rotation.z=side*lift
   fin.rotation.y=-side*(.12+.12*cos(phase))
   fin.rotation.x=.25*cos(phase)
  })
  ties.forEach((tie,i)=>{
   const loose=i<progress||freed>0
   tie.position.y=loose?Math.max(-1.4,tie.position.y-dt*2.6):0
   tie.position.x=(i===1?1:-1)*tie.position.y*.37
   tie.visible=tie.position.y> -1.39
  })
 }}
}
