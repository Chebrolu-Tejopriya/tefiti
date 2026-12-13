import * as T from 'three'
import {storm,time} from './ocean'

// A timber lookout on the reef. Its fan fades both along and across the beam.
export function lookout(scene:T.Scene){
 const base=new T.Group()
 base.position.set(16,0,-248)
 scene.add(base)
 const rock=new T.Mesh(new T.SphereGeometry(1,28,20),new T.MeshStandardMaterial({color:0x414358}))
 rock.scale.set(5,3.8,4);base.add(rock)
 const timber=new T.MeshStandardMaterial({color:0x69362a})
 const band=new T.MeshStandardMaterial({color:0x978579})
 const light=new T.MeshBasicMaterial({color:0xffecbc,fog:false})
 function level(y:number,h:number,lower:number,upper:number,material:T.Material){
  const m=new T.Mesh(new T.CylinderGeometry(upper,lower,h,16),material)
  m.position.y=y;base.add(m);return m
 }
 level(5.5,5,1.64,1.23,band)
 level(8.9,1.8,1.24,1.08,timber)
 level(10.8,2,1.08,1,band)
 level(11.84,.33,1.42,1.44,timber)
 level(12.45,.93,.72,.72,light)
 level(13.35,.92,1.4,.05,timber)
 for(let i=0;i<8;i++){
  const p=level(12.45,.94,.054,.054,timber)
  p.position.x=.78*Math.sin(i*Math.PI/4)
  p.position.z=.78*Math.cos(i*Math.PI/4)
 }
 const fan=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{storm},
  vertexShader:`varying vec2 v;
   void main(){
    v=uv;
    vec3 p=vec3(uv.x*61.,position.y*(.82+uv.x*6.),0.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec2 v;uniform float storm;
   void main(){
    float edge=1.-smoothstep(.04,.5,abs(v.y-.5));
    gl_FragColor=vec4(1.,.89,.63,storm*edge*pow(1.-v.x,2.)*.52);
   }`
 }))
 fan.frustumCulled=false;fan.position.y=12.5;base.add(fan)
 const halo=new T.Mesh(new T.PlaneGeometry(7,7),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{storm},
  vertexShader:`varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 v;uniform float storm;
   void main(){gl_FragColor=vec4(1.,.82,.52,storm*pow(max(0.,1.-2.*length(v-.5)),4.));}`
 }))
 halo.position.y=12.5;base.add(halo)
 return (z:number)=>{
  base.visible=z < -49 && z > -280
  fan.rotation.y=Math.PI+.65+.54*Math.sin(time.value*.91)
 }
}
