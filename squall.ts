import * as T from 'three'
import {storm,time} from './ocean'

export function weatherFront(scene:T.Scene,sun:T.DirectionalLight,bounce:T.DirectionalLight){
 const fog=scene.fog as T.FogExp2
 const horizon=fog.color.clone(),slate=new T.Color(0x354962)
 const day=sun.color.clone(),moon=new T.Color(0xa3d5ff)
 const fill=bounce.color.clone(),blue=new T.Color(0x789bc8)
 const geometry=new T.BufferGeometry()
 const drops=[]
 for(let i=0;i<2100;i++){
  const x=Math.random()*36-18,y=Math.random()*19,z=Math.random()*32-32
  drops.push(x,y,z,x,y,z)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(drops,3))
 const rain=new T.LineSegments(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{storm,time},
  vertexShader:`
   uniform float time,storm;
   varying float opacity;
   void main(){
    float end=mod(float(gl_VertexID),2.);
    vec3 p=position;
    p.y=mod(p.y-time*(12.+fract(p.z)*4.),19.)-6.+.39*end;
    p.x+=.29*p.y;
    p.z+=.12*p.y;
    opacity=storm*(.026+.13*fract(position.x))*(1.-.81*end)*smoothstep(0.,4.,-p.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
   }`,
  fragmentShader:`varying float opacity;
   void main(){gl_FragColor=vec4(.76,.88,1.,opacity);}`
 }))
 rain.frustumCulled=false;rain.layers.set(1);scene.add(rain)
 return (z:number)=>{
  const ease=T.MathUtils.smootherstep
  const w=storm.value=ease(-z,45,123)*(1-ease(-z,287,383))
  rain.visible=w>.02
  // A slow break in the cloud cover brightens the seaward slopes.
  const breakInCloud=Math.pow(.5+.5*Math.cos(time.value*.74+.8),7)*w
  fog.color.copy(horizon).lerp(slate,w)
  fog.density=.006+.012*w
  sun.color.copy(day).lerp(moon,w);sun.intensity=3.2-1.82*w+.74*breakInCloud
  bounce.color.copy(fill).lerp(blue,w);bounce.intensity=1.14-.56*w+.34*breakInCloud
 }
}
