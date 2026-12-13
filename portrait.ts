import * as T from 'three'
import {surface} from './sculpt'
import {storm} from './ocean'
import {flowingHair} from './tresses'

const V=T.Vector3
const bell=(x:number,y:number)=>Math.exp(-x*x-y*y)
// Horizontal sections in head space, interpolated smoothly from chin to crown.
// Height, half width, front depth, back depth.
const sections=[
 [-.18,.002,.092,.004],[-.171,.046,.117,.032],[-.148,.086,.133,.076],
 [-.11,.122,.144,.115],[-.064,.147,.153,.14],[-.028,.156,.155,.154],
 [.022,.157,.156,.17],[.087,.149,.149,.17],[.141,.128,.126,.14],
 [.186,.084,.084,.093],[.207,.002,.002,.002]
]
function section(y:number,k:number){
 let i=0
 while(i<sections.length-2&&sections[i+1][0]<y)i++
 const a=sections[i],b=sections[i+1],lo=sections[Math.max(0,i-1)],hi=sections[Math.min(i+2,sections.length-1)]
 const d=b[0]-a[0],u=T.MathUtils.clamp((y-a[0])/d,0,1)
 const m=d*(b[k]-lo[k])/(b[0]-lo[0]),n=d*(hi[k]-a[k])/(hi[0]-a[0])
 return a[k]+u*(1-u)*((1-u)*m-u*n)+u*u*(3-2*u)*(b[k]-a[k])
}
function relief(x:number,y:number){
 x=Math.abs(x)
 return .026*bell(x/.03,(y+.059)/.024) // rounded tip
  +.018*bell(x/.022,(y+.025)/.052)
  +.011*bell((x-.026)/.014,(y+.067)/.012)
  -.004*bell((x-.016)/.01,(y+.074)/.005)
  +.011*bell((x-.087)/.049,(y+.05)/.033)
  -.011*bell((x-.071)/.041,(y-.002)/.024)
  +.006*bell((x-.061)/.057,(y-.035)/.023)
  +.008*bell(x/.055,(y+.101)/.019)
  +.007*bell(x/.046,(y+.145)/.017)
}
function front(x:number,y:number){
 const w=section(y,1)
 return section(y,2)*Math.sqrt(Math.max(0,1-(x/w)**2))+relief(x,y)
}
const facePaint=`
uniform float blink,look,expression,storm;
varying vec3 facial;
float band(float v,float w){return 1.-smoothstep(w-.0007,w+.0007,abs(v));}
float spot(vec2 q){return exp(-dot(q,q));}
vec3 paint(vec3 c){
 if(facial.z<.043)return c;
 vec2 p=facial.xy;
 float x=abs(p.x),y=p.y;
 float cheek=spot(vec2((x-.09)/.05,(y+.053)/.025));
 c=mix(c,vec3(.59,.109,.074),cheek*.36);
 c*=1.-.24*spot(vec2((x-.069)/.05,(y-.012)/.024));
 c*=1.-.19*spot(vec2(x/.033,(y+.074)/.007));
 c=mix(c,vec3(.08,.016,.012),spot(vec2((x-.021)/.007,(y+.071+.14*(x-.021))/.0028))*.9);
 float m=clamp(x/.057,0.,1.);
 float smile=-.105+.012*m*m+expression*.004*m;
 float arch=.014*(1.-m*m)+.003*exp(-pow(abs(m-.32)*6.,2.));
 float mouth=band(m, .989);
 float lips=smoothstep(smile-.015*(1.-m*m)-.001,smile-.015*(1.-m*m)+.001,y)*(1.-smoothstep(smile+arch-.001,smile+arch+.001,y));
 c=mix(c,mix(vec3(.42,.075,.07),vec3(.205,.035,.032),smoothstep(smile-.006,smile+.003,y)),lips*mouth*.85);
 c+=vec3(.087,.044,.025)*spot(vec2(x/.028,(y-smile+.008)/.0035));
 c=mix(c,vec3(.086,.016,.016),band(y-smile,.0018)*mouth);
 // A softly squared inner brow and a tapered outer end.
 float u=clamp((x-.02)/.105,0.,1.);
 float brow=.048+(.009+.006*expression)*exp(-u*9.)+.003*sin(u*4.)-.016*pow(u,5.)-.004*u;
 float thick=(.0084-.003*u)*(1.-smoothstep(.73,1.03,u));
 c=mix(c,vec3(.028,.009,.013),band(y-brow,thick)*smoothstep(.018,.024,x-.38*abs(y-brow))*(1.-step(.125,x)));
 return c;
}
`
export function portrait(){
 const head=new T.Group()
 const uniforms={blink:{value:1},look:{value:0},expression:{value:0},storm}
 const face=surface(192,132,(a,v)=>{
  const y=-.18+.387*v,x=section(y,1)*Math.sin(a),z=Math.cos(a)
  const jaw=T.MathUtils.smoothstep(-y,.145,.18)
  return new V(x,y,z>0?front(x,y):section(y,3)*z+.092*jaw)
 })
 const skin=new T.MeshStandardMaterial({color:0xba694a,roughness:.66})
 skin.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec3 facial;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   facial=position;`)
  shader.fragmentShader=facePaint+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb=paint(diffuseColor.rgb);`).replace('#include <opaque_fragment>',`
   float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
   outgoingLight+=diffuseColor.rgb*mix(vec3(.45,.35,.42),vec3(.19,.2,.28),storm);
   outgoingLight+=vec3(.21,.07,.03)*rim*(1.-storm);
   #include <opaque_fragment>`)
 }
 head.add(new T.Mesh(face,skin))
 for(const s of [-1,1]){
  const ear=new T.Mesh(new T.SphereGeometry(1,20,16),new T.MeshStandardMaterial({color:0xb76241}))
  ear.scale.set(.025,.041,.022);ear.position.set(s*.152,-.041,.008);head.add(ear)
  // Conform the lids to the eye socket, with a separate curved cornea.
  const patch=new T.PlaneGeometry(1,1,56,36)
  const pos=patch.attributes.position,uv=patch.attributes.uv
  for(let i=0;i<pos.count;i++){
   const x=.071+(uv.getX(i)-.5)*.112,y=(uv.getY(i)-.5)*.071-.003
   const q=bell((x-.071)/.037,(y+.004)/.024)
   pos.setXYZ(i,s*x,y,front(x,y)+.00065+.017*q)
  }
  const eye=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,side:{value:s}},
   vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec2 p;uniform float blink,look,side,storm;
   void main(){
    float u=(abs(p.x)-.071)/.044;
    float arch=pow(max(0.,1.-u*u),.72);
    float low=-.008+.003*u-.009*arch;
    float top=low+blink*.04*arch;
    float lash=.004+.002*smoothstep(-1.,.9,u);
    if(abs(u)>1.||p.y<low-.001||p.y>top+lash)discard;
    vec3 c=vec3(.96,.88,.815)*(.46+.47*smoothstep(0.,.021,top-p.y)-.19*u*u);
    vec2 iris=vec2((abs(p.x)-.068)*side-look,p.y+.001);
    float radius=length(iris);
    if(radius<.022){
     float fibers=.045*sin(atan(iris.y,iris.x)*39.);
     c=mix(vec3(.46,.216,.078)+fibers,vec3(.093,.042,.042),smoothstep(-.02,.011,iris.y));
     c*=1.-.58*smoothstep(.017,.022,radius);
     c=mix(vec3(.055,.019,.022),c,smoothstep(.012,.014,radius));
     c+=vec3(.96,.97,1.)*(1.-smoothstep(.0026,.0046,length(iris-vec2(-.006,.008))));
     c+=vec3(.68,.61,.53)*(1.-smoothstep(.001,.0025,length(iris-vec2(.009,-.008))));
    }
    c*=.67+.33*smoothstep(0.,.009,top-p.y);
    c=mix(c,vec3(.09,.038,.051),smoothstep(top-.001,top+.001,p.y));
    if(p.y<low)c=vec3(.31,.14,.12);
    gl_FragColor=vec4(c*mix(vec3(1.),vec3(.61,.71,.84),storm),1.);
   }`})
  head.add(new T.Mesh(patch,eye))
 }
 const hair=flowingHair(head)
 return {head,animate(t:number,turn:number){
  uniforms.blink.value=1-.99*Math.exp(-(((t%4.4)-3.4)**2)/.004)
  uniforms.look.value=-.006+.003*Math.sin(.87*t)-turn*.006
  uniforms.expression.value=.66+.6*Math.sin(1.13*t)
  hair(t,turn)
 }}
}
