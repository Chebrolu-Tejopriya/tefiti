import {shadeGLSL,shadeUniforms} from './shade'
import * as T from 'three'
import {noise,time,storm,night} from './ocean'

// Poly Haven, Rock Face 03 (CC0). See terrain/CREDITS.md.
const loader=new T.TextureLoader()
const basalt=loader.load(new URL('./terrain/rock_face_03_diff_1k.jpg',import.meta.url).href)
const relief=loader.load(new URL('./terrain/rock_face_03_nor_gl_1k.jpg',import.meta.url).href)
const timber=loader.load(new URL('./terrain/fine_grained_wood_Diffuse.jpg',import.meta.url).href)
const fibers=loader.load(new URL('./terrain/fine_grained_wood_nor_gl.jpg',import.meta.url).href)
const grains=loader.load(new URL('./terrain/coast_sand_01_Diffuse.jpg',import.meta.url).href)
const bark=loader.load(new URL('./terrain/palm_bark_Diffuse.jpg',import.meta.url).href)
for(const tex of [basalt,relief,timber,fibers,grains,bark]){
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
}
// Use encoded diffuse values as relative pigment variation.
const cliffMaps=`
uniform sampler2D basalt,relief;
vec3 stoneColor(vec3 p,vec3 w){
 return texture2D(basalt,p.zy).rgb*w.x+texture2D(basalt,p.xz).rgb*w.y+texture2D(basalt,p.xy).rgb*w.z;
}
vec3 stoneSlope(vec3 p,vec3 w){
 vec2 a=texture2D(relief,p.zy).xy*2.-1.;
 vec2 b=texture2D(relief,p.xz).xy*2.-1.;
 vec2 c=texture2D(relief,p.xy).xy*2.-1.;
 return vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c,0.)*w.z;
}
`
// Layer a broad canopy shadow, small weathering and warm light scattered
// along the sun direction. Object coordinates keep the grain on the hull.
export function weather(mesh:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>,wood=false){
 const m=mesh.material
 m.customProgramCacheKey=()=>wood?'timber':'basalt'
 m.onBeforeCompile=shader=>{
  shader.uniforms.clock=time
  shader.uniforms.storm=storm;shader.uniforms.night=night
  Object.assign(shader.uniforms,shadeUniforms)
  if(wood)Object.assign(shader.uniforms,{timber:{value:timber},fibers:{value:fibers}})
  else Object.assign(shader.uniforms,{grains:{value:grains},bark:{value:bark},basalt:{value:basalt},relief:{value:relief}})
  shader.vertexShader='varying vec3 surface,wp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   surface=position;
   wp=(modelMatrix*vec4(position,1.)).xyz;
  `)
  shader.fragmentShader='varying vec3 surface,wp;uniform float clock,storm,night;\n'+noise+shadeGLSL+(wood?'uniform sampler2D timber,fibers;\n':'uniform sampler2D grains,bark;'+cliffMaps)+shader.fragmentShader.replace('#include <opaque_fragment>',(wood?`
   vec3 p=surface;
   vec2 grain=vec2(p.z*1.65+p.x,p.y*23.+p.x*12.);
   grain.y+=noise2(vec2(p.z*2.,p.x+p.y)*2.)*1.4;
   float footprint=max(length(dFdx(grain)),length(dFdy(grain)));
   float veins=mix(fb(grain),.5,smoothstep(.32,1.4,footprint));
   vec2 board=vec2(.72*p.z+.43*p.y,1.35*p.x+1.93*p.y);
   if(abs(p.x+.058*(p.y-.5))<.116&&abs(p.z)<.105)board=vec2(p.y*.4,p.x*2.+p.z);
   vec3 teak=texture2D(timber,board).rgb;
   vec3 fiberNormal=texture2D(fibers,board).xyz*2.-1.;
   outgoingLight*=clamp(.46+teak*1.21,.52,1.54)*(.58+.61*veins+.24*fiberNormal.x);
   outgoingLight+=(1.-.88*storm)*diffuseColor.rgb*vec3(.22,.115,.056)*smoothstep(.18,.72,veins);
   float deck=1.-smoothstep(.67,.79,p.y);
   float feet=length((p.xz-vec2(-.85,.48))*vec2(1.1,.81));
   float mast=length(p.xz);
   float rail=abs(abs(p.z)-1.25);
   float occ=.48*exp(-feet*feet*7.)+.62*exp(-mast*6.)+.36*exp(-rail*7.);
   outgoingLight*=1.-min(.78,occ)*deck;
   outgoingLight*=.44+.56*smoothstep(.0,.47,wp.y);
   outgoingLight*=.52+.48*canopyLight(wp);
   vec3 eye=normalize(cameraPosition-wp);
   vec3 lamp=vec3(.32,.87,1.72)-p;
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   float glint=pow(max(0.,dot(N,normalize(eye+normalize(lamp)))),mix(26.,63.,storm));
   vec3 halfSun=normalize(eye+normalize(vec3(-.48,.51,-1.)));
   float wet=pow(max(0.,dot(N,halfSun)),54.);
   outgoingLight*=1.-storm*.08;
   outgoingLight+=diffuseColor.rgb*storm*vec3(.27,.155,.093)*(.36+veins);
   outgoingLight+=storm*vec3(.18,.27,.36)*wet*(.35+veins);
   outgoingLight+=storm*vec3(1.,.43,.11)*glint*2.8/(1.+dot(lamp,lamp)*3.);
   outgoingLight+=vec3(.68,.31,.085)*glint/(1.+dot(lamp,lamp)*4.);
  `:`
   vec3 rockNormal=inverseTransformDirection(normal,viewMatrix);
   vec2 p=vec2(wp.x+wp.z*.76,wp.y);
   float vertical=1.-smoothstep(.24,.79,abs(rockNormal.y));
   float beach=smoothstep(.53,.65,diffuseColor.r)*smoothstep(.24,.38,diffuseColor.g);
   p=mix(p,wp.xz,beach);
   float ridges=fb(p*vec2(.9,.24)+noise2(p*.32));
   float chips=fb(p*3.6);
   vec3 pigment=diffuseColor.rgb;
   float leaf=smoothstep(.012,.095,pigment.g-pigment.r);
   float rock=(1.-leaf)*(1.-beach)*(1.-smoothstep(.34,.58,pigment.r));
   vec3 weights=pow(abs(rockNormal),vec3(5.));
   weights/=max(dot(weights,vec3(1.)),.00001);
   vec3 uvw=wp*vec3(.163,.11,.163);
   uvw.y+=.075*sin(wp.x*.54+wp.z*.31)+.016*ridges;
   vec3 mineral=stoneColor(uvw,weights);
   vec3 slope=stoneSlope(uvw,weights);
   vec3 detailN=normalize(rockNormal+.93*rock*(slope-rockNormal*dot(slope,rockNormal)));
   float strata=sin(p.y*12.+ridges*22.+chips*2.);
   float grain=fb(p*17.+ridges*4.);
   float cracks=1.-smoothstep(.012,.066,abs(ridges+.14*chips-.56));
   float eroded=fb(vec2(wp.x*.51+wp.z*.42,wp.y*2.4)+ridges*1.8);
   float beds=smoothstep(.38,.59,eroded+.1*strata);
   float dry=smoothstep(.65,3.8,wp.y+chips);
   float key=max(0.,dot(detailN,normalize(vec3(-.64,.76,-.44))));
   float seams=fb(vec2(p.x*1.42+.39*ridges,p.y*.135));
   float fissure=(1.-smoothstep(.016,.078,abs(seams+.16*chips-.54)))*vertical;
   float broken=smoothstep(.32,.71,grain*.32+seams*.54+chips*.21);
   float cavity=smoothstep(.185,.47,mineral.g);
   vec3 stone=clamp(mineral*vec3(2.2,2.65,3.12),.28,1.65);
   outgoingLight*=mix(vec3(1.),stone*(.64+.56*cavity+.12*(beds-.5)-.18*cracks),rock);
   outgoingLight+=vec3(.18,.22,.27)*rock*(1.-dry)*pow(max(0.,dot(detailN,normalize(normalize(cameraPosition-wp)+vec3(-.48,.51,-1.)))),26.);
   outgoingLight*=mix(vec3(1.),mix(vec3(.52,.63,.73),vec3(1.31,1.09,.78),dry),rock);
   outgoingLight*=mix(vec3(1.),vec3(.69,.84,1.1)*(.77+.42*broken-.46*fissure),rock);
   outgoingLight+=vec3(.194,.109,.052)*key*rock*dry*(.18+.56*beds+.23*broken);
   float shade=canopyLight(wp+rockNormal*.16);
   float raking=max(0.,dot(detailN,normalize(vec3(-.9,.43,.15))));
   outgoingLight+=vec3(.24,.153,.061)*rock*shade*pow(raking,2.)*(.22+.78*broken);
   outgoingLight*=.18+.89*shade+.46*ridges+.16*chips;
   outgoingLight+=vec3(.009,.014,.028)*(.6+chips);
   float moss=smoothstep(.45,.68,ridges+.19*chips-.13+.24*detailN.y+.12*(1.-cavity)-.17*vertical);
   vec3 lush=mix(vec3(.012,.075,.02),vec3(.21,.363,.024),smoothstep(.33,.68,grain*.4+seams*.35+chips*.32));
   outgoingLight=mix(outgoingLight,lush*(.55+shade*.94),rock*moss*(1.-.63*vertical)*dry*.85);
   outgoingLight=mix(outgoingLight,vec3(.042,.185,.019)*(.39+shade)*(.44+grain+chips*.26),moss*rock*(.31+.5*max(rockNormal.y,0.)));
   float transmissionLight=pow(max(0.,dot(normalize(wp-cameraPosition),normalize(vec3(-.48,.51,-1.)))),5.);
   outgoingLight+=leaf*vec3(.24,.31,.039)*transmissionLight*(.28+.72*shade);
   outgoingLight*=.6+.4*smoothstep(.05,.67,wp.y);
   float light=pow(max(0.,dot(normalize(wp-cameraPosition),normalize(vec3(-.48,.51,-1.)))),24.);
   outgoingLight*=mix(vec3(1.),vec3(.41,.56,.68),storm);
   vec3 sand=vec3(.72,.49,.23)*(.33+.79*shade)*(.69+.26*grain+.22*chips+.25*mineral.g);
   sand*=.35+texture2D(grains,wp.xz*.33).rgb*1.02;
   float woods=smoothstep(.02,.24,pigment.g-pigment.r);
   outgoingLight*=mix(1.,.36+.84*grain+.32*chips,woods);
   outgoingLight*=mix(vec3(1.),vec3(.66,.86,.94),woods*.71);
   sand*=mix(.76,1.,shade)*(.83+.22*chips);
   outgoingLight*=mix(vec3(1.),.55+mineral*1.78,rock*.79);
   float trunk=smoothstep(.07,.15,pigment.r-pigment.g)*(1.-beach);
   outgoingLight*=mix(vec3(1.),.43+1.48*texture2D(bark,vec2(wp.x+.72*wp.z,wp.y)*.59).rgb,trunk);
   sand*=mix(vec3(.12,.19,.29),vec3(1.),1.-storm);
   outgoingLight=mix(outgoingLight,sand*(.49+.51*smoothstep(.0,.65,wp.y)),beach);
   float range=distance(wp,cameraPosition);
   float haze=smoothstep(6.,87.,range);
   float lowMist=exp(-max(0.,wp.y)*.29)*smoothstep(6.,56.,range);
   outgoingLight+=mix(vec3(.006,.016,.024),vec3(.012,.024,.041),storm)*lowMist;
   outgoingLight+=(1.-storm)*vec3(.98,.54,.21)*light*haze*.075;
   outgoingLight+=vec3(.008,.017,.037)*haze+.31*sunMist(wp,(1.-storm)*(1.-night));
   vec3 viewRay=normalize(wp-cameraPosition);
   float rimSun=pow(max(0.,dot(viewRay,normalize(vec3(-.86,.43,-1.)))),12.);
   float edgeLight=max(0.,dot(detailN,normalize(vec3(-1.,.6,.12))));
   float dapple=smoothstep(.29,.66,ridges*.52+grain*.31+chips*.35);
   outgoingLight+=vec3(.47,.37,.052)*leaf*dapple*(.13+.61*key)*(.28+.72*shade)*(1.-storm);
   outgoingLight+=vec3(1.,.53,.12)*rimSun*(.026+.42*dapple*edgeLight)*(1.-storm);
   outgoingLight+=storm*vec3(.29,.165,.067)*rock*dapple*pow(edgeLight,3.)*(1.-.53*haze);
   // A cool skylight separates exposed rock planes from wet crevices.
   float skyFill=smoothstep(-.42,.89,dot(detailN,normalize(vec3(.54,.8,.28))));
   outgoingLight+=storm*vec3(.095,.157,.206)*rock*skyFill*(.25+.75*broken)*(1.-.68*fissure);
   float opening=pow(max(0.,dot(viewRay,normalize(vec3(-.49,.19,-1.)))),39.);
   outgoingLight+=storm*vec3(.68,.38,.17)*opening*(.035+.14*haze)*(.35+.65*skyFill);
   outgoingLight*=mix(vec3(1.),vec3(.055,.105,.32),night);
   outgoingLight+=night*vec3(.008,.032,.075)*haze;
  `)+'\n#include <opaque_fragment>')
 }
 return mesh
}

const canvas=document.createElement('canvas')
canvas.width=canvas.height=128
const ctx=canvas.getContext('2d')!
const radial=ctx.createRadialGradient(64,64,0,64,64,64)
for(const [r,a] of [[0,1],[.12,.66],[.36,.28],[.71,.065],[1,0]])radial.addColorStop(r,'rgba(255,255,255,'+a+')')
ctx.fillStyle=radial;ctx.fillRect(0,0,128,128)
const halo=new T.CanvasTexture(canvas)
function glow(size:number,strength:number){
 const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffae52,blending:T.AdditiveBlending,opacity:strength,depthWrite:false}))
 s.scale.setScalar(size);return s
}
// Layered banks of sea mist, anchored at the rock shelves. Soft horizontal
// edges let the wind drift across the headlands without following the camera.
function seaMist(scene:T.Scene){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time,storm},
  vertexShader:`
   varying vec2 v;
   varying vec3 world;
   void main(){
    v=uv;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:noise+`
   varying vec2 v;
   varying vec3 world;
   uniform float time,storm;
   void main(){
    float dist=distance(world,cameraPosition);
    float fade=smoothstep(4.,16.,dist)*(1.-smoothstep(62.,137.,dist));
    vec2 st=vec2(world.x*.19+world.z*.13-time*.24,world.y*.61-time*.076);
    float clouds=fb(st+fb(st*.6+time*.13));
    float plume=1.-smoothstep(.01,1.,length((v-.5)*2.));
    float flecks=smoothstep(.22,.74,clouds)*plume;
    vec3 tint=mix(vec3(1.,.83,.64),vec3(.42,.56,.68),storm);
    gl_FragColor=vec4(tint,fade*flecks*(.3+.31*storm));
   }`
 })
 const sheet=new T.PlaneGeometry()
 for(const [x,y,z,width,height] of [
  [-19,1.6,29,20,5],[-16,6,23,21,5],[17,2.4,-242,18,5],[-11,1.2,-27,23,4],[9,1.1,-38,17,5],[14,6,-43,23,4],
  [-18,3,-62,29,6],[12,1.6,-73,27,6],[-8,2,-117,36,6],
  [16,2,-153,39,7],[-16,2,-191,46,6],[16,2,-252,35,6],
  [-12,2,-284,33,8],[17,1,-323,38,6],[-12,2,-377,33,5],
  [18,4,-451,49,9],[-25,7,-467,69,12],[8,19,-487,84,10]
 ]){
  const bank=new T.Mesh(sheet,material)
  bank.position.set(x,y,z);bank.scale.set(width,height,1)
  bank.rotation.y=x>0?-.48:.48
  bank.layers.set(1)
  scene.add(bank)
 }
}
export function sunlight(scene:T.Scene,boat:T.Group){
 seaMist(scene)
 const sun=glow(8,.34)
 sun.layers.set(1)
 scene.add(sun)
 const lamp=new T.Group()
 lamp.position.set(.315,.585,1.72)
 for(const y of [.02,.33]){
  const rim=new T.Mesh(new T.CylinderGeometry(.097,.11,.047,12),new T.MeshLambertMaterial({color:0x6b351a}))
  rim.position.y=y;lamp.add(rim)
 }
 const glass=new T.Mesh(new T.CylinderGeometry(.074,.08,.29,12),new T.MeshBasicMaterial({color:0xffec9a}))
 glass.position.y=.175;lamp.add(glass)
 for(const side of [-1,1]){
  const brass=new T.Mesh(new T.CylinderGeometry(.011,.011,.32),new T.MeshBasicMaterial({color:0xa75c25}))
  brass.position.set(side*.085,.175,0);lamp.add(brass)
 }
 const loop=new T.Mesh(new T.TorusGeometry(.069,.008,8,32),new T.MeshStandardMaterial({color:0x965b21,metalness:.43,roughness:.33}))
 loop.position.y=.39;lamp.add(loop)
 const light=new T.PointLight(0xff8e32,.78,2)
 light.position.set(0,.22,0);lamp.add(light)
 const warm=glow(1.12,.72);warm.position.set(0,.18,.1);lamp.add(warm)
 boat.add(lamp)
 const mastLamp=lamp.clone()
 mastLamp.position.set(-.155,2.2,.112)
 mastLamp.scale.setScalar(.79)
 boat.add(mastLamp)
 const upperLight=mastLamp.children.find(o=>o instanceof T.PointLight)!
 upperLight.distance=3.1
 return (camera:T.Camera,signal=0)=>{
  sun.material.opacity=.51*(1-storm.value)*(1-night.value)
  light.intensity=.78+storm.value*(1.04+.09*Math.sin(time.value*6.7))
  upperLight.intensity=.26+storm.value*3.5
  sun.position.copy(camera.position).add(new T.Vector3(-.48,.51,-1).multiplyScalar(8))
  warm.material.opacity=.66+.085*Math.sin(time.value*7.)+signal*.32
  warm.scale.setScalar(1.12+signal*3.5)
  light.intensity+=signal*2.5
 }
}
