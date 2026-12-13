import * as T from 'three'

// A tileable 3D lattice. Filtering interpolates between the eight neighbours.
export function lattice(){
 const n=64,field=new Uint8Array(n**3)
 let seed=1387
 for(let i=0;i<field.length;i++){
  seed=seed*16807%2147483647
  field[i]=seed%256
 }
 const tex=new T.Data3DTexture(field,n,n,n)
 tex.format=T.RedFormat
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}
export const clouds=`
uniform highp sampler3D field;
float volume(vec3 p){
 p=p/64.;
 return texture(field,p).r*.54+texture(field,p*2.13).r*.27
       +texture(field,p*4.6).r*.13+texture(field,p*9.2).r*.06;
}
float density(vec3 p){
 float profile=smoothstep(.85,1.22,p.y)*(1.-smoothstep(1.38,2.28,p.y));
 return max(0.,volume(p*vec3(.81,1.42,.81))+.23*profile-.665);
}
vec3 skyLayer(vec3 sky,vec3 ray,vec3 sun,float t){
 if(ray.y<.034)return sky;
 vec3 drift=vec3(t*.012,0.,t*.003)+vec3(7.,0.,13.);
 float stepSize=1.52/(16.*ray.y);
 vec3 pos=drift+ray*(.85/ray.y+stepSize*.5);
 vec3 lit=vec3(0.);float trans=1.;
 float facing=pow(max(0.,dot(ray,sun)),9.);
 for(int i=0;i<16;i++){
  float fog=density(pos);
  if(fog>.001){
   float above=density(pos+sun*.26+vec3(0.,.17,0.));
   float scatter=exp(-above*7.);
   vec3 tint=mix(vec3(.47,.445,.59),vec3(1.,.845,.66),scatter);
   tint+=vec3(.38,.19,.09)*facing*(1.-smoothstep(.01,.23,fog));
   float opacity=1.-exp(-fog*stepSize*5.);
   lit+=trans*opacity*tint;
   trans*=1.-opacity;
   if(trans<.024)break;
  }
  pos+=ray*stepSize;
 }
 return mix(sky,lit+sky*trans,smoothstep(.034,.19,ray.y));
}
`
