import {hangingGarden} from './art'
import {weather} from './light'
import * as T from 'three'
import {time,noise,storm} from './ocean'
export function cascade(){
 const group=new T.Group()
 group.position.set(10.4,0,-39);group.rotation.y=-1.22
 for(let i=0;i<12;i++){
  const rock=new T.Mesh(new T.SphereGeometry(1,36,26),new T.MeshLambertMaterial({color:i%2?0x634f56:0x725966}))
  const x=(i-5.5)*1.18
  rock.scale.set(2.2,9-Math.abs(x)*.37,2.8)
  rock.position.set(x,4,-3.55+Math.abs(x)*.31)
  group.add(weather(rock))
 }
 group.add(hangingGarden())
 const g=new T.PlaneGeometry(1,1,60,44)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),v=1-uv.getY(i)
  position.setXYZ(i,(u-.5)*(4.6+1.7*v*v),13.35*(1-v*v),-2.3+3.7*v+Math.sin(49*u)*.13)
 }
 group.add(new T.Mesh(g,new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time,storm},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:noise+`varying vec2 v;uniform float time,storm;
   void main(){
    // The mesh uses y = height * (1 - t²), so UV distance follows fall time.
    float fall=1.-v.y;
    float tick=fall-time*.62;
    float u=v.x+.012*sin(fall*7.+time*1.3)+.034*fall*noise2(vec2(tick*6.,v.x*9.));
    float volume=fb(vec2(u*9.,tick*.68));
    float ribbons=fb(vec2(u*98.,tick*6.));
    float veil=fb(vec2(u*24.+volume,tick*9.));
    float density=.61*volume+.39*ribbons+.095*sin(39.*u+1.9*volume);
    float edge=smoothstep(.0,.12,min(u,1.-u)+.2*(veil-.55));
    float opacity=edge*(.12+.81*smoothstep(.31,.68,density+.047*fall));
    float scatter=smoothstep(.24,.76,density+.45*(veil-.5)+fall*fall*.085);
    vec3 c=mix(vec3(.075,.31,.4),vec3(.79,.91,.95),scatter);
    c+=vec3(.31,.25,.17)*smoothstep(.61,.84,ribbons)*fall;
    gl_FragColor=vec4(c*mix(vec3(1.),vec3(.27,.38,.47),storm),opacity);
    #include <colorspace_fragment>
   }`
 })))
 // Separate rivulets detach from the lip and spread as they accelerate.
 const veil=new T.PlaneGeometry(1,1,80,36)
 const vp=veil.attributes.position,st=veil.attributes.uv
 for(let i=0;i<vp.count;i++){
  const u=st.getX(i),v=1-st.getY(i)
  vp.setXYZ(i,(u-.5)*(5.85+v*2.4),13.28*(1-v*v),-2.19+4.35*v+.25*Math.sin(22*u)*v)
 }
 group.add(new T.Mesh(veil,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time,storm},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:noise+`uniform float time,storm;varying vec2 v;void main(){
   float t=1.-v.y;
   float u=v.x+.015*sin(17.*t+v.x*8.-time*2.)*t;
   float jet=fb(vec2(u*44.,t*1.6));
   float drop=fb(vec2(195.*u,42.*(t-time*.68)));
   float edge=smoothstep(.0,.12,min(u,1.-u));
   gl_FragColor=vec4(mix(vec3(1.,.99,.95),vec3(.31,.47,.65),storm),edge*smoothstep(.49,.78,jet+.38*(drop-.45))*.79);
  }`
 })))
 const spray=new T.BufferGeometry()
 const points=[]
 for(let i=0;i<260;i++)points.push(Math.random()*8-4,Math.random(),Math.random()*3)
 spray.setAttribute('position',new T.Float32BufferAttribute(points,3))
 group.add(new T.Points(spray,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time},
  vertexShader:`uniform float time;varying float a;void main(){
   float k=fract(position.y+.56*time);
   vec4 p=modelViewMatrix*vec4(position.x*(.74+.4*k),k*(2.6+sin(position.x)),1.+position.z*k*1.55,1.);
   gl_Position=projectionMatrix*p;gl_PointSize=680.*(.55+k)/max(1.,-p.z);a=1.-k;
  }`,
  fragmentShader:`varying float a;void main(){
   gl_FragColor=vec4(.9,1.,1.,a*.21*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
  }`
 })))
 return group
}
