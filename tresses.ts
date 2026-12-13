import * as T from 'three'
import {storm} from './ocean'
import {surface} from './sculpt'

const pi=Math.PI
export function flowingHair(head:T.Group){
 const uniforms={clock:{value:0},turn:{value:0},storm}
 // Each curl is a swept, flattened section. Neighbouring strands share
 // the same large wave, with independent fine bends and uneven tips.
 const positions:number[]=[],colors:number[]=[],indices:number[]=[]
 const steps=46
 let seed=7103
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function curl(a:number,layer:number,fine:boolean){
  const phase=rand()*pi*2
  const len=.66+.22*rand()+.05*Math.cos(a)-(fine?.25*rand():0)
  const randDepth=fine?rand():0
  const radius=fine?.0012+rand()*.002:.026+rand()*.017
  const sides=fine?4:10
  const offset=positions.length/3
  const tint=rand()*.24
  for(let j=0;j<=steps;j++){
   const u=j/steps
   const k=T.MathUtils.smootherstep(u,0,.28)
   const w=Math.sin(1.9*u),angle=a+.086*Math.sin(14*u+phase)
   const wave=Math.sin(14*u+a*3)*.029+.021*Math.sin(24*u+phase)+.009*Math.sin(47*u+phase)
   const width=(.067+.052*layer)*(1-k)+(.168+.05*layer+w*.085)*k
   const x=Math.sin(angle)*width+wave*(.19+w)+.078*u+(fine?.145*w*Math.sin(phase):0)
   const y=.205-u*len-.028*layer+.022*Math.sin(17*u+phase)*w
   const z=-.002-.087*layer-Math.cos(angle)*(.074+.081*k)-.23*w+.9*wave*w-(fine?.28*w*randDepth:0)
   const r=radius*(.025+.975*T.MathUtils.smootherstep(u,0,.18))*(1-.998*T.MathUtils.smootherstep(u,.69,1))
   for(let i=0;i<sides;i++){
    const b=2*pi*i/sides
    positions.push(x+Math.cos(b)*r,y+.17*r*Math.cos(b+phase),z+.85*r*Math.sin(b))
    colors.push(u,(i/sides)+phase,tint)
    if(j){
     const v=offset+j*sides+i,n=offset+j*sides+(i+1)%sides
     indices.push(v,n,v-sides,n,n-sides,v-sides)
    }
   }
  }
 }
 for(let i=0;i<128;i++)curl(((i%32)/31-.5)*pi*.99,Math.floor(i/32)/3,false)
 for(let i=0;i<180;i++)curl((rand()-.5)*pi*1.07,rand()*1.45,true)
 // Sweep wisps from the part at the brow over each temple, then back into the
 // loose hair. The low wind weights keep the roots attached as the tips move.
 for(const s of [-1,1])for(let i=0;i<62;i++){
  const f=rand(),q=rand(),a=rand()*pi*2
  const start=.015+s*(.003+q*.055)
  const r=i<22?.008+f*.012:.001+f*.002
  const path=new T.CatmullRomCurve3([
   new T.Vector3(start,.154+q*.027,.119-q*.037),
   new T.Vector3(s*.073,.168+f*.05,.091-q*.079),
   new T.Vector3(s*(.145+.038*f),.123+.043*f,.047-q*.057),
   new T.Vector3(s*(.161+.045*f),.028+.02*q,.038-.092*q),
   new T.Vector3(s*(.17+.048*f),-.072,.014-.115*q),
   new T.Vector3(s*(.19+.052*f),-.17,-.11-.06*q),
   new T.Vector3(s*(.205+.06*f),-.27-.11*q,-.18-.1*q)
  ])
  const tube=new T.TubeGeometry(path,30,r,5)
  const base=positions.length/3,attr=tube.attributes.position
  for(let j=0;j<=30;j++){
   const u=j/30,center=path.getPointAt(u)
   const taper=.025+.975*Math.sin(u*pi)**.68
   for(let k=0;k<=5;k++){
    const v=new T.Vector3().fromBufferAttribute(attr,j*6+k).lerp(center,1-taper)
    v.x+=.012*u*Math.sin(27*u+a)
    v.z+=.018*u*Math.cos(19*u+a)
    positions.push(v.x,v.y,v.z)
    colors.push(u*u*.43,k/5+a,.15+q*.25)
   }
  }
  for(const id of tube.index!.array)indices.push(base+id)
  tube.dispose()
 }
 const waves=new T.BufferGeometry()
 waves.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 waves.setAttribute('fiber',new T.Float32BufferAttribute(colors,3))
 waves.setIndex(indices);waves.computeVertexNormals()
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms,
  vertexShader:`
   uniform float clock,turn,storm;
   attribute vec3 fiber;
   varying vec3 grain,N,eye;
   void main(){
    float u=fiber.x;
    float ripple=sin(clock*2.55-u*7.+position.x*5.);
    vec3 p=position;
    p.x+=u*u*(.08+.1*ripple+.105*turn);
    p.y+=u*u*(.12+.14*storm+.064*sin(clock*2.55-u*7.));
    p.z-=u*(.073+.057*ripple+.15*storm);
    grain=fiber;
    N=normalMatrix*normal;
    vec4 view=modelViewMatrix*vec4(p,1.);
    eye=-view.xyz;
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
   varying vec3 grain,N,eye;
   uniform float storm;
   void main(){
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    float silk=.5+.5*sin(136.*grain.y+1.5*sin(11.*grain.x)+grain.z*30.);
    float light=clamp(.58+.31*n.y+.2*n.x+.07*sin(17.*grain.x),0.,1.);
    float shine=pow(max(0.,dot(n,normalize(vec3(.42,.66,.78)))),5.);
    float edge=pow(1.-abs(dot(n,normalize(eye))),3.);
    vec3 c=vec3(.106,.063,.078)*(.69+grain.z+light*.46);
    c+=vec3(.19,.117,.086)*(shine*.82+edge*.69)*(.36+.64*silk);
    c+=vec3(.045,.029,.021)*silk*light;
    gl_FragColor=vec4(c*mix(vec3(1.),vec3(.67,.78,1.),storm),1.);
   }`
 })
 head.add(new T.Mesh(waves,material))
 // The crown follows a slight off-centre part, curving around both temples.
 const cap=surface(120,52,(a,v)=>{
  const b=.003+(1-v)*(1.82-.94*Math.cos(a)+.028*Math.cos(6*a+.6)+.009*Math.sin(39*a)+.004*Math.sin(83*a))
  const r=.183+.003*Math.cos(32*a+3*v)+.002*Math.sin(a*55-v*6)
  return new T.Vector3(r*Math.sin(b)*Math.sin(a),.012+.223*Math.cos(b),-.02+.214*Math.sin(b)*Math.cos(a))
 })
 const fibers=[]
 for(let j=0;j<=52;j++)for(let i=0;i<120;i++)fibers.push(0,i*.093+j*.002,.13)
 cap.setAttribute('fiber',new T.Float32BufferAttribute(fibers,3))
 head.add(new T.Mesh(cap,material))
 return (t:number,steer:number)=>{uniforms.clock.value=t;uniforms.turn.value=steer}
}
