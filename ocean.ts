import {shores} from './helm'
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
export const storm={value:0},night={value:0}
export const trail=Array.from({length:32},()=>new T.Vector4())
export const turtleWake=new T.Vector4(0,0,0,0)
export const ripples=Array.from({length:6},()=>new T.Vector4(0,0,-20,0))
// xy = locked strike, z = physical radius, w = warning phase
export const dangerZone={value:new T.Vector4(0,0,0,0)}
export const fireSource={value:new T.Vector4(0,0,0,0)}
export const vortex={value:new T.Vector3()}
export const blockade=Array.from({length:3},()=>new T.Vector4(0,0,0,0))
const uniforms={time,hull,vortex,fireSource,dangerZone,turtleWake:{value:turtleWake},blockade:{value:blockade},storm,night,trail:{value:trail},ripples:{value:ripples}}
// One wave spectrum drives the rendered surface, normals and buoyancy.
// x and z frequencies, angular speed, amplitude, and offshore multiplier.
const waves=[
 [.60,.57,1.60,.14,0],[1.14,-.8,2,.072,0],[.62,2.2,2.6,.034,0],
 [.12,-.29,1.69,.78,1],[.39,-.21,2.08,.31,1],
 [-.095,.182,1.42,.91,1],[-.45,.54,2.62,.16,1],[.72,.22,2.71,.09,1],
 [.26,-.84,2.94,.078,1],[-.89,-.57,3.21,.06,1]
]
export function wave(x:number,z:number,t:number){
 const sea=.23*T.MathUtils.smoothstep(z,4,36)+T.MathUtils.smoothstep(-z,52,129)*(1-T.MathUtils.smoothstep(-z,316,396))*(1-.81*T.MathUtils.smoothstep(Math.abs(x),48,99))+.46*T.MathUtils.smoothstep(-z,510,568)*(1-T.MathUtils.smoothstep(-z,628,703))
 let y=0
 for(const [a,b,w,h,offshore] of waves){
  const v=Math.sin(a*x+b*z+w*t)
  y+=h*(offshore?sea*(v+.285*(v*v-.5)):v)
 }
 return y
}
const spectrum=`
vec4 sampleWaves(vec2 p,float t){
 float sea=.23*smoothstep(4.,36.,p.y)+smoothstep(52.,129.,-p.y)*(1.-smoothstep(316.,396.,-p.y))*(1.-.81*smoothstep(48.,99.,abs(p.x)))+.46*smoothstep(510.,568.,-p.y)*(1.-smoothstep(628.,703.,-p.y));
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
 // Only sky and remote mountains from the paintings appear at infinity.
 // Foreground terrain, waves, rain and the canoe are independent geometry.
 const loader=new T.TextureLoader()
 // One texel per metre across the navigable world. Encode distance
 // to the irregular edge of every reef, independent of camera heading.
 const depth=new Uint8Array(512*1024).fill(255)
 for(const [x,z,r] of shores){
  const extent=r+34
  for(let j=Math.max(0,Math.floor(z-extent+896));j<Math.min(1024,z+extent+896);j++)
   for(let i=Math.max(0,Math.floor(x-extent+256));i<Math.min(512,x+extent+256);i++){
    const dx=i+.5-256-x,dz=j+.5-896-z,a=Math.atan2(dx,dz)
    const radius=r*.95*(1+.023*Math.sin(a*7)+.016*Math.cos(a*13))
    const index=j*512+i
    depth[index]=Math.min(depth[index],Math.max(0,(Math.hypot(dx,dz)-radius)*8))
   }
 }
 const shelf=new T.DataTexture(depth,512,1024,T.RedFormat)
 shelf.minFilter=shelf.magFilter=T.LinearFilter;shelf.needsUpdate=true
 const rubble=loader.load(new URL('./terrain/coral_ground_02_Diffuse.jpg',import.meta.url).href)
 const relief=loader.load(new URL('./terrain/coral_ground_02_nor_gl.jpg',import.meta.url).href)
 for(const tex of [rubble,relief]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8}
 const dayReady={value:0},rainReady={value:0}
 const trade=loader.load(new URL('./art-direction/pass.png',import.meta.url).href,()=>dayReady.value=1)
 const squall=loader.load(new URL('./art-direction/storm.png',import.meta.url).href,()=>rainReady.value=1)
 const sky=new T.Mesh(new T.SphereGeometry(900,32,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{time,storm,night,dayReady,rainReady,trade:{value:trade},squall:{value:squall},field:{value:lattice()}},
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:noise+clouds+`
 uniform float storm,night;
 uniform float time;varying vec3 ray;uniform sampler2D trade,squall;uniform float dayReady,rainReady;
 void main(){
 vec3 d=normalize(ray);
 float y=max(d.y,0.);
 vec3 c=mix(vec3(.87,.96,1.),vec3(.12,.78,.98),smoothstep(0.,.32,y));
 c=mix(c,vec3(.045,.36,.77),smoothstep(.18,.85,y));
 c=skyLayer(c,d,normalize(vec3(-.48,.51,-1.)),time);
 float s=max(0.,dot(d,normalize(vec3(-.48,.51,-1.))));
 c+=vec3(1.,.76,.37)*(.18*pow(s,14.)+.24*pow(s,145.)+.46*pow(s,1300.)+smoothstep(.99968,.99974,s));
 vec2 skyUV=d.xz/(.14+y)*1.6+vec2(.042,.019)*time;
 float billow=fb(skyUV+fb(skyUV*1.68)*1.3);
 float cloudFront=fb(skyUV*.47+vec2(.031*time,2.7));
 vec3 overcast=mix(vec3(.042,.063,.105),vec3(.26,.35,.46),smoothstep(.19,.86,billow*.67+cloudFront*.33));
 overcast=mix(vec3(.255,.334,.41),overcast,smoothstep(.0,.25,y));
 overcast+=vec3(.18,.21,.24)*pow(max(0.,dot(d,normalize(vec3(.078,.129,-1.)))),14.)*smoothstep(.34,.86,billow);
 // Beyond the starting reef the view opens towards deeper blue water.
 float offshore=smoothstep(.15,.74,d.z);
 c=mix(c,mix(vec3(.77,.96,1.),vec3(.08,.61,.76),smoothstep(0.,.24,y)),offshore*.19);
 float gold=pow(max(0.,dot(d,normalize(vec3(.48,.22,-1.)))),8.);
 c=mix(c,vec3(1.,.72,.41),.36*gold);
 overcast+=vec3(.094,.122,.174)*exp(-22.*abs(y-.13))*cloudFront;
 c=mix(c,overcast,storm);
 // Project at fixed world bearings. Exclude the photographed deck and sail.
 float theta=atan(d.x,-d.z);
 float elevation=asin(clamp(y,0.,1.));
 vec2 uvDay=vec2(.47+theta*.36,.537+elevation*.91);
 float fieldDay=(1.-smoothstep(.44,.72,abs(theta)))*(1.-smoothstep(.93,.997,uvDay.y));
 fieldDay*=1.-smoothstep(.54,.65,uvDay.x+.36*max(0.,uvDay.y-.82));
 vec3 sunCloud=texture2D(trade,uvDay).rgb;
 vec2 uvStorm=vec2(.42+.324*theta,.441+elevation*1.01);
 float fieldStorm=(1.-smoothstep(.57,.81,abs(theta+.065)))*(1.-smoothstep(.91,.996,uvStorm.y));
 fieldStorm*=smoothstep(.12,.19,uvStorm.x)*(1.-smoothstep(.603,.70,uvStorm.x));
 // Blend to the procedural horizon below the clouds instead of stretching the last row.
 fieldStorm*=smoothstep(.0,.055,y);
 vec3 rainCloud=texture2D(squall,uvStorm).rgb;
 c=mix(c,sunCloud,fieldDay*dayReady*(1.-storm)*.986);
 c=mix(c,rainCloud,fieldStorm*rainReady*storm);
 float sunBreak=exp(-4.1*length(vec2(theta+.56,(elevation-.24)*1.13)));
 c+=vec3(1.,.65,.23)*sunBreak*(1.-storm)*.59;
 if(night>.001){
  vec3 moon=normalize(vec3(.26,.32,-1.));
  float m=distance(d,moon);
  vec3 dusk=mix(vec3(.39,.35,.59),vec3(.025,.046,.17),smoothstep(.0,.47,y));
  dusk+=vec3(.06,.13,.18)*pow(billow,2.)+.045*c;
  vec2 sp=d.xz/(1.+y)*218.;
  float band=exp(-7.*abs(d.x-.48*d.y-.45));
  float star=hash(floor(sp));
  float speck=1.-smoothstep(.0,.28,length(fract(sp)-.5));
  dusk+=vec3(.82,.93,1.)*speck*step(.96-.045*band,star)*(.75+.25*sin(star*450.+time*1.4))*smoothstep(.03,.21,y);
  dusk+=vec3(.19,.21,.49)*band*pow(cloudFront,2.);
  dusk+=vec3(.49,.74,1.)*(.48*exp(-m*6.)+.36*exp(-m*23.)+.92*(1.-smoothstep(.037,.041,m)));
  c=mix(c,dusk,night);
 }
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
 const sea=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...uniforms,...shadeUniforms,shelf:{value:shelf},rubble:{value:rubble},relief:{value:relief},reflection:{value:target.texture},project:{value:project}},
 vertexShader:spectrum+`varying vec3 world;uniform float time;uniform vec3 vortex;
 void main(){
 vec2 p=position.xz+cameraPosition.xz;
 float h=sampleWaves(p,time).x;
 h-=vortex.z*2.65*(1.-smoothstep(1.,9.,length(p-vortex.xy)));
 world=vec3(p.x,h,p.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:spectrum+shadeGLSL+noise+`
 float refractionWeb(vec2 uv,float t){
  vec2 a=floor(uv),b=fract(uv);
  float nearest=9.,second=9.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 q=vec2(float(i),float(j));
   vec2 p=q+.5+.37*sin(6.283*vec2(hash(a+q),hash(a+q+19.))+t)-b;
   float d2=dot(p,p);
   second=min(second,max(nearest,d2));nearest=min(nearest,d2);
  }
  return sqrt(second)-sqrt(nearest);
 }
 uniform float storm,night;
 varying vec3 world;uniform float time;uniform vec3 vortex;uniform vec4 fireSource,dangerZone;uniform vec4 blockade[3];uniform vec4 hull; uniform vec4 trail[32];uniform vec4 ripples[6];uniform vec4 turtleWake; uniform sampler2D reflection,shelf,rubble,relief;uniform mat4 project;
 void main(){
 vec2 p=world.xz;
 vec3 eye=cameraPosition-world;
 float dist=length(eye);eye/=dist;
 vec4 surface=sampleWaves(p,time);
 vec2 slope=surface.yz;
 float sea=.23*smoothstep(4.,36.,p.y)+smoothstep(52.,129.,-p.y)*(1.-smoothstep(316.,396.,-p.y))*(1.-.81*smoothstep(48.,99.,abs(p.x)))+.46*smoothstep(510.,568.,-p.y)*(1.-smoothstep(628.,703.,-p.y));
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
 float deep=smoothstep(15.,90.,-p.y)*(1.-smoothstep(675.,740.,-p.y));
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
 float sun=max(0.,dot(r,normalize(vec3(-.48,.51,-1.))));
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
 // Sunlit reef bed sampled through the moving normals.
 float shore=texture2D(shelf,(p+vec2(256.,896.))/vec2(512.,1024.)).r*31.875;
 float shallows=max(1.-smoothstep(3.,70.,-p.y),1.-smoothstep(4.,28.,shore))*(1.-smoothstep(24.,91.,dist));
 if(shallows>.001){
  float depthM=.48+1.85*smoothstep(.0,18.,shore);
  vec2 sand=p+depthM*refract(-eye,normal,.754).xz;
  float shoal=fb(sand*.32+.56*fb(sand*.81));
  float polyps=fb(sand*3.3+2.*shoal);
  float garden=smoothstep(.575,.697,shoal+.14*(polyps-.46));
  vec3 bottom=mix(vec3(.004,.38,.51),vec3(.005,.94,.81),smoothstep(.23,.65,shoal));
  vec3 coral=mix(vec3(.007,.192,.26),vec3(.67,.64,.33),smoothstep(.43,.75,polyps));
  vec2 reefUV=sand*.19;
  vec3 floorColor=texture2D(rubble,reefUV).rgb;
  vec3 floorN=texture2D(relief,reefUV).xyz*2.-1.;
  float reliefSun=.74+.48*max(0.,dot(floorN,normalize(vec3(.52,-.6,.62))));
  float reefPatch=smoothstep(.38,.63,shoal+.19*(polyps-.49));
  vec3 sandColor=mix(vec3(.71,.97,.81),vec3(.005,.73,.75),smoothstep(.0,5.,shore));
  bottom=mix(bottom,sandColor,.68*(1.-smoothstep(1.,10.,shore)));
  bottom=mix(bottom,mix(coral,vec3(.19,.79,.66)*floorColor*1.6,.54),reefPatch*.84);
  bottom*=reliefSun*(.47+.91*floorColor.g);
  bottom+=vec3(.0,.058,.063)*smoothstep(.19,.48,shoal);
  vec2 lens=sand*1.28+.39*vec2(noise2(sand*2.+time*.29),noise2(sand*1.9+41.-time*.31));
  float filigree=refractionWeb(lens,time*.85);
  float beams=exp(-filigree*33.)+.23*exp(-filigree*8.);
  bottom+=vec3(.86,1.,.73)*beams*(.16+.42*shoal)*(1.-smoothstep(.012,.108,span));
  c=mix(c,bottom*(.66+.43*daylight),shallows*(.87-.65*fres));
  c+=vec3(1.,.87,.55)*pow(max(0.,dot(r,normalize(vec3(-.56,.33,-1.)))),260.)*1.35;
 }
 vec3 opening=normalize(vec3(-.46,.19,-1.));
 float gold=pow(max(0.,dot(r,opening)),56.);
 float arc=pow(max(0.,dot(r,opening)),7.);
 float crestLight=smoothstep(-.22,.81,world.y+.55*surface.w);
 rough*=vec3(.51,.76,1.12);
 rough+=vec3(.008,.31,.39)*crestLight*(.22+.76*arc);
 rough+=vec3(1.,.72,.29)*gold*(.56+.43*cloud)+vec3(.29,.21,.11)*arc;
 c=mix(c,rough,storm);
 vec2 d=p-hull.xy;
 vec2 b=vec2(dot(d,vec2(cos(hull.z),sin(hull.z))),dot(d,vec2(-sin(hull.z),cos(hull.z))));
 vec2 shadow=b*vec2(.95,.36),side=(b+vec2(1.85,0.))*vec2(2.25,.51);
 c*=1.-.56*exp(-dot(shadow,shadow))-.36*exp(-dot(side,side));
 float speed=smoothstep(.2,6.,hull.w);
 // Reconstruct the actual path instead of rotating old foam with the rudder.
 float offset=length(d);
 float age=max(0.,b.y+1.65)/max(1.,hull.w);
 float crossTrack=b.x,distanceBack=b.y,flow=speed;
 if(offset>1. && offset<35.){
  float nearest=10000.;
  for(int i=0;i<30;i+=2){
   vec4 a=trail[i],q=trail[i+2];
   vec2 segment=q.xy-a.xy;
   float len=dot(segment,segment);
   if(len<.01||time-a.z>3.)continue;
   float u=clamp(dot(p-a.xy,segment)/len,0.,1.);
   vec4 sampleP=mix(a,q,u);
   vec2 delta=p-sampleP.xy;
   float d2=dot(delta,delta);
   if(d2<nearest){
    nearest=d2;
    float blend=smoothstep(1.,4.,offset);
    age=mix(max(0.,b.y+1.65)/max(1.,hull.w),time-sampleP.z+1.65/max(sampleP.w,1.),blend);
    crossTrack=mix(b.x,dot(delta,vec2(segment.y,-segment.x))*inversesqrt(len),blend);
    distanceBack=mix(b.y,float(i)+2.*u,blend);
    flow=mix(speed,smoothstep(.2,6.,sampleP.w),blend);
   }
  }
  if(nearest<9999.)flow*=1.-smoothstep(10.,14.,sqrt(nearest));
 }
 flow*=1.-smoothstep(26.,31.,offset);
 vec2 churn=p*vec2(3.2,2.6)+vec2(sin(time*.8),time*.37);
 float cells=fb(churn+vec2(f,reef)*1.3);
 float bubbles=noise2(churn*4.1+time*.27);
 float froth=cells*.68+f*.18+.14*bubbles;
 float crest=smoothstep(.29,.63,surface.w+.23*(froth-.5));
 float scatter=smoothstep(.1,.53,surface.w)*smoothstep(-.25,.46,-slope.y);
 c+=vec3(.018,.109,.126)*scatter*(1.-.46*storm);
 c=mix(c,mix(vec3(.8,.91,.95),vec3(.48,.63,.71),storm),crest*(.12+.74*smoothstep(.32,.69,froth)));
 if(storm>.01){
  float aerated=smoothstep(.16,.58,surface.w+.41*(cells-.51)+.21*world.y);
  float spume=abs(fb(p*vec2(1.7,4.9)+f*3.+time*.42)-.51);
  float frothy=(1.-smoothstep(.015,.12,spume))*.61+.62*smoothstep(.46,.68,froth);
  c=mix(c,vec3(.76,.88,1.)+vec3(.23,.12,.024)*arc,storm*max(aerated*.86,.15*smoothstep(.3,.61,cells))*min(1.,frothy));
 }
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
  vec2 relative=p-turtleWake.xy;
  if(turtleWake.w>0. && dot(relative,relative)<5.){
   vec2 axis=vec2(sin(turtleWake.z),cos(turtleWake.z));
   vec2 localT=vec2(dot(relative,vec2(axis.y,-axis.x)),dot(relative,axis));
   float d=length(localT/vec2(.95,1.23))+.038*(cells-.5);
   c*=1.-.35*turtleWake.w*(1.-smoothstep(.81,1.36,d));
   float edgeT=abs(d-1.025-.024*sin(time*3.+localT.x*5.));
   sprayFoam+=.44*turtleWake.w*(1.-smoothstep(.0,.06,edgeT));
  }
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
 vec2 pool=p-(p.y>0.?vec2(-20.6,28.):vec2(9.08,-38.52));
 if(dot(pool,pool)<64.){
  vec2 at=vec2(dot(pool,vec2(.343,.939)),dot(pool,vec2(-.939,.343)));
  float reach=length(at*vec2(.64,1.));
  float spread=reach+.53*(cells-.5);
  float plume=1.-smoothstep(.6,2.65,spread);
  float arcs=.5+.5*sin(11.*spread-6.8*time+1.4*f);
  float fringe=arcs*arcs*(1.-smoothstep(1.5,4.5,spread));
  c=mix(c,vec3(.8,.97,.98),clamp(plume*(.33+.76*laceFoam)+fringe*.51,0.,1.));
 }
 float surf=1.-smoothstep(.0,1.45,abs(shore-.68+.47*sin(2.*time+p.x)+1.2*(froth-.5)));
 c=mix(c,vec3(.82,.98,.98),surf*laceFoam*(.77-.36*storm));
 float lantern=length((b-vec2(.31,1.82)+slope*.62)*vec2(1.6,.77));
 c+=vec3(.79,.36,.083)*exp(-lantern*2.)*(.48+froth);
 c=mix(c,vec3(.64,.87,.98),smoothstep(50.,215.,dist));
 c+=vec3(.065,.042,.018)*pow(sun,6.)*(1.-storm);
 c=mix(c,vec3(.23,.31,.4),storm*smoothstep(13.,112.,dist));
 float beam=abs(b.x-.4+slope.x*.63);
 c+=storm*vec3(.72,.29,.064)*exp(-beam*5.)*smoothstep(1.6,2.5,b.y)*exp(-abs(b.y-2.5)*.79)*smoothstep(.34,.63,froth);
 float haze=smoothstep(42.,245.,dist)*(1.-storm);
 c=mix(c,vec3(.83,.945,.99),haze);
 if(night>.001){
  float path=pow(max(0.,dot(r,normalize(vec3(.26,.32,-1.)))),185.);
  float bio=coverage+.52*crest+.12*pow(froth,3.);
  vec3 midnight=c*vec3(.18,.29,.52)+vec3(.008,.035,.08);
  midnight+=vec3(.11,.45,.84)*path+vec3(.09,.89,1.)*bio;
  c=mix(c,midnight,night);
 }
 vec3 linearSea=pow(max(c,vec3(0.)),vec3(2.2));
 float flash=pow(sun,1250.)*(1.-smoothstep(.09,.43,span));
 linearSea+=vec3(1.83,1.39,.89)*flash*daylight*(1.-storm)*(1.-night);
 linearSea+=sunMist(world,(1.-storm)*(1.-night));
 if(blockade[0].w>0.){
  for(int k=0;k<3;k++){
   vec4 craft=blockade[k];
   vec2 rel=(world.xz-craft.xy)/craft.w;
   float ca=cos(craft.z),sa=sin(craft.z);
   vec2 ship=abs(vec2(ca*rel.x-sa*rel.y,sa*rel.x+ca*rel.y));
   float longAxis=ship.y/(k==1?7.2:4.85);
   float crossAxis=abs(ship.x-(k==1?4.34:2.17));
   if(k==1)crossAxis=min(crossAxis,ship.x);
   float shellDist=length(vec2(crossAxis/(k==1?2.1:1.38),longAxis));
   if(shellDist<1.95){
    float froth=fb(rel*2.4+vec2(0.,time*.92));
    float lip=1.-smoothstep(.0,.44,abs(shellDist-.93+.46*(froth-.5)));
    linearSea*=.58+.42*smoothstep(.87,1.92,shellDist);
    linearSea+=vec3(.38,.86,.94)*lip*smoothstep(.23,.72,froth);
   }
  }
 }
 if(vortex.z>0.){
  vec2 delta=world.xz-vortex.xy;
  float radius=length(delta);
  if(radius<12.){
   float a=atan(delta.y,delta.x)+time*1.45+radius*.97;
   float surf=fb(vec2(cos(a),sin(a))*3.+radius*1.62+time*.22);
   float froth=smoothstep(.51,.78,surf+.12*sin(radius*6.+a*3.));
   vec3 lagoon=mix(vec3(.003,.007,.04),vec3(.008,.36,.43),smoothstep(3.,10.,radius));
   lagoon+=vec3(.48,.99,1.)*froth*smoothstep(3.,8.,radius);
   linearSea=mix(linearSea,lagoon,vortex.z*(1.-smoothstep(8.,12.,radius)));
  }
 }
 if(fireSource.w>0.){
  vec3 ray=fireSource.xyz-world;
  float falloff=fireSource.w/(1.+.005*dot(ray,ray));
  vec3 toward=normalize(ray);
  float hot=max(0.,dot(r,toward));
  float spark=pow(hot,42.)*2.1+pow(hot,7.)*.58;
  float scatter=.27*max(0.,dot(normal,toward))*(.56+froth);
  linearSea+=falloff*(vec3(1.,.075,.008)*(scatter+spark)+vec3(1.,.45,.044)*pow(hot,140.)*3.);
 }
 if(dangerZone.z>0.){
  vec2 offset=world.xz-dangerZone.xy;
  float radius=length(offset);
  float edge=radius-dangerZone.z;
  if(edge<1.4){
   bool lava=dangerZone.w>=2.;
   float progress=dangerZone.w-(lava?2.:0.);
   float warning=1.-smoothstep(1.,1.36,progress);
   // Aerated patches drift with the chop. Only the falloff uses the
   // collision radius, so there is no solid contour on the water.
   float urgency=smoothstep(.0,.96,progress);
   vec2 churn=offset+normal.xz*.31;
   float swell=fb(churn*1.84-vec2(.42,.31)*time);
   float bubbles=fb(churn*8.6+swell*3.2+vec2(.71,-.48)*time);
   float field=1.-smoothstep(-.72,.32,edge+.52*(swell-.5));
   float frothMask=smoothstep(.52,.79,swell*.58+bubbles*.48+froth*.14);
   float wash=warning*field*(.54+.38*urgency);
   vec3 spray=lava?vec3(1.,.79,.54):vec3(.68,.91,1.);
   linearSea=mix(linearSea,spray,wash*frothMask);
   if(lava){
    float heat=smoothstep(.32,.82,swell+.18*bubbles);
    linearSea+=vec3(.54,.115,.014)*wash*heat*(.26+.74*urgency);
   }
  }
 }
 gl_FragColor=vec4(linearSea,1.);
 #include <colorspace_fragment>
 }`
 }))
 sea.frustumCulled=false; scene.add(sea)
 const direction=new T.Vector3()
 let previous=-1
 const reflectedEye=new T.Vector3(),reflectedDirection=new T.Vector3()
 return (renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,fast=false)=>{
  camera.getWorldDirection(direction)
  if(time.value>=previous&&time.value-previous<(fast?.067:.035)&&camera.position.distanceToSquared(reflectedEye)<.16&&direction.dot(reflectedDirection)>.9998)return
  reflectedDirection.copy(direction)
  previous=time.value;reflectedEye.copy(camera.position)
  mirror.copy(camera)
  const {width,height}=renderer.domElement
  const ratio=Math.min(fast?.32:.52,(fast?560:1024)/Math.max(width,height))
  target.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)))
  mirror.position.y*=-1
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
