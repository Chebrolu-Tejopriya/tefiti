import * as T from 'three'

// Keep pigment locked to the sculpt while the rig moves.
export function castSurface(mesh:T.Mesh,role:number,clock:{value:number},heat:{value:number},blink:{value:number},gaze:{value:T.Vector2}){
 const mat=mesh.material as T.MeshStandardMaterial
 const skin=mat.name===['9784cc','a95b37','38212a','519643','be7048'][role]
 const hair=mesh.parent?.name==='Crown'
 const hand=role===3&&!!mesh.parent?.name.startsWith('Wrist')
 const face=skin&&(mesh.parent?.name==='Head'||mesh.parent?.name==='Lids')
 if(role===2&&mat.name.startsWith('*'))mat.emissiveIntensity=mat.name==='*ffb419'?3:mat.name==='*ffce84'?3:2.6
 if(role===2)mat.fog=false
 if(role===2&&hair)mesh.scale.y=.83
 if(role===3){
  mat.color.multiplyScalar(1.28)
  if(skin)mat.color.setHex(face?0x81c335:hand?0x609d33:0x489033)
  if(skin||hair)mat.emissive.copy(mat.color).multiplyScalar(face?.21:.24)
  if(mesh.parent?.name==='Smile'){
   mat.color.multiplyScalar(.76)
   mat.emissive.copy(mat.color).multiplyScalar(.27)
  }
 }
 // Clip the cornea to the same arc as the lash rig. The iris stays round
 // during the blink and the surrounding face supplies the closed skin.
 if(role===3&&mesh.parent?.name==='Blink'){
  // The offline sculpt retains its fixed iris layers. In game one corneal
  // surface carries both moving irises, avoiding intersections during glances.
  if(mat.name!=='84b858'){mesh.visible=false;return}
  mat.roughness=.29
  mat.customProgramCacheKey=()=>'island-eye'
  mat.onBeforeCompile=s=>{
   s.uniforms.closure=blink
   s.uniforms.gaze=gaze
   s.vertexShader='varying vec2 eyeXY;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    eyeXY=position.xy;
   `)
   s.fragmentShader='varying vec2 eyeXY;uniform float closure;uniform vec2 gaze;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    float dx=abs(eyeXY.x)-.144;
    float rim=max(0.,1.-dx*dx/(.084*.084));
    float seam=.098*dx-.012*rim*closure;
    float aperture=.038*sqrt(rim)*(1.-closure);
    if(abs(eyeXY.y-seam)>aperture)discard;
   `).replace('#include <opaque_fragment>',`
    vec2 iris=(vec2(sign(eyeXY.x)*(dx+.003),eyeXY.y)-gaze)/.038;
    float r=length(iris),aa=clamp(fwidth(r),.015,.28);
    float ray=atan(iris.y,iris.x);
    float striae=.9+.07*sin(ray*37.+r*8.)+.03*sin(ray*65.);
    vec3 jade=mix(vec3(.008,.045,.03),vec3(.14,.37,.095),clamp(.44-.55*iris.y,0.,1.))*striae;
    jade=mix(vec3(.003,.012,.011),jade,smoothstep(.49-aa,.49+aa,r)*(1.-smoothstep(.72,.98,r)));
    float lidShadow=smoothstep(0.,.025,aperture-eyeXY.y+seam);
    outgoingLight=mix(jade,outgoingLight, smoothstep(.97-aa,.97+aa,r))*(.46+.54*lidShadow);
    float glint=length(iris-vec2(-.26,.24));
    outgoingLight+=vec3(1.65,1.95,1.52)*(1.-smoothstep(.075,.14+aa*.48,glint));
    outgoingLight+=vec3(.06,.12,.105)*exp(-9.*dot(iris+vec2(.38,-.24),iris+vec2(.38,-.24)));
    #include <opaque_fragment>
   `)
  }
  return
 }
 if(!skin&&!hair&&!(role===3&&['205b31','287239'].includes(mat.name)))return
 if(role===2&&!hair){mat.color.setHex(0x120c12);mat.roughness=.91}
 mat.roughness=role===3&&!face?.93:hair?.46:face?.49:.63
 mat.customProgramCacheKey=()=>[role,skin,hair,face,hand].join('/')
 mat.onBeforeCompile=shader=>{
  shader.uniforms.castTime=clock
  shader.uniforms.fireHeat=heat
  const decl='varying vec3 localCast;uniform float castTime,fireHeat;\n'
  shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localCast=position;
   ${role===2&&skin?`
     float crag=sin(position.x*91.+sin(position.y*56.))*sin(position.z*72.+position.y*64.);
     transformed+=normal*crag*${face?'.003':'.009'};
   `:''}
   ${hair&&role!==3?`
    float freeEnd=${role===2?'smoothstep(.24,1.1,position.y)':'1.-smoothstep(-.47,.34,position.y)'};
    float phase=castTime*${role===2?'5.2':'2.2'}+position.y*4.+position.z*2.;
    transformed.x+=freeEnd*(.04*sin(phase)+.022*sin(phase*1.7+position.x*4.));
    transformed.y+=freeEnd*.023*cos(phase+position.x*3.);
    transformed.z+=freeEnd*.033*sin(phase*.82+position.x);
   `:''}
  `)
  // Vary the specular lobe across the T-zone and add a soft backlit edge.
  if(face&&role!==2){
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.58-.17*exp(-85.*cp.x*cp.x)+.095*(fine-.5),.32,.72);
   `).replace('#include <opaque_fragment>',`
    float wrapLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight+=diffuseColor.rgb*vec3(.82,.34,.18)*wrapLight*.48;
    #include <opaque_fragment>
   `)
  }
  shader.fragmentShader=decl+`
   float seedC(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float grainC(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(seedC(i),seedC(i+vec3(1,0,0)),f.x),
      mix(seedC(i+vec3(0,1,0)),seedC(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(seedC(i+vec3(0,0,1)),seedC(i+vec3(1,0,1)),f.x),
      mix(seedC(i+vec3(0,1,1)),seedC(i+vec3(1,1,1)),f.x),f.y),f.z);
   }
   float tintC(vec2 p){return exp(-dot(p,p));}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 cp=localCast;
   float fine=grainC(cp*164.);
   float patchC=grainC(cp*25.);
   ${hair&&role===1?`
    float thread=grainC(cp*vec3(158.,31.,154.));
    diffuseColor.rgb*=.63+.74*thread;
   `:''}
   diffuseColor.rgb*=.87+.15*patchC+.11*fine;
   ${hand?`
     float wrist=smoothstep(-.14,.01,cp.y);
     diffuseColor.rgb*=mix(vec3(1.05,1.,.87),vec3(.46,.74,.83),wrist)*(.83+.18*fine+.22*patchC);
   `:role===3&&!face?`
     float mossC=grainC(cp*63.+patchC);
     diffuseColor.rgb*=mix(vec3(.28,.56,.48),vec3(1.52,1.39,.78),.45*fine+.3*patchC+.25*mossC);
     diffuseColor.rgb+=vec3(.19,.17,.01)*smoothstep(.55,.98,mossC)*fine;
     diffuseColor.rgb+=vec3(.15,.13,.008)*smoothstep(.78,.93,fine);
   `:''}
   ${face?`
    vec2 uvC=vec2(abs(cp.x),cp.y);
    float cheeks=tintC((uvC-vec2(.221,-.101))/vec2(.13,.084));
    float sockets=tintC((uvC-vec2(.167,.073))/vec2(.14,.105));
    diffuseColor.rgb*=1.-.35*sockets-.21*smoothstep(.29,.47,cp.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.21,.73,.72),cheeks);
    ${role===3?`
      float fringe=smoothstep(.215,.416,abs(cp.x))+.72*smoothstep(.106,.268,cp.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.23,.48,.46),clamp(fringe,0.,1.));
      diffuseColor.rgb*=1.-.31*sockets;
      float underNose=tintC((uvC-vec2(.026,-.118))/vec2(.072,.023));
      float chin=tintC((uvC-vec2(.0,-.308))/vec2(.103,.039));
      diffuseColor.rgb*=1.-.24*underNose-.14*chin;
      diffuseColor.rgb+=vec3(.063,.044,.004)*tintC((uvC-vec2(.0,-.074))/vec2(.048,.041));
      diffuseColor.rgb+=vec3(.085,.078,.012)*cheeks*smoothstep(.74,.89,fine);
    `:`diffuseColor.rgb*=1.-cheeks*.32*smoothstep(.72,.89,grainC(cp*86.));`}
   `:''}
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   ${role===3?`
     float sunC=smoothstep(-.22,1.,dot(normal,normalize(vec3(-.78,.56,.57))));
     float edgeC=1.-max(0.,dot(normal,normalize(vViewPosition)));
     totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.16,.94,.38)*sunC+vec3(.18,.45,.48)*edgeC);
   `:''}
   ${role===2?`
     float vein=abs(grainC(cp*14.+.59*patchC+.073*fine)-.5);
     float edge=abs(grainC(cp*39.+.34*fine)-.52);
     float crust=1.-smoothstep(.005,.045+.052*fireHeat,vein);
     float fissure=crust+.38*(1.-smoothstep(.01,.07,edge))*fireHeat;
     float heatC=(.16+2.7*fireHeat)*(.34+patchC)*(.35+fine);
     float lava=fissure*heatC*${face?'.34':'1.'}+crust*.42*smoothstep(80.,330.,length(vViewPosition));
     totalEmissiveRadiance+=${hair?'vec3(2.,.26,.009)*(.33+fine+fireHeat)*smoothstep(.18,.58,cp.y)':'vec3(1.,.017,.002)*lava+vec3(.75,.19,.008)*pow(lava,2.)*.16'};
     totalEmissiveRadiance+=vec3(.07,.015,.008)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*(.35+fine);
   `:''}
  `)
 }
}

