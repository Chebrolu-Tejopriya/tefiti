import * as T from 'three'

// Keep pigment locked to the sculpt while the rig moves.
export function castSurface(mesh:T.Mesh,role:number,clock:{value:number}){
 const mat=mesh.material as T.MeshStandardMaterial
 const skin=mat.name===['9784cc','a95b37','38212a','519643','be7048'][role]
 const hair=mesh.parent?.name==='Crown'
 const face=skin&&(mesh.parent?.name==='Head'||mesh.parent?.name==='Lids')
 if(!skin&&!hair)return
 mat.roughness=hair?.46:face?.49:.63
 mat.customProgramCacheKey=()=>[role,skin,hair,face].join('/')
 mat.onBeforeCompile=shader=>{
  shader.uniforms.castTime=clock
  const decl='varying vec3 localCast;uniform float castTime;\n'
  shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localCast=position;
   ${hair?`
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
   ${role===3?`
     diffuseColor.rgb*=mix(vec3(.42,.65,.48),vec3(1.32,1.24,.8),.55*fine+.45*patchC);
     diffuseColor.rgb+=vec3(.15,.13,.008)*smoothstep(.78,.93,fine);
   `:''}
   ${face?`
    vec2 uvC=vec2(abs(cp.x),cp.y);
    float cheeks=tintC((uvC-vec2(.221,-.101))/vec2(.13,.084));
    float sockets=tintC((uvC-vec2(.167,.073))/vec2(.14,.105));
    diffuseColor.rgb*=1.-.35*sockets-.21*smoothstep(.29,.47,cp.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.21,.73,.72),cheeks);
    diffuseColor.rgb*=1.-cheeks*.32*smoothstep(.72,.89,grainC(cp*86.));
   `:''}
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   ${role===2?`
     float vein=abs(grainC(cp*9.+.46*patchC)-.49);
     float heatC=.42+.95*pow(.5+.5*cos(castTime*3.8),5.);
     totalEmissiveRadiance+=vec3(1.,.115,.006)*heatC*
      ${hair?'(.23+fine)*smoothstep(.15,.72,cp.y)*2.':'(1.-smoothstep(.0,.048,vein))*(.75+patchC)'};
   `:''}
  `)
 }
}

