// A small orbiting inspection camera for the already-rendered virtual model.
// No GPS, device camera, teleportation, or world changes.
import * as T from 'three';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const round=n=>Math.round(n*1000)/1000;
export function orbitPose(focus,baseAzimuth,{azimuth=0,elevation=35,distance=4}={}){
 const yaw=baseAzimuth+clamp(Number(azimuth)||0,-180,180)*Math.PI/180;
 const pitch=clamp(Number(elevation)||0,8,88)*Math.PI/180;
 const radius=clamp(Number(distance)||4,1.5,7);
 const offset=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(radius);
 return {position:focus.clone().add(offset),focus:focus.clone(),radius,yaw,pitch};
}
// Keep the camera on the visible side of opaque geometry; never hide roofs or walls.
export function constrainOrbit(world,pose){
 const direction=pose.position.clone().sub(pose.focus).normalize();
 const start=pose.focus.clone().addScaledVector(direction,.13);
 const ray=new T.Raycaster(start,direction,0,Math.max(0,pose.radius-.13));
 const meshes=[];
 world.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.name.toLowerCase().includes('sky'))return;
  for(let p=o.parent;p&&p!==world;p=p.parent)if(p.isCamera||p.isSkinnedMesh)return;
  const ms=Array.isArray(o.material)?o.material:[o.material];
  if(ms.some(m=>m&&m.visible!==false&&!m.transparent&&m.opacity>=.6))meshes.push(o);
 });
 const hit=ray.intersectObjects(meshes,false)[0];
 if(hit)pose.position.copy(start).addScaledVector(direction,Math.max(.08,hit.distance-.18));
 return pose;
}
export function markerOrbitCamera(original,world,focus,baseAzimuth,settings){
 const pose=constrainOrbit(world,orbitPose(focus,baseAzimuth,settings));
 const camera=original.clone(false);camera.position.copy(pose.position);camera.lookAt(pose.focus);camera.updateMatrixWorld(true);
 return {camera,focus:{x:round(focus.x),y:round(focus.y),z:round(focus.z)},view:{mode:'virtual-orbit',azimuth:Math.round(settings.azimuth),elevation:Math.round(settings.elevation),distance:round(camera.position.distanceTo(focus))}};
}
