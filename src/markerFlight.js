// Local virtual inspection camera. It never moves the player or changes the scene.
import * as T from 'three';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const limit=7;
export function inspectionMotion(camera,origin,axes,dt,world){
 const d=new T.Vector3();camera.getWorldDirection(d);d.y=0;
 if(d.lengthSq()<.001)d.set(0,0,-1);else d.normalize();
 const right=new T.Vector3(-d.z,0,d.x),step=d.multiplyScalar(axes.forward||0).addScaledVector(right,axes.right||0);
 step.y=axes.up||0;if(step.lengthSq()>1)step.normalize();step.multiplyScalar(2.5*clamp(dt,0,.08));
 if(step.lengthSq()<1e-9)return false;
 const next=camera.position.clone().add(step),relative=next.clone().sub(origin);
 if(relative.length()>limit)next.copy(origin).add(relative.setLength(limit));
 next.y=clamp(next.y,origin.y-1,origin.y+5.5);
 const delta=next.clone().sub(camera.position),distance=delta.length();if(distance<.001)return false;
 // Stop at visible opaque model surfaces. Never pass through walls or ceilings.
 const meshes=[];world.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.name.toLowerCase().includes('sky'))return;
  for(let p=o.parent;p&&p!==world;p=p.parent)if(p.isCamera||p.isSkinnedMesh)return;
  const ms=Array.isArray(o.material)?o.material:[o.material];
  if(ms.some(m=>m&&m.visible!==false&&!m.transparent&&m.opacity>=.6))meshes.push(o)
 });
 const ray=new T.Raycaster(camera.position,delta.clone().normalize(),0,distance+.18);
 const hit=ray.intersectObjects(meshes,false)[0];if(hit)delta.setLength(Math.min(distance,Math.max(0,hit.distance-.18)));
 camera.position.add(delta);camera.updateMatrixWorld(true);return delta.lengthSq()>1e-8;
}
export function createInspectionFlight({root,source,world,render,capture,show,back,onShot}){
 const held=new Set(),pointers=new Map();let cam=null,origin=null,looking=null,yaw=0,pitch=0,dirty=false;
 const keys={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyE:'up',Space:'up',KeyQ:'down',ShiftLeft:'down'};
 const clear=()=>{held.clear();pointers.clear();looking=null};
 function orient(){cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld(true);dirty=true}
 function open(){clear();const original=source();cam=original.clone(false);cam.rotation.reorder('YXZ');origin=cam.position.clone();yaw=cam.rotation.y;pitch=cam.rotation.x;show('droneFlight');dirty=true;render(cam)}
 function close(){clear();cam=null;back()}
 function shot(){if(!cam)return;const result=capture(cam);clear();cam=null;onShot(result)}
 const down=e=>{if(!cam||!keys[e.code])return;e.preventDefault();held.add(keys[e.code])};
 const up=e=>{if(keys[e.code])held.delete(keys[e.code])};
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 root.querySelectorAll('[data-flight-move]').forEach(b=>{b.onpointerdown=e=>{if(!cam)return;e.preventDefault();pointers.set(e.pointerId,b.dataset.flightMove);try{b.setPointerCapture(e.pointerId)}catch{}};for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>pointers.delete(e.pointerId))});
 const look=root.querySelector('#droneLook');
 look.onpointerdown=e=>{if(!cam||looking)return;e.preventDefault();looking={id:e.pointerId,x:e.clientX,y:e.clientY};try{look.setPointerCapture(e.pointerId)}catch{}};
 look.onpointermove=e=>{if(!cam||looking?.id!==e.pointerId)return;const dx=e.clientX-looking.x,dy=e.clientY-looking.y;looking.x=e.clientX;looking.y=e.clientY;yaw-=dx*.004;pitch=clamp(pitch-dy*.004,-1.53,1.25);orient()};
 for(const n of ['pointerup','pointercancel','lostpointercapture'])look.addEventListener(n,e=>{if(looking?.id===e.pointerId)looking=null});
 root.querySelector('#droneFlightShot').onclick=shot;root.querySelector('#droneFlightBack').onclick=close;
 function frame(dt){if(!cam)return;cam.aspect=source().aspect;cam.fov=source().fov;cam.updateProjectionMatrix();const a=new Set([...held,...pointers.values()]);
 const changed=inspectionMotion(cam,origin,{forward:+a.has('forward')-a.has('back'),right:+a.has('right')-a.has('left'),up:+a.has('up')-a.has('down')},dt,world());
 if(changed||dirty){render(cam);dirty=false}
 root.querySelector('#droneFlightRange').textContent='كاميرا المعاينة المحلية · '+cam.position.distanceTo(origin).toFixed(1)+' م'}
 return {open,close,shot,frame,active:()=>!!cam,invalidate:()=>{dirty=true}};
}
