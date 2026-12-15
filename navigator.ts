import {hairMotion} from './hairMotion'
import {shadeGLSL,shadeUniforms} from './shade'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {storm} from './ocean'
import {portrait} from './portrait'

export function navigatorHead(torso:T.Group,proxy:T.Group,bind:(mesh:T.Mesh)=>void){
 const head=new T.Group()
 const time={value:0}
 const expressions:T.Mesh[]=[]
 const breeze={value:0},gaze={value:new T.Vector2()}
 const simulation=hairMotion()
 const guides={value:simulation.offsets}
 let fallback:ReturnType<typeof portrait>|undefined=portrait()
 head.add(fallback.head)
 const url=new URL('./character/Navigator.glb',import.meta.url)
 new GLTFLoader().load(url.href,({scene})=>{
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   if(o.morphTargetDictionary)expressions.push(o)
   // The cap has no strand UVs. Only the loose locks should flex.
   if(o.name==='Crown')o.material=o.material.clone()
   const mat=o.material as T.MeshStandardMaterial
   const veil=o.name==='Flyaways'
   const hair=o.name==='Waves'||veil
   if(veil){
    mat.transparent=true
    mat.opacity=1
    mat.depthWrite=false
    mat.side=T.DoubleSide
    mat.forceSinglePass=true
   }
   if(mat.name==='Porcelain')mat.color.setRGB(.58,.49,.41)
   const eyes=mat.name==='Amber eyes'
   const cap=o.name==='Crown'
   const face=mat.name==='Cheek glaze'
   const skin=face||mat.name==='Sunlit umber'
   const lips=mat.name==='Rosewood'||mat.name==='Coral'
   if(eyes){
    mat.color.setRGB(.83,.83,.83)
    mat.roughness=.67
   }
   mat.customProgramCacheKey=()=>[hair,cap,eyes,skin,face,veil,lips].join('-')
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shadeUniforms,{storm,time,guides,breeze,gaze})
    if(eyes){
     // Project using the post-blink lid height. Fixed UVs would squeeze the iris.
     shader.vertexShader='varying float eyeV;\n'+shader.vertexShader.replace('#include <morphtarget_vertex>',
      '#include <morphtarget_vertex>\n eyeV=.5-transformed.y/.066;')
     shader.fragmentShader='varying float eyeV;uniform vec2 gaze;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor *= texture2D(map, vec2(vMapUv.x,eyeV) + gaze);')
    }
    // Overlap the part with the fine roots at the centre of the forehead.
    if(cap)shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float fringe=smoothstep(.106,.148,position.z)*(1.-smoothstep(.025,.105,abs(position.x)));
     transformed.y-=.014*fringe;
     transformed.z+=.009*fringe;
    `)
    if(hair)shader.vertexShader='varying vec2 fibers;uniform vec3 guides[35];uniform float time,breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     fibers=uv;
     float u=clamp(1.-uv.y,0.,1.);
     float seed=floor(uv.x*.5)*.1;
     // Bend around the nape so the crown stays anchored and the ends trail.
     float free=smoothstep(.22,.84,u)*smoothstep(-.13,.09,-position.y);
     // Reconstruct a stable lateral coordinate before applying dynamics.
     float v=smoothstep(.25,1.,u);
     float lane=clamp(2.+(position.x-.246*v*v)*9.6,0.,3.999);
     float along=min(5.999,6.*v);
     int k=int(lane)*7+int(along);
     vec3 a=mix(guides[k],guides[k+1],fract(along));
     vec3 b=mix(guides[k+7],guides[k+8],fract(along));
     float phase=3.1*time-6.8*u+seed;
     float flutter=sin(phase*1.42)+.29*sin(phase*2.1+seed);
     float wisp=smoothstep(.21,.48,position.x)*smoothstep(-.28,-.08,position.y);
     // Give the ends a lift proportional to wind exposure, with a delayed ripple.
     float lift=free*v*smoothstep(-.08,.33,position.x);
     transformed.y+=lift*(.024+.013*sin(phase*.54)+.011*breeze);
     transformed.y-=wisp*(.01+.009*sin(seed*12.));
     transformed+=free*mix(a,b,fract(lane));
     transformed+=free*v*breeze*vec3(.009*sin(phase),.007*flutter,.009*cos(phase));
     // Bring the ends together in a loose wave rather than a straight wind shear.
     transformed.x-=free*v*.032*smoothstep(.25,.54,position.x);
     transformed.y+=free*v*.012*sin(20.*position.x-8.*u+1.7*time);
     ${veil?`transformed+=free*v*breeze*vec3(.004*sin(seed*7.+phase),.004*flutter,-.003*sin(phase));`:''}
    `)
    // A common scalp normal for the cap, curls and translucent flyaways.
    // Evaluate it before the wind offset so the highlight stays anchored.
    if(hair||cap){
     shader.vertexShader='varying vec3 scalpNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      scalpNormal=normalMatrix*((position-vec3(0.,.011,-.016))*vec3(1.58,1.,1.08));
      #include <project_vertex>
     `)
     shader.fragmentShader='varying vec3 scalpNormal;\n'+shader.fragmentShader
    }
    shader.vertexShader='varying vec3 localPoint,landPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
     'localPoint=transformed;landPoint=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
    shader.fragmentShader=(hair?'varying vec2 fibers;':'')+shadeGLSL+'varying vec3 localPoint,landPoint;uniform float storm;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 V=normalize(vViewPosition);
     float facing=clamp(dot(normal,V),0.,1.);
     float rim=pow(1.-facing,2.);
     float direct=canopyLight(landPoint);
     vec3 sunViewDir=normalize(mat3(viewMatrix)*vec3(-.48,.51,-1.));
     float backLight=max(0.,-dot(V,sunViewDir));
     vec3 daylight=outgoingLight;
     ${hair||cap?`
      // Shade the large curl masses first. Narrow glints follow the fibers.
      vec3 p=localPoint;
      float crown=smoothstep(.055,.225,p.y);
      float back=clamp(-p.z*1.55,0.,1.);
      float cool=smoothstep(-.075,.27,p.x-.31*p.y+.05*back);
      float sheen=pow(max(0.,dot(normal,normalize(vec3(-.56,.79,.21)))),4.);
      float halo=smoothstep(.03,.21,p.y-.34*p.x);
      float strand=1.;
      float ribbon=0.;
      float glint=0.;
      float density=1.;
      vec3 halfLight=normalize(V+vec3(-.68,.73,.13));
      ${hair?`
       vec3 across=dFdx(vViewPosition)*dFdy(fibers.x)-dFdy(vViewPosition)*dFdx(fibers.x);
       vec3 tangent=across*inversesqrt(max(1.e-16,dot(across,across)));
       float seed=floor(fibers.x*.5);
       float flow=sin(24.*fibers.y+seed*.71);
       // Adjacent triangles can run in opposite UV directions at the seam.
       float tilt=abs(dot(tangent,halfLight))+.054*flow;
       float lit=smoothstep(-.34,.76,dot(normal,halfLight));
       ribbon=exp(-8.*tilt*tilt)*(.26+.74*lit);
       glint=exp(-48.*(tilt-.15)*(tilt-.15))*lit;
       density=.87+.13*sin(seed*12.33+flow);
       float stripe=fibers.x*36.+1.8*flow;
       float fine=stripe*2.47+sin(12.*fibers.y+seed);
       strand+=.23*cos(fine)*(1.-smoothstep(.9,3.,fwidth(fine)));
       ${veil?`
        float t=1.-fibers.y;
        float width=fract(fibers.x);
        float side=pow(max(0.,sin(width*3.14159)),1.35);
        float thread=sin(64.*width+1.2*sin(t*16.+floor(fibers.x)));
        float pattern=.61+.32*thread*(1.-smoothstep(.8,4.,fwidth(fibers.x)*64.));
        float ends=smoothstep(.53,.73,t);
        float fade=1.-smoothstep(.731+.038*thread,.94,t);
        // Odd UV tiles mark single wisps. Smooth their width and fade the
        // ends along the same guide as the opaque locks underneath.
        bool wisp=mod(floor(fibers.x),2.)>.5;
        float coverage=1.-smoothstep(.18,.86,fwidth(fibers.x));
        float opacity=wisp ? .23*side*side : mix(.16,.39,ends)*pattern;
        diffuseColor.a=opacity*side*smoothstep(.08,.48,t)*fade*coverage;
       `:''}
       strand+=.32*sin(stripe)*(1.-smoothstep(.7,3.,fwidth(stripe)));
      `:''}
      vec3 base=mix(vec3(.010,.0046,.005),vec3(.004,.0045,.009),cool);
      vec3 tint=mix(vec3(.086,.046,.029),vec3(.059,.057,.080),cool);
      float light=(.27+.42*crown+.19*back+.19*halo)
        *(1.-.37*smoothstep(.12,.25,-p.z)*smoothstep(-.19,.08,p.y));
      daylight=density*(base*(1.+.27*normal.y+.22*back)
        +tint*light*(.12+.13*sheen+.12*rim+.58*ribbon*strand)
        +mix(vec3(.058,.034,.019),vec3(.024,.046,.068),cool)*glint*strand*light
        +vec3(.081,.045,.023)*halo*pow(max(-normal.x,0.),3.)*strand);
      daylight+=vec3(.006,.013,.022)*cool*rim*(.3+back);
      // Blend the rear highlights across neighbouring locks. Their individual
      // cross sections should not read as a stack of glossy facets.
      float rear=smoothstep(.045,.185,-p.z);
      float sweep=p.x+.4*p.y+.12*p.z+.014*sin(29.*p.y+13.*p.z);
      float grain=sin(sweep*610.)*(1.-smoothstep(1.,3.,fwidth(sweep)*610.));
      float wave=.5+.5*sin(58.*sweep+sin(p.y*42.));
      float luster=.42+.29*wave+.19*grain+.26*strand;
      float broad=.5+.5*cos(32.*sweep-2.*sin(9.*p.z));
      vec3 soft=base*1.16+tint*(.12+.39*crown+.1*back+.25*broad)*luster;
      daylight=mix(daylight,soft,.65*rear);
      // Carry the sheen across intersections and fade back to individual
      // curl lighting below the ears. Keep the grain in head coordinates.
      float roots=smoothstep(-.105,.087,p.y)*(1.-smoothstep(.245,.40,length(p)));
      vec3 dome=normalize(scalpNormal);
      float sun=max(0.,dot(dome,normalize(vec3(-.64,.74,.21))));
      float skyLight=max(0.,dot(dome,normalize(vec3(.58,.72,-.37))));
      float grazing=pow(1.-clamp(dot(dome,V),0.,1.),3.);
      float part=p.x+.013+.003*sin(p.z*46.);
      float arc=p.z+.016+.28*abs(part)+.012*sin(part*18.+p.z*6.);
      float fiber=arc*880.+2.*sin(arc*139.);
      float grainMask=1.-smoothstep(.7,3.1,fwidth(fiber));
      float comb=1.+.13*sin(arc*162.)+.12*grainMask*sin(fiber);
      float separation=1.-.29*exp(-part*part*3400.)*smoothstep(.155,.218,p.y);
      vec3 rootLight=base*1.21+vec3(.063,.031,.018)*sun*sun
          +vec3(.014,.028,.058)*skyLight*skyLight
          +vec3(.043,.029,.022)*grazing*sun;
      daylight=mix(daylight,rootLight*comb*separation,roots);
      // The curved outer edge picks up blue sky, leaving inner locks dark.
      float edgeSky=smoothstep(.13,.42,p.x)*smoothstep(-.32,.065,p.y);
      daylight+=vec3(.012,.022,.042)*edgeSky*(.18+.82*sheen)*strand;
      daylight+=vec3(.046,.021,.012)*sun*sun*roots*pow(max(0.,comb-.54),2.);
      float sunEdge=pow(max(0.,dot(normal,sunViewDir)),2.)*rim;
      // Keep a broad reflection across each bend, with a cooler edge toward the sky.
      float lift=(1.-roots)*(.35+.65*back);
      daylight+=lift*mix(vec3(.059,.027,.015),vec3(.022,.037,.074),cool)
                *(.17+.49*ribbon+.28*glint)*strand*density;
      daylight+=vec3(.62,.31,.115)*sunEdge*backLight*strand;
      ${veil?'diffuseColor.a*=1.-roots;':''}
     `:eyes?`
      daylight=diffuseColor.rgb*(.56+.48*facing);
      daylight*=1.-.36*smoothstep(.003,.026,localPoint.y);
      float catchlight=pow(max(0.,dot(reflect(-V,normal),normalize(vec3(-.31,.64,.71)))),118.);
      daylight+=vec3(.028,.037,.058)*pow(max(normal.y,0.),3.)+vec3(.14,.12,.09)*catchlight;
     `:`
      // Broad wrapped key, sky bounce and gold backlight.
      vec3 n=normal;
      float key=dot(n,normalize(vec3(-.89,.39,.26)));
      float wrap=smoothstep(-.53,1.,key);
      float edge=pow(max(0.,dot(n,normalize(vec3(-.94,.31,-.15)))),5.);
      float sky=pow(max(0.,dot(n,normalize(vec3(.78,.61,.19)))),3.);
      vec3 diffuse=diffuseColor.rgb;
      vec3 portraitLight=vec3(.345,.328,.473)+vec3(.82,.88,.79)*wrap;
      portraitLight+=vec3(.18,.09,.045)*max(0.,-n.y);
      daylight=diffuse*portraitLight;
      ${skin?`
       vec3 p=localPoint;
       // Warm transmitted sunlight at grazing angles and moving lagoon fill.
       float through=backLight*pow(1.-facing,2.5)*smoothstep(-.32,.5,dot(n,sunViewDir));
       float bounce=smoothstep(.05,.89,-n.y);
       daylight+=vec3(.62,.165,.049)*through;
       daylight+=vec3(.008,.038,.046)*bounce*(.72+.28*sin(landPoint.z*3.+landPoint.x*4.));
       // Broad skin lobe with a tighter reflection over the nose and brow.
       // The warm terminator follows the key as the head turns.
       float scatter=exp(-5.8*(key+.12)*(key+.12))*(1.-.42*facing);
       daylight+=diffuse*vec3(.138,.046,.028)*scatter;
       vec3 halfSkin=normalize(V+normalize(vec3(-.78,.53,.33)));
       float spec=max(0.,dot(n,halfSkin));
       float gloss=pow(spec,13.);
       float oil=0.18;
       ${face?`
        vec2 bridge=vec2(p.x/.037,(p.y+.032)/.059);
        vec2 browPlane=vec2(p.x/.087,(p.y-.088)/.044);
        oil+=.66*exp(-dot(bridge,bridge))+.29*exp(-dot(browPlane,browPlane));
       `:''}
       daylight+=vec3(.105,.086,.074)*oil*pow(spec,51.)*wrap;
       daylight+=diffuse*vec3(.025,.083,.135)*smoothstep(.18,.95,n.x);
       daylight+=vec3(.036,.026,.021)*gloss+vec3(.024,.026,.064)*sky;
       daylight+=vec3(.94,.51,.22)*edge+vec3(.33,.135,.053)*rim*wrap;
       ${face?`
        float x=abs(p.x),y=p.y;
        float warmth=pow(1.-facing,3.)*smoothstep(-.6,.55,key);
        daylight+=vec3(.094,.025,.009)*warmth;
        float temples=smoothstep(.11,.163,x+.4*max(y,0.));
        float occlusion=1.-.25*temples-.42*smoothstep(.11,.165,y);
        daylight*=max(.38,occlusion);
        vec2 socket=vec2((x-.076)/.051,(y-.018)/.028);
        daylight*=1.-.31*exp(-dot(socket,socket));
        vec2 mouth=vec2(x/.065,(y+.108)/.026);
        daylight*=1.-.21*exp(-dot(mouth,mouth));
        vec2 underNose=vec2(x/.036,(y+.067)/.009);
        daylight*=1.-.28*exp(-dot(underNose,underNose));
        vec2 wing=vec2((x-.031)/.012,(y+.054)/.008);
        daylight+=vec3(.035,.014,.006)*exp(-dot(wing,wing));
        vec2 dimple=vec2((x-.062)/.011,(y+.092)/.009);
        daylight*=1.-.19*exp(-dot(dimple,dimple));
        vec2 cheekUV=vec2((x-.094)/.045,(y+.048)/.030);
        float cheek=exp(-dot(cheekUV,cheekUV));
        daylight*=mix(vec3(1.),vec3(1.045,.95,.95),cheek);
        daylight+=vec3(.039,.017,.009)*exp(-900.*dot(p.xy-vec2(-.069,-.047),p.xy-vec2(-.069,-.047)));
        daylight+=vec3(.048,.026,.016)*exp(-pow(abs(p.x+.017)/.022,2.)-pow(abs(y+.051)/.012,2.));
        daylight+=vec3(.018,.009,.006)*exp(-pow(abs(x-.086)/.045,2.)-pow(abs(y+.044)/.03,2.));
       `:`
        daylight*=1.-.56*smoothstep(.372,.485,p.y)*(1.-smoothstep(.074,.177,abs(p.x)));
        // Only the torso behind the woven border receives its contact shadow.
        daylight*=1.-.28*(1.-smoothstep(.15,.202,abs(p.x)))*(1.-smoothstep(.34,.371,p.y));
        daylight*=1.-.19*exp(-dot((p.xy-vec2(0.,.36))*vec2(21.,38.),(p.xy-vec2(0.,.36))*vec2(21.,38.)));
       `}
      `:`
       daylight+=diffuse*edge*.66;
       ${lips?`
        daylight=mix(daylight,vec3(.227,.058,.045),.18);
        daylight+=vec3(.062,.040,.033)*pow(max(0.,dot(normal,normalize(vec3(-.22,.42,.88)))),9.);
       `:''}
      `}
     `}
     daylight*=mix(vec3(.65,.74,.89),vec3(1.),direct);
     vec3 night=outgoingLight+diffuseColor.rgb*vec3(.19,.2,.28);
     night+=vec3(.032,.073,.12)*rim*max(normal.y,0.);
     outgoingLight=mix(daylight,night,storm);
     #include <opaque_fragment>
    `)
   }
  })
  const body=scene.getObjectByName('Body')
  if(body instanceof T.Mesh){
   bind(body)
   body.position.set(0,0,0)
   torso.add(body)
   proxy.visible=false
  }
  const cloth=scene.getObjectByName('Tapa')
  if(cloth){
   cloth.position.set(0,0,0)
   torso.add(cloth)
  }
  if(fallback){
   head.remove(fallback.head)
   fallback.head.traverse(o=>{
    if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
   })
   fallback=undefined
  }
  head.add(scene)
 },undefined,error=>{
  head.userData.loadFailed=true
  console.warn('Using fallback portrait',error)
 })
 return {head,animate(t:number,turn:number,dt:number,speed:number,shot?:number){
  time.value=t
  const beat=(shot??t)%6.8
  const pulse=(at:number,width:number)=>Math.exp(-(((beat-at)/width)**2))
  const lid=beat<2.8?.062:.118
  const blink=Math.max(pulse(2.8,lid),pulse(5.7,.082),.84*pulse(5.97,.065))
  head.rotation.z=-.034+.024*Math.sin(t*1.17)-.192*pulse(1.75,1.12)-.085*turn
  // The brows anticipate a glance. The lips close before the cheeks settle.
  const alert=Math.min(1,storm.value*.88+Math.abs(turn)*.64)
  const resolve=Math.min(.94,.54*pulse(3.43,.51)+alert*.75)
  const ease=1-resolve
  const question=ease*(.77*pulse(1.39,.61)+.16*pulse(4.38,.5))
  const curiosity=ease*(.09+.55*pulse(1.66,.72)+.62*pulse(4.65,.72))
  const grin=ease*.63*pulse(1.88,.58)
  const soft=(ease-grin)*(.19+.57*pulse(2.52,.54)+.64*pulse(4.97,.92))
  const cheek=Math.min(1,.91*grin+.59*soft)
  gaze.value.set(.009-.057*turn+.02*Math.tanh(4*Math.sin(t*1.23)),.046+.019*Math.sin(t*1.5))
  if(shot!==undefined){
   // A quick look toward the horizon precedes the head turn.
   const glance=T.MathUtils.smootherstep(shot,7.64,7.88)-T.MathUtils.smootherstep(shot,10.38,10.66)
   const follow=T.MathUtils.smootherstep(shot,7.78,8.52)-T.MathUtils.smootherstep(shot,10.53,11.34)
   gaze.value.set(.016+.035*glance,.058+.014*glance-.056*pulse(2.95,.32))
   head.rotation.z-=.057*pulse(1.82,.67)
   head.rotation.y+=.143*follow
   head.rotation.x+=.129*follow+.083*pulse(2.96,.39)-.045*pulse(4.86,.61)
  }
  breeze.value=simulation.update(t,dt,head.rotation.y+torso.rotation.y,turn,speed,storm.value)
  for(const mesh of expressions){
   const keys=mesh.morphTargetDictionary!,weights=mesh.morphTargetInfluences!
   if(keys.Blink!==undefined)weights[keys.Blink]=blink
   if(keys.Grin!==undefined){
    const eyelid=keys.Blink!==undefined||mesh.name.startsWith('Waterline')
    const id=head.userData.vowel
    const aperture=id===21?.01:id===2?.86:id===4?.62:id===6?.51:.24
    const strength=mesh.name==='Face'||eyelid?cheek:id?T.MathUtils.damp(weights[keys.Grin],aperture,23,dt):grin
    weights[keys.Grin]=eyelid?strength*(1-blink):strength
   }
   if(keys.Resolve!==undefined)weights[keys.Resolve]=resolve*(keys.Blink!==undefined||mesh.name.startsWith('Waterline')?1-blink:1)
   if(keys.SoftSmile!==undefined)weights[keys.SoftSmile]=soft
   if(keys.Question!==undefined)weights[keys.Question]=question
   if(keys.Curious!==undefined)weights[keys.Curious]=curiosity
  }
  fallback?.animate(t,turn)
 }}
}
