// A visual-only material adjustment for an existing model area.
// No layout, collision, routes, entrances, or security fixtures are modified.
const clamp=n=>Math.max(0,Math.min(1,n));
function band(value,min,max,fade=.28){return clamp((value-min)/fade)*clamp((max-value)/fade)}
export function passageWeight(x,z){return band(x,-10.5,.1,.55)*band(z,5.75,7.9,.23)}
export function hedgeWeight(x,z){return band(x,-7.15,-2.35,.25)*band(z,4.2,6.65,.25)}
export function wallWeight(x,y,z){return band(x,-10.5,.25,.6)*band(z,6.2,8.5,.35)*band(y,-.1,4.2,.45)}
function tintGeometry(mesh,weight,multiplier,normalFilter=()=>true){
 const g=mesh.geometry,p=g?.attributes?.position,c=g?.attributes?.color,n=g?.attributes?.normal;
 if(!p||!c||!n)return 0;
 let count=0;
 for(let i=0;i<p.count;i++){
  if(!normalFilter(n,i))continue;
  const w=weight(p.getX(i),p.getY(i),p.getZ(i));if(w<=0)continue;
  c.setXYZ(i,c.getX(i)*(1+(multiplier[0]-1)*w),c.getY(i)*(1+(multiplier[1]-1)*w),c.getZ(i)*(1+(multiplier[2]-1)*w));count++
 }
 if(count)c.needsUpdate=true;return count
}
export function applyPassageTints(scene,materials){
 let foliage=0,stone=0;
 scene.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||Array.isArray(o.material))return;
  if(o.name==='Hedges'||o.name==='Young shoots'){
   foliage+=tintGeometry(o,(x,y,z)=>hedgeWeight(x,z),[.82,.86,.67]);return
  }
  if(o.material===materials.cream||o.material===materials.stone||o.material?.userData?.limestoneFacade){
   stone+=tintGeometry(o,wallWeight,[.94,.84,.71],(n,i)=>Math.abs(n.getY(i))<.35)
  }
 });return {foliage,stone}
}
// Swap the surface map locally using the existing geometry and its world-sized
// model coordinates. The rest of the shared material is rendered as before.
export function localPaving(material,warm){
 const original=material.onBeforeCompile;
 material.onBeforeCompile=function(shader,renderer){
  original.call(this,shader,renderer);
  shader.uniforms.passageWarmMap={value:warm};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPassageModel;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPassageModel = position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPassageModel;\nuniform sampler2D passageWarmMap;\nfloat passageBand(float v,float a,float b,float f){return clamp((v-a)/f,0.0,1.0)*clamp((b-v)/f,0.0,1.0);}')
  .replace('#include <map_fragment>',[
   '#ifdef USE_MAP',
   'vec4 originalPaver = texture2D(map, vMapUv);',
   'float localPaver = passageBand(vPassageModel.x,-10.5,.1,.55)*passageBand(vPassageModel.z,5.75,7.9,.23);',
   'localPaver *= 1.0-smoothstep(.06,.14,abs(vPassageModel.y));',
   'if(localPaver>0.0){vec4 warmPaver = texture2D(passageWarmMap,vec2(-vPassageModel.z,vPassageModel.x)/2.24); diffuseColor *= mix(originalPaver,warmPaver,localPaver);}else{diffuseColor *= originalPaver;}',
   '#endif'
  ].join('\n'))
 };
 material.customProgramCacheKey=()=> 'localized-paver-v1';
 material.needsUpdate=true
}
