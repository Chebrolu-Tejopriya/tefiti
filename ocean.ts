import {shadeUniforms,shadeGLSL} from './shade'
import {lattice,clouds} from './clouds'
import * as T from 'three'
export const noise = `
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p){
 return noise2(p)*.55+noise2(p*2.2)*.26+noise2(p*5.1)*.13+noise2(p*12.)*.06;
}
`
export const time={value:0}, hull={value:new T.Vector4()}
const mirror=new T.PerspectiveCamera(),project=new T.Matrix4()
const target=new T.WebGLRenderTarget(640,360)
export const storm={value:0}
export const trail=Array.from({length:32},()=>new T.Vector4())
export const ripples=Array.from({length:6},()=>new T.Vector4(0,0,-20,0))
const uniforms={time,hull,storm,trail:{value:trail},ripples:{value:ripples}}
// One wave spectrum drives the rendered surface, normals and buoyancy.
// x and z frequencies, angular speed, amplitude, and offshore multiplier.
const waves=[
 [.60,.57,1.60,.14,0],[1.14,-.8,2,.072,0],[.62,2.2,2.6,.034,0],
 [.12,-.29,1.69,.78,1],[.39,-.21,2.08,.31,1],
 [-.095,.182,1.42,.91,1],[-.45,.54,2.62,.16,1],[.72,.22,2.71,.09,1],
 [.26,-.84,2.94,.078,1],[-.89,-.57,3.21,.06,1]
]
export function wave(x:number,z:number,t:number){
 const sea=.23*T.MathUtils.smoothstep(z,4,36)+T.MathUtils.smoothstep(-z,52,129)*(1-T.MathUtils.smoothstep(-z,316,396))
 let y=0
 for(const [a,b,w,h,offshore] of waves){
  const v=Math.sin(a*x+b*z+w*t)
  y+=h*(offshore?sea*(v+.285*(v*v-.5)):v)
 }
 return y
}
const spectrum=`
vec4 sampleWaves(vec2 p,float t){
 float sea=.23*smoothstep(4.,36.,p.y)+smoothstep(52.,129.,-p.y)*(1.-smoothstep(316.,396.,-p.y));
 vec3 wave=vec3(0.);
 float compression=0.;
 ${waves.map(([a,b,w,h,offshore])=>`{
  vec2 k=vec2(${a},${b});
  float phase=dot(p,k)+t*${w.toFixed(3)};
  float v=sin(phase);
  compression+=${(h*Math.hypot(a,b)).toFixed(5)}*v*${offshore?'sea':'1.'};
  wave+=${h}*${offshore?'sea*vec3(v+.285*(v*v-.5),k*cos(phase)*(1.+.57*v))':'vec3(v,k*cos(phase))'};
 }`).join('')}
 return vec4(wave,compression);
}`
export function environment(scene:T.Scene){
 const sky=new T.Mesh(new T.SphereGeometry(900,32,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{time,storm,field:{value:lattice()}},
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:noise+clouds+`
 uniform float storm;
 uniform float time;varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 float y=max(d.y,0.);
 vec3 c=mix(vec3(.87,.96,1.),vec3(.12,.78,.98),smoothstep(0.,.32,y));
 c=mix(c,vec3(.045,.36,.77),smoothstep(.18,.85,y));
 c=skyLayer(c,d,normalize(vec3(.39,.51,-1.)),time);
 float s=max(0.,dot(d,normalize(vec3(.39,.51,-1.))));
 c+=vec3(1.,.76,.37)*(.18*pow(s,14.)+.24*pow(s,145.)+.46*pow(s,1300.)+smoothstep(.99968,.99974,s));
 vec2 skyUV=d.xz/(.14+y)*1.6+vec2(.042,.019)*time;
 float billow=fb(skyUV+fb(skyUV*1.68)*1.3);
 float cloudFront=fb(skyUV*.47+vec2(.031*time,2.7));
 vec3 overcast=mix(vec3(.042,.063,.105),vec3(.26,.35,.46),smoothstep(.19,.86,billow*.67+cloudFront*.33));
 overcast=mix(vec3(.255,.334,.41),overcast,smoothstep(.0,.25,y));
 overcast+=vec3(.18,.21,.24)*pow(max(0.,dot(d,normalize(vec3(.078,.129,-1.)))),14.)*smoothstep(.34,.86,billow);
 // Beyond the starting reef the view opens towards deeper blue water.
 float offshore=smoothstep(.15,.74,d.z);
 c=mix(c,mix(vec3(.77,.96,1.),vec3(.08,.61,.76),smoothstep(0.,.24,y)),offshore*.62);
 float gold=pow(max(0.,dot(d,normalize(vec3(.48,.22,-1.)))),8.);
 c=mix(c,vec3(1.,.72,.41),.36*gold);
 overcast+=vec3(.094,.122,.174)*exp(-22.*abs(y-.13))*cloudFront;
 c=mix(c,overcast,storm);
 gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`
 }))
 sky.renderOrder=900;sky.frustumCulled=false;scene.add(sky)
 const geo=new T.PlaneGeometry(2,2,240,240)
 const v=geo.attributes.position
 for(let i=0;i<v.count;i++){
 const stretch=(a:number)=>a*(25+450*a**4)
 v.setXYZ(i,stretch(v.getX(i)),0,-stretch(v.getY(i)))
 }
 const sea=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...uniforms,...shadeUniforms,reflection:{value:target.texture},project:{value:project}},
 vertexShader:spectrum+`varying vec3 world;uniform float time;
 void main(){
 vec2 p=position.xz+cameraPosition.xz;
 float h=sampleWaves(p,time).x;
 world=vec3(p.x,h,p.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:spectrum+shadeGLSL+noise+`
 uniform float storm;
 varying vec3 world;uniform float time;uniform vec4 hull; uniform vec4 trail[32];uniform vec4 ripples[6]; uniform sampler2D reflection;uniform mat4 project;
 void main(){
 vec2 p=world.xz;
 vec3 eye=cameraPosition-world;
 float dist=length(eye);eye/=dist;
 vec4 surface=sampleWaves(p,time);
 vec2 slope=surface.yz;
 float sea=.23*smoothstep(4.,36.,p.y)+smoothstep(52.,129.,-p.y)*(1.-smoothstep(316.,396.,-p.y));
 vec2 uv=p*vec2(2.,4.)+time*.42;
 float f=fb(uv);
 slope+=(vec2(f,fb(uv+17.))-.5)*.54*(1.-smoothstep(18.,85.,dist));
 // Fade capillary detail at its pixel footprint rather than sparkle at distance.
 float span=max(length(dFdx(p)),length(dFdy(p)));
 vec2 capillary=p*vec2(9.,14.)+vec2(.36,-.72)*time+3.*slope;
 vec2 shortWave=vec2(noise2(capillary),noise2(capillary+8.34))-.5;
 slope+=shortWave*.105*(1.-smoothstep(.023,.105,span));
 // Short directional swells fade independently at their pixel footprint.
 vec2 wind=vec2(.83,.56);
 for(int i=0;i<5;i++){
  float k=7.2*exp2(float(i)*.81);
  float fade=1.-smoothstep(.72,2.8,k*span);
  float phase=k*dot(wind,p)+sqrt(9.81*k)*time+1.6*f;
  slope+=wind*fade*(.037-.004*float(i))*cos(phase);
  wind=mat2(.362,.932,-.932,.362)*wind;
 }
 vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 r=reflect(-eye,normal);
 float fres=pow(1.-max(0.,dot(eye,normal)),3.);
 float reef=fb(p*.14)+.12*sin(p.y*.09);
 float deep=smoothstep(15.,90.,-p.y)*(1.-smoothstep(375.,440.,-p.y));
 vec3 c=mix(vec3(.008,.22,.52),vec3(.035,.91,.82),smoothstep(.15,.82,reef));
 c=mix(c,vec3(.015,.16,.46),deep*.84);
 float cloud=fb(p*.063+time*.014);
 float daylight=canopyLight(world);
 c*=(.68+.43*smoothstep(.23,.68,cloud))*mix(vec3(.51,.66,.81),vec3(1.08),daylight);
 c+=world.y*.21;
 vec4 rp=project*vec4(world.x,0.,world.z,1.);
 vec2 st=rp.xy/rp.w*.5+.5;
 vec2 shift=slope*vec2(.066,.135)*min(1.,18./dist);
 vec3 reflected=pow(texture2D(reflection,clamp(st+shift,.002,.998)).rgb,vec3(.4545));
 float strength=.16+.72*fres;
 c=mix(c,reflected,strength);
 float lace=abs(fb(p*1.52+f*.17+time*.19)-.5);
 c+=vec3(.14,.21,.13)*(1.-smoothstep(.0,.042,lace))*(1.-deep)*max(0.,eye.y)*.84;
 c+=vec3(.04,.12,.1)*smoothstep(.05,.26,world.y);
 float sun=max(0.,dot(r,normalize(vec3(.39,.51,-1.))));
 c+=(.12+.88*daylight)*vec3(1.,.91,.72)*(1.38*pow(sun,810.)+.135*pow(sun,56.));
 c+=smoothstep(.76,.85,f)*.16;
 c+=vec3(.016,.094,.095)*sea*smoothstep(.08,.75,world.y);
 vec3 rough=mix(vec3(.016,.052,.074),vec3(.055,.207,.239),smoothstep(-1.,1.7,world.y));
 rough+=vec3(.04,.075,.09)*smoothstep(.12,.46,-slope.y);
 rough=mix(rough,reflected,.145+.73*fres);
 rough+=vec3(.36,.51,.61)*pow(max(0.,dot(r,normalize(vec3(.078,.129,-1.)))),86.)*.36;
 float offshore=smoothstep(.15,.74,-eye.z)*smoothstep(-15.,3.,p.y);
 vec3 blue=mix(vec3(.018,.14,.4),vec3(.035,.48,.79),clamp(.38+world.y*.7-slope.y*1.16,0.,1.));
 blue+=vec3(.21,.36,.41)*pow(fres,2.);
 c=mix(c,blue,offshore*.57);
 float transmission=smoothstep(-.09,.36,surface.w)*smoothstep(.04,.62,eye.y);
 c+=vec3(.01,.14,.10)*transmission*(1.-fres);
 c=mix(c,reflected,.30*fres);
 c=mix(c,rough,storm);
 vec2 d=p-hull.xy;
 vec2 b=vec2(dot(d,vec2(cos(hull.z),sin(hull.z))),dot(d,vec2(-sin(hull.z),cos(hull.z))));
 vec2 shadow=b*vec2(.95,.36),side=(b+vec2(1.85,0.))*vec2(2.25,.51);
 c*=1.-.56*exp(-dot(shadow,shadow))-.36*exp(-dot(side,side));
 float speed=smoothstep(.2,6.,hull.w);
 // Reconstruct the actual path instead of rotating old foam with the rudder.
 float offset=p.y+floor(-hull.y);
 int idx=int(clamp(floor(offset),0.,30.));
 vec4 track=mix(trail[idx],trail[idx+1],fract(offset));
 float blend=smoothstep(1.,3.8,d.y);
 float age=mix(max(0.,b.y+1.65)/max(1.,hull.w),time-track.z+1.65/max(track.w,1.),blend);
 float crossTrack=mix(b.x,(p.x-track.x)*cos(track.y),blend);
 float distanceBack=mix(b.y,d.y/max(.65,cos(track.y)),blend);
 float flow=mix(speed,smoothstep(.2,6.,track.w),blend)*(1.-smoothstep(26.,31.,offset));
 vec2 churn=p*vec2(3.2,2.6)+vec2(sin(time*.8),time*.37);
 float cells=fb(churn+vec2(f,reef)*1.3);
 float bubbles=noise2(churn*4.1+time*.27);
 float froth=cells*.68+f*.18+.14*bubbles;
 float crest=smoothstep(.29,.63,surface.w+.23*(froth-.5));
 float scatter=smoothstep(.1,.53,surface.w)*smoothstep(-.25,.46,-slope.y);
 c+=vec3(.018,.109,.126)*scatter*(1.-.46*storm);
 c=mix(c,mix(vec3(.8,.91,.95),vec3(.48,.63,.71),storm),crest*(.12+.74*smoothstep(.32,.69,froth)));
 float wavelet=sin(4.*b.y+time*3.1)*.072;
 float w=abs(crossTrack)-(.52+.31*distanceBack+wavelet);
 float distortion=(cells-.5)*(.53+age*1.15);
 float ridge=abs(w+distortion);
 float mask=(1.-smoothstep(.015,.34+age*.53,ridge));
 mask*=smoothstep(-2.42,-.6,b.y)*(1.-smoothstep(.14,2.65,age));
 float outrigger=abs(crossTrack+1.85+distortion*.59);
 float sideTrail=(1.-smoothstep(.03,.35+age*.45,outrigger))*smoothstep(-1.96,-.68,b.y)*(1.-smoothstep(.2,1.95,age));
 float wash=(1.-smoothstep(.2,1.24+age*.82,abs(crossTrack+distortion)))*smoothstep(1.45,3.15,b.y)*(1.-smoothstep(.34,2.88,age));
 float coverage=clamp(1.18*mask+.67*sideTrail+.58*wash,0.,1.)*flow;
 float laceFoam=smoothstep(.37,.66,froth+.115*coverage);
 float filaments=1.-smoothstep(.015,.125,abs(cells-.52+.14*(bubbles-.5)));
 coverage*=.53+.47*filaments;
 c=mix(c,mix(vec3(.47,.82,.86),vec3(.21,.34,.41),storm),coverage*.61);
 c=mix(c,mix(vec3(.98,.98,.94),vec3(.61,.72,.79),storm),coverage*(.18+.82*laceFoam));
 if(dot(d,d)<324.){
  float sprayFoam=0.;
  for(int i=0;i<6;i++){
   vec4 splash=ripples[i];
   float seconds=time-splash.z;
   if(seconds<1.22){
    float radius=length(p-splash.xy)+.12*(cells-.5);
    float ring=radius-seconds*1.19;
    float front=1.-smoothstep(.015,.16,abs(ring));
    float eddy=1.-smoothstep(.03,.26+.33*seconds,radius);
    sprayFoam+=splash.w*(front*.63+eddy)*exp(-seconds*2.35);
   }
  }
  c=mix(c,mix(vec3(.94,1.,1.),vec3(.56,.72,.77),storm),clamp(sprayFoam,0.,1.)*(.45+.55*laceFoam));
 }
 // Waterfall impact pool, oriented along the base of the cascade.
 vec2 pool=p-vec2(9.08,-38.52);
 if(dot(pool,pool)<64.){
  vec2 at=vec2(dot(pool,vec2(.343,.939)),dot(pool,vec2(-.939,.343)));
  float reach=length(at*vec2(.64,1.));
  float spread=reach+.53*(cells-.5);
  float plume=1.-smoothstep(.6,2.65,spread);
  float arcs=.5+.5*sin(11.*spread-6.8*time+1.4*f);
  float fringe=arcs*arcs*(1.-smoothstep(1.5,4.5,spread));
  c=mix(c,vec3(.8,.97,.98),clamp(plume*(.33+.76*laceFoam)+fringe*.51,0.,1.));
 }
 float lantern=length((b-vec2(.31,1.82)+slope*.62)*vec2(1.6,.77));
 c+=vec3(.79,.36,.083)*exp(-lantern*2.)*(.48+froth);
 c=mix(c,vec3(.64,.87,.98),smoothstep(50.,215.,dist));
 c+=vec3(.065,.042,.018)*pow(sun,6.)*(1.-storm);
 c=mix(c,vec3(.23,.31,.4),storm*smoothstep(13.,112.,dist));
 float beam=abs(b.x-.4+slope.x*.63);
 c+=storm*vec3(.72,.29,.064)*exp(-beam*5.)*smoothstep(1.6,2.5,b.y)*exp(-abs(b.y-2.5)*.79)*smoothstep(.34,.63,froth);
 float haze=smoothstep(42.,245.,dist)*(1.-storm);
 c=mix(c,vec3(.83,.945,.99),haze);
 vec3 linearSea=pow(max(c,vec3(0.)),vec3(2.2));
 float flash=pow(sun,1250.)*(1.-smoothstep(.09,.43,span));
 linearSea+=vec3(3.4,2.7,1.72)*flash*daylight*(1.-storm);
 gl_FragColor=vec4(linearSea,1.);
 #include <colorspace_fragment>
 }`
 }))
 sea.frustumCulled=false; scene.add(sea)
 const direction=new T.Vector3()
 return (renderer:T.WebGLRenderer,camera:T.PerspectiveCamera)=>{
  mirror.copy(camera)
  const {width,height}=renderer.domElement
  const ratio=Math.min(.75,1280/Math.max(width,height))
  target.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)))
  mirror.position.y*=-1
  camera.getWorldDirection(direction)
  direction.y*=-1
  mirror.lookAt(direction.add(mirror.position))
  mirror.updateMatrixWorld()
  project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  sea.visible=false
  renderer.setRenderTarget(target)
  renderer.render(scene,mirror)
  renderer.setRenderTarget(null)
  sea.visible=true
 }
}
