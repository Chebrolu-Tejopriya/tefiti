import * as T from 'three'
import {wave} from './ocean'

export const duration=15
const ease=T.MathUtils.smootherstep
const gate=20.25
const point=new T.Vector3()
const focusPoint=new T.Vector3()

// Four cuts, in metres relative to the canoe. The close camera rides with
// the deck. Wider shots follow heave only and keep a stable horizon.
export function compose(t:number,boat:T.Group,camera:T.PerspectiveCamera,eye:T.Vector3,aim:T.Vector3,clock:number){
 const phone=camera.aspect<.8
 let lens:number
 if(t<3.5){
  const a=ease(t,0,3.5)
  eye.set(-4.6-a*1.6,1.14+a*1.53,7.6+2*a)
  aim.set(-.5,2.13,-.7)
  lens=18.5+3*a
 }else if(t<7){
  const a=(t-3.5)/3.5
  eye.set(-6.35,1.12+.56*a,1.1-4.6*a)
  aim.set(-.55,1.52,.16)
  lens=24+a*4
 }else if(t<12){
  const a=ease(t,7,12)
  eye.set(-2.87+.83*a,2.28+.32*a,-1.54+.27*a).applyQuaternion(boat.quaternion)
  aim.set(-.79,2.385+.145*a,.47).applyQuaternion(boat.quaternion)
  lens=44+5*a
 }else{
  const a=ease(t,12,duration)
  eye.set(-5.4-4*a,3.3+4.8*a,8.6+5*a)
  aim.set(-.3,2.1+2.1*a,-2.8-6*a)
  lens=23-3*a
 }
 eye.add(boat.position)
 aim.add(boat.position)
 eye.y=Math.max(eye.y,wave(eye.x,eye.z,clock)+.55)
 const fit=Math.min(1,camera.aspect/(t>=7&&t<12?.78:1.15))
 camera.fov=T.MathUtils.radToDeg(2*Math.atan(gate/(2*lens*Math.max(phone?.41:.7,fit))))
 camera.updateProjectionMatrix()
 return lens
}

// Resolve linear scene colour and depth once. Reject foreground samples
// when gathering background blur to protect the lashes, hair and rigging.
export function cinema(renderer:T.WebGLRenderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const frame=new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,
  depthTexture:new T.DepthTexture(1,1),samples:hdr?2:0
 })
 const uniforms={image:{value:frame.texture},depthMap:{value:frame.depthTexture},
  resolveWidth:{value:0},pixel:{value:new T.Vector2()},clip:{value:new T.Vector2()},focus:{value:1},aperture:{value:1}}
 const scene=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
  uniform sampler2D image,depthMap;
  uniform vec2 pixel,clip;
  uniform float focus,aperture,resolveWidth;
  varying vec2 st;
  float metres(vec2 p){
   float z=textureLod(depthMap,p,0.).r;
   return clip.x*clip.y/mix(clip.y,clip.x,z);
  }
  void main(){
   float dist=metres(st);
   float radius=min(7.,aperture*abs(1./focus-1./dist));
   vec3 c=texture2D(image,st).rgb;
   // Integrate the supersampled footprint, including fine flyaways against
   // the distant sky. A single bilinear sample skips some of those strands.
   if(resolveWidth>0.){
    vec2 d=pixel*resolveWidth;
    vec2 e=vec2(d.x,-d.y);
    c=.25*(texture2D(image,st+d).rgb+texture2D(image,st-d).rgb+
           texture2D(image,st+e).rgb+texture2D(image,st-e).rgb);
   }
   float total=1.;
   vec2 dir=vec2(1.,0.);
   if(radius>.45)for(int i=0;i<14;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 sampleUV=st+pixel*dir*sqrt((float(i)+.5)/14.)*radius;
    float d=metres(sampleUV);
    float weight=smoothstep(.63,.97,d/dist);
    vec3 light=textureLod(image,sampleUV,0.).rgb;
    float w=weight*(1.+min(1.,max(light.r,light.g)-.6)*.42);
    total+=w;c+=light*w;
   }
   c/=total;
   vec3 glow=vec3(0.);
   for(int j=0;j<10;j++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    glow+=max(vec3(0.),texture2D(image,st+dir*pixel*(2.+float(j)*1.5)).rgb-.86);
   }
   c+=min(glow,vec3(9.))*.024;
   c*=vec3(1.075,1.02,.975)*(1.04-.36*dot(st-.5,st-.5));
   c+=vec3(.002,.005,.01)*exp(-c*6.);
   vec3 over=max(c-.68,0.);
   c=min(c,.68)+over/(1.+over*2.92);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 quad.frustumCulled=false;scene.add(quad)
 return (world:T.Scene,camera:T.PerspectiveCamera,head:T.Group,mm:number)=>{
  const {width,height}=renderer.domElement
  // Resolve subpixel flyaways against the sky in the portrait shot.
  const scale=Math.min(mm>=35?1.5:1,Math.sqrt(2200000/(width*height)))
  frame.setSize(Math.round(width*scale),Math.round(height*scale))
  uniforms.resolveWidth.value=scale>1?scale*.275:0
  uniforms.pixel.value.set(1/frame.width,1/frame.height)
  uniforms.clip.value.set(camera.near,camera.far)
  camera.updateMatrixWorld()
  head.updateWorldMatrix(true,false)
  let depth=Infinity
  for(const side of [-1,1]){
   point.set(.074*side,0,.15).applyMatrix4(head.matrixWorld)
   focusPoint.copy(point).applyMatrix4(camera.matrixWorldInverse)
   if(focusPoint.z<0)depth=Math.min(depth,-focusPoint.z)
  }
  if(Number.isFinite(depth))uniforms.focus.value=depth
  uniforms.aperture.value=mm*mm*frame.height/(2000*gate*1.95)
  renderer.setRenderTarget(frame)
  renderer.render(world,camera)
  renderer.setRenderTarget(null)
  renderer.render(scene,screen)
 }
}
