import {formation,fleetYaw} from './helm'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {noise,time,wave,blockade} from './ocean'

// The Blender export keeps each deck in its own vessel's local coordinates.
const names=['Kite','Orchard','Heron']
function surface(mat:T.MeshStandardMaterial,tag:string){
 const cloth=tag==='Canvas',leaf=tag==='Fronds'
 mat.side=T.DoubleSide
 mat.roughness=cloth?.91:tag==='Planking'?.54:.79
 mat.customProgramCacheKey=()=>tag
 mat.onBeforeCompile=s=>{
  s.uniforms.clock=time
  s.vertexShader='uniform float clock; varying vec3 localPoint;varying vec2 grainUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localPoint=position;grainUV=uv;
   ${cloth?'transformed.z+=sin(uv.x*3.14159)*sin(uv.y*3.14159)*(.24*sin(2.7*clock+position.y*.74+position.x*.7)+.056*sin(position.y*5.+clock*5.));':''}
   ${tag==='Streamers'?'float drop=1.-uv.y;transformed.x+=drop*drop*(.44+.28*sin(clock*5.+position.y*3.));transformed.z+=drop*.26*sin(position.x*3.+clock*6.+drop*5.);':''}
   ${leaf?'transformed.x+=.12*sin(clock*2.+position.y*.84);transformed.z+=.09*sin(clock*3.+position.x*.73);':''}
  `)
  if(cloth)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   vec2 uvFleet=grainUV;
   float uF=uvFleet.x,vF=uvFleet.y;
   float border=min(min(uF,1.-uF),min(vF,1.-vF));
   vec2 mark=abs((uvFleet-vec2(.5,.57))*vec2(1.22,1.));
   float distF=length(mark);
   float aaF=clamp(fwidth(distF),.001,.035);
   // A broken ochre stamp on the bleached panels.
   float chip=fb(uvFleet*39.)*.016;
   float ringF=1.-smoothstep(.013-aaF,.013+aaF,abs(mark.x+mark.y*.69-.214+chip));
   ringF*=smoothstep(.025,.04,mark.y);
   float coreF=1.-smoothstep(.025-aaF,.025+aaF,abs(vF-.59-.41*mark.x+chip));
   coreF*=smoothstep(.004,.02,mark.x)*(1.-smoothstep(.107,.129,mark.x));
   float fang=smoothstep(.47,.49,vF)*(1.-smoothstep(.51,.53,vF))*(1.-smoothstep(.055,.083,mark.x));
   coreF=max(coreF,fang*step(.25,fract(uF*33.)));
   float bandF=1.-smoothstep(.004,.012,abs(border-.074));
   float teethF=step(.14,vF)*step(vF,.24-.19*abs(fract(uF*9.)-.5))*step(.1,border);
   vec3 ochre=mix(vec3(.24,.092,.038),vec3(.99,.749,.45),smoothstep(.08,.41,vColor.g/max(.001,vColor.r)));
   diffuseColor.rgb=mix(ochre,vec3(.112,.034,.023),max(max(ringF,coreF),max(teethF,1.-smoothstep(.03,.04,border))));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.062,.025),bandF);
  `)
  if(tag==='Planking')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(.22,.74,smoothstep(.34,1.65,localPoint.y));
  `)
  s.fragmentShader=noise+'uniform float clock;varying vec3 localPoint;varying vec2 grainUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=localPoint;
   vec2 q=vec2(p.x+.61*p.z,p.y+.14*p.z);
   float fine=1.-smoothstep(.02,.14,length(fwidth(q)));
   float wear=fb(q*1.27);
   ${cloth?`
    vec2 clothUV=grainUV*vec2(8.,6.);
    vec2 edge=abs(fract(clothUV+.5)-.5);
    vec2 filterWidth=max(fwidth(clothUV),vec2(.001));
    vec2 stitch=1.-smoothstep(vec2(.0),.026+filterWidth,edge);
    float seam=max(stitch.y,.45*stitch.x);
    float weave=sin(q.x*81.)*cos(q.y*96.);
    float panel=hash(floor(clothUV));
    float soot=fb(grainUV*vec2(18.,4.)+wear*.6);
    float hem=1.-smoothstep(0.,.17,min(min(grainUV.x,1.-grainUV.x),min(grainUV.y,1.-grainUV.y)));
    outgoingLight*=mix(vec3(1.),vec3(.36,.23,.16),hem*(.55+.44*soot));
    float bleach=smoothstep(.38,.82,wear*.69+.31*fb(q*.36));
    float loose=1.-smoothstep(.03,.29,min(grainUV.x,1.-grainUV.x));
    float yarn=smoothstep(.34,.65,sin(clothUV.x*79.))*(1.-smoothstep(.015,.07,filterWidth.x));
    outgoingLight*=.55+.38*wear+.31*panel+.14*fine*weave-seam*.42;
    outgoingLight+=diffuseColor.rgb*vec3(.34,.19,.095)*(.44+.63*wear);
    outgoingLight+=vec3(.14,.083,.041)*bleach*(.25+loose)+vec3(.34,.2,.07)*stitch.y*yarn;
    outgoingLight*=.71+.29*clamp(vColor.r*1.35,0.,1.);
   `:tag==='Streamers'?`
    outgoingLight*=.73+.36*wear+.12*sin(grainUV.x*12.);
    outgoingLight+=diffuseColor.rgb*.24;
   `:leaf?`
    outgoingLight*=.69+.46*wear;
    outgoingLight+=diffuseColor.rgb*vec3(.38,.51,.12);
   `:tag==='Firelight'?`
    outgoingLight=vec3(3.1,.74,.084)*(.84+.16*sin(clock*8.+p.x*13.)+.09*sin(clock*17.+p.y));
   `:tag==='Cordage'?`
    float twist=dot(grainUV,vec2(48.,137.));
    float ply=sin(twist)*.24+sin(3.*twist)*.09;
    outgoingLight*=.82+fine*ply+.26*(wear-.5);
   `:tag==='Thatch'?`
    float reed=fb(grainUV*vec2(85.,3.)+wear*.65);
    outgoingLight*=.46+reed*.83+.22*wear;
    outgoingLight+=vec3(.089,.052,.009)*reed*reed;
   `:`
    vec2 grain=${tag==='Planking'?'grainUV.yx':'grainUV'};
    float warp=fb(grain*vec2(4.,.64));
    float fibre=fb(grain*vec2(33.,2.4)+warp*2.6);
    float vein=sin((grain.x+.075*warp)*110.+fibre*3.);
    float salt=smoothstep(.52,.77,wear+.16*warp);
    outgoingLight*=.5+.32*wear+.54*fibre+fine*.14*vein;
    outgoingLight+=vec3(.22,.16,.18)*diffuseColor.rgb;
    outgoingLight=mix(outgoingLight,vec3(.49,.39,.28),salt*.058);
    ${tag==='Planking'?`
     float gap=min(grain.x,.48-grain.x);
     float dry=smoothstep(.31,1.54,p.y+.39*wear);
     outgoingLight*=.55+.45*smoothstep(.0,.039,gap);
     outgoingLight*=mix(vec3(.27,.43,.49),vec3(1.),dry);
     outgoingLight+=vec3(.041,.112,.13)*(1.-dry)*(.4+fibre);
    `:''}
   `}
   #include <opaque_fragment>
  `)
 }
}
// A hoisted cloth repeats the hand signal above the gunwale at sailing distance.
function warningFlag(ship:T.Group,side:number){
 const post=new T.Mesh(new T.CylinderGeometry(.046,.069,4.55,8),new T.MeshStandardMaterial({color:0x854327}))
 const flagship=side===0
 post.position.set(flagship?-3.17:-side*3.28,flagship?7.09:4.7,flagship?6.55:3.85)
 ship.add(post)
 const cloth=new T.PlaneGeometry(1,1,18,7)
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.89})
 const flag=new T.Mesh(cloth,mat)
 ship.add(flag)
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 pennant;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npennant=uv;')
  s.fragmentShader='varying vec2 pennant;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float slash=abs(pennant.x-.71+abs(pennant.y-.5)*.48);
   vec3 dye=mix(vec3(.94,.065,.012),vec3(1.,.85,.41),1.-smoothstep(.105,.122,slash));
   outgoingLight=(.73*outgoingLight+.52)*dye;
   #include <opaque_fragment>
  `)
 }
 return (t:number,pull:number)=>{
  flag.visible=pull>.005
  if(!flag.visible)return
  flag.position.set(post.position.x,post.position.y-1.36+2.82*pull,post.position.z)
  for(let j=0;j<=7;j++)for(let i=0;i<=18;i++){
   const u=i/18,v=j/7-.5
   const bend=Math.sin(u*7-t*8+side+v*.58)
   cloth.attributes.position.setXYZ(j*19+i,(flagship?-2.36:-side*1.94)*u*pull,
    v*(1.38-.53*u)-u*(1-pull)*1.46+.16*u*bend,.19*u*bend)
  }
  cloth.attributes.position.needsUpdate=true
  cloth.computeVertexNormals()
  cloth.computeBoundingSphere()
 }
}
export function flotilla(parent:T.Group){
 const ships=names.map((_,i)=>{
  const g=new T.Group()
  const f=formation[i]
  g.position.set(f.x,0,f.z)
  g.rotation.y=f.yaw
  g.scale.setScalar(f.scale)
  parent.add(g)
  return g
 })
 const pennants=ships.map((ship,i)=>warningFlag(ship,i-1))
 new GLTFLoader().load(new URL('./character/RaiderFleet.glb',import.meta.url).href,file=>{
  for(const mesh of [...file.scene.children]){
   if(!(mesh instanceof T.Mesh))continue
   const index=names.findIndex(n=>mesh.name.startsWith(n))
   if(index<0)continue
   mesh.position.set(0,0,0)
   surface(mesh.material,mesh.name.slice(names[index].length))
   ships[index].add(mesh)
  }
 },undefined,e=>console.error('Fleet asset failed to load',e))
 function move(t:number,side:number,phase:number,depart:number,warning=0){
  ships.forEach((s,i)=>{
   const dir=i-1
   const pull=T.MathUtils.smootherstep(phase,.07,.19)*(1-T.MathUtils.smootherstep(phase,.42,.63))
   pennants[i](t,dir===side?Math.max(pull,warning):0)
   const press=dir===side?Math.sin(phase*Math.PI):0
   s.position.x=formation[i].x+dir*(6*depart-1.3*press)
   s.position.z=formation[i].z+press*1.85-depart*4
   const x=parent.position.x+s.position.x,z=parent.position.z+s.position.z
   s.position.y=wave(x,z,t)*.47-parent.position.y+.12*Math.sin(t*1.8+i)
   s.rotation.set(.018*Math.cos(t*1.4+i),fleetYaw(i,t)+dir*.65*depart,.035*Math.sin(t*1.74+i*2.3),'YXZ')
   blockade[i].set(x,z,s.rotation.y,s.scale.x)
  })
 }
 return {ships,move}
}

