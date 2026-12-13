import * as T from 'three'

// The sun is fixed during the voyage. Bake all islands once in sun space.
// Its low angle compresses the entire channel into a narrow vertical strip.
const resolution=2048
const depth=new T.DepthTexture(resolution,resolution,T.UnsignedIntType)
const atlas=new T.WebGLRenderTarget(resolution,resolution,{depthTexture:depth})
const transform=new T.Matrix4()
export const shadeUniforms={sunDepth:{value:depth},sunView:{value:transform}}
export const shadeGLSL=`
uniform sampler2D sunDepth;
uniform mat4 sunView;
float canopyLight(vec3 p){
 vec3 q=(sunView*vec4(p,1.)).xyz*.5+.5;
 if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;
 float sum=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float z=textureLod(sunDepth,q.xy+vec2(float(i),float(j))/2048.,0.).x;
  sum+=smoothstep(-.00038,.00038,z-q.z+.00068);
 }
 return sum/9.;
}
`
export function bakeShade(renderer:T.WebGLRenderer,land:T.Object3D[]){
 const camera=new T.OrthographicCamera(-94,94,124,-50,1,850)
 const focus=new T.Vector3(0,0,-238)
 camera.position.copy(focus).addScaledVector(new T.Vector3(.39,.51,-1),460)
 camera.lookAt(focus);camera.updateMatrixWorld()
 transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const scene=new T.Scene()
 const plain=new T.MeshBasicMaterial({side:T.DoubleSide})
 const crowns=new T.ShaderMaterial({
  uniforms:{leaves:{value:null}},side:T.DoubleSide,
  vertexShader:`
   attribute vec3 centerPos; attribute float size;varying vec2 v;
   void main(){
    v=uv;
    vec4 p=modelViewMatrix*vec4(centerPos,1.);
    p.xy+=position.xy*size;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec2 v;uniform sampler2D leaves;
   void main(){if(texture2D(leaves,v).a<.5)discard;gl_FragColor=vec4(1.);}`
 })
 for(const island of land){
  island.updateMatrixWorld()
  island.traverse(o=>{
   if(!(o instanceof T.Mesh)||o.material.transparent)return
   const leaf=o.geometry.hasAttribute('centerPos')
   if(leaf)crowns.uniforms.leaves.value=o.material.uniforms.leaves.value
   const copy=new T.Mesh(o.geometry,leaf?crowns:plain)
   copy.applyMatrix4(o.matrixWorld);scene.add(copy)
  })
 }
 renderer.setRenderTarget(atlas)
 renderer.render(scene,camera)
 renderer.setRenderTarget(null)
 plain.dispose();crowns.dispose()
}
