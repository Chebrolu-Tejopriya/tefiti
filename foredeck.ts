import * as T from 'three'
import {time,storm,night} from './ocean'

const V=T.Vector3
// Close-range joinery for the helm camera. Distances are in hull-local metres.
export function foredeck(){
 const root=new T.Group()
 const pigment=(color:number)=>{
  const m=new T.MeshStandardMaterial({color,roughness:.51,side:T.DoubleSide})
  m.emissive.setHex(color);m.emissiveIntensity=.14
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 grainPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPos=position;')
   s.fragmentShader='varying vec3 grainPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=grainPos;
    float q=atan(p.z,p.x)+.024*sin(8.*p.y)+.01*sin(22.*p.y);
    float fiber=sin(44.*q+1.8*sin(13.*q))*.105+sin(q*153.+.8*sin(p.y*16.))*.075;
    diffuseColor.rgb*=.94+fiber*1.44+.24*cos(q*7.+.23*p.y);
    diffuseColor.rgb*=.98+.075*sin(331.*q+sin(p.y*39.+q*7.));
   `)
  }
  return m
 }
 const teak=pigment(0xaf5221),cedar=pigment(0x7e361d),rim=pigment(0xe79947)
 const rope=new T.MeshStandardMaterial({color:0xe9b26a,roughness:.9})
 const twine=new T.MeshStandardMaterial({color:0x8a502c})
 function pole(a:T.Vector3,b:T.Vector3,r:number,mat:T.Material,end=r){
  const axis=b.clone().sub(a)
  const m=new T.Mesh(new T.CylinderGeometry(end,r,axis.length(),28,8),mat)
  m.position.lerpVectors(a,b,.5)
  m.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize())
  root.add(m);return m
 }
 function wrap(a:T.Vector3,b:T.Vector3,r:number,n=9){
  const axis=b.clone().sub(a).normalize(),u=new V().crossVectors(axis,new V(.1,.8,.3)).normalize(),v=new V().crossVectors(axis,u)
  const path=Array.from({length:24*n+1},(_,i)=>{
   const angle=Math.PI*i/12
   return a.clone().lerp(b,i/(24*n)).addScaledVector(u,r*Math.cos(angle)).addScaledVector(v,r*Math.sin(angle))
  })
  const core=new T.CatmullRomCurve3(path)
  const mesh=new T.Mesh(new T.TubeGeometry(core,n*32,.012,9),rope)
  root.add(mesh)
  const seizing=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>p.clone().addScaledVector(axis,.011))),n*26,.004,6),twine)
  root.add(seizing)
 }
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{storm,night},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float storm,night;varying vec3 v;
  void main(){
   vec2 p=v.xy*vec2(23.,17.);
   float h=fract(sin(dot(floor(p),vec2(49.7,25.34)))*2313.7);
   vec2 f=fract(p);
   if(mod(floor(p.x)+floor(p.y),2.)>.5)f=f.yx;
   float edge=smoothstep(.0,.075,min(f.x,1.-f.x));
   vec3 c=mix(vec3(.32,.115,.043),vec3(.98,.59,.25),h*.62+.32);
   c*=edge*(.68+.32*sin(3.14*f.y))*(.88+.12*sin(f.x*39.))+.09;
   c*=.48+.52*smoothstep(.0,.32,abs(v.y-.83));
   c*=.47+.53*smoothstep(-.05,.19,abs(v.x+.45*v.y-.12));
   c*=mix(vec3(1.),vec3(.2,.28,.47),max(storm,night));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 })
 const deck=new T.Mesh(new T.PlaneGeometry(1.66,1.7),mat)
 deck.rotation.x=-Math.PI/2;deck.position.set(0,.69,-.54);root.add(deck)
 for(const side of [-1,1]){
  const a=new V(side*.89,.69,.21),b=new V(side*.74,.74,-1.37)
  pole(a,b,.091,cedar,.077)
  pole(b,new V(side*.058,1.08,-3.83),.069,teak,.036)
  pole(new V(side*.21,.67,-1.36),new V(side*.04,1.08,-3.85),.09,rim,.03)
  const at=(t:number)=>a.clone().lerp(b,t)
  wrap(at(.47),at(.56),.092,7)
  wrap(at(.83),at(.93),.087,7)
 }
 const planks=[0xb56632,0x994825,0xdb8741,0xb55e2a].map(color=>new T.MeshStandardMaterial({color,roughness:.62}))
 for(let i=0;i<17;i++){
  const t=(i+.5)/17
  const plank=new T.Mesh(new T.BoxGeometry(1.48-1.364*t,.074,.144),planks[i%4])
  plank.position.set(0,.713+.34*t,-1.37-2.46*t)
  plank.rotation.x=.137
  root.add(plank)
 }
 const stem=new V(0,.81,-1.49),prow=new V(0,1.18,-3.87)
 pole(stem,prow,.055,teak,.032)
 for(const u of [.07,.56,.89])wrap(stem.clone().lerp(prow,u),stem.clone().lerp(prow,u+.045),.061-.022*u,5)
 pole(new V(-.99,.74,-.86),new V(-.985,1.,-.87),.074,teak)
 wrap(new V(-.99,.84,-.86),new V(-.99,.967,-.86),.087,6)
 pole(new V(-1.27,.78,-1.41),new V(1.7,.78,-1.41),.073,teak)
 for(const x of [-.78,-.22,.22,.78,1.45])wrap(new V(x-.087,.78,-1.41),new V(x+.087,.78,-1.41),.081,8)
 pole(new V(1.53,.33,-.6),new V(1.56,.57,-3.48),.15,rim,.065)
 pole(new V(1.5,.55,-1.41),new V(1.5,.94,-1.41),.072,cedar)
 pole(new V(-1.08,.69,-.46),new V(-.72,1.44,-1.8),.068,cedar,.077)
 const handle=new T.Mesh(new T.SphereGeometry(.079,20,16),cedar)
 handle.position.set(-.72,1.44,-1.8);root.add(handle)
 wrap(new V(-.872,1.123,-1.233),new V(-.825,1.221,-1.409),.082,9)
 const foot=new V(1.39,1.53,-1.62),tip=new V(-.45,4.37,-1.96)
 pole(foot,tip,.046,teak)
 pole(foot,new V(.86,.79,-1.4),.022,rope)
 pole(foot,new V(1.49,.8,-1.4),.018,rope)
 for(const t of [.02,.26,.49,.73])wrap(foot.clone().lerp(tip,t),foot.clone().lerp(tip,t+.032),.052,5)
 const cloth=new T.PlaneGeometry(1,1,42,36)
 const {position,uv}=cloth.attributes
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),v=uv.getY(i),p=foot.clone().lerp(tip,v)
  position.setXYZ(i,p.x+u*3.3,p.y+u*1.6,p.z-.26*Math.sin(Math.PI*u))
 }
 const textile=new T.ShaderMaterial({
  uniforms:{time,storm,night},side:T.DoubleSide,
  vertexShader:`uniform float time;varying vec2 st;
  void main(){st=uv;vec3 q=position;q.z+=uv.x*.063*sin(time*2.+uv.y*10.);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader:`varying vec2 st;uniform float storm,night;
  void main(){
   vec2 p=st*vec2(3.3,3.52);
   float r=length(p-vec2(.11,.44));
   float ink=smoothstep(.32,.37,fract(r*5.))*(1.-smoothstep(.75,.8,fract(r*5.)))*(1.-smoothstep(.71,.72,r));
   vec3 c=mix(vec3(1.,.46,.088),vec3(.48,.061,.015),ink);
   vec2 fiber=sin(p*vec2(698.,420.));
   c*=.83+.12*fiber.x+.09*fiber.y+.08*fiber.x*fiber.y;
   c*=.65+.35*smoothstep(0.,.09,p.x);
   c*=.91+.15*sin(p.y*6.+p.x*3.)+.053*sin(p.y*45.+sin(p.x*5.));
   c+=vec3(.4,.14,.036)*exp(-3.*length(p-vec2(.09,.14)));
   c*=.77+.23*smoothstep(.0,.042,fract(p.y*4.));
   c*=mix(vec3(1.),vec3(.16,.22,.41),max(storm,night));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 })
 root.add(new T.Mesh(cloth,textile))
 root.visible=false
 return root
}
