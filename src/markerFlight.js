// Local virtual inspection camera. It never moves the player or changes the scene.
import * as T from 'three';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const radius=7,roofHeight=16;
export function inspectionColliders(world){
 const meshes=[];world.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.name.toLowerCase().includes('sky'))return;
  for(let p=o.parent;p&&p!==world;p=p.parent)if(p.isCamera||p.isSkinnedMesh)return;
  const ms=Array.isArray(o.material)?o.material:[o.material];
  if(ms.some(m=>m&&m.visible!==false&&!m.transparent&&m.opacity>=.6))meshes.push(o)
 });return meshes
}
export function inspectionMotion(camera,origin,axes,dt,world,{outdoors=true,colliders=null}={}){
 const d=new T.Vector3();camera.getWorldDirection(d);d.y=0;
 if(d.lengthSq()<.000001)d.set(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));else d.normalize();
 const right=new T.Vector3(-d.z,0,d.x),step=d.multiplyScalar(axes.forward||0).addScaledVector(right,axes.right||0);
 if(step.lengthSq()>1)step.normalize();const elapsed=clamp(dt,0,.08);step.multiplyScalar(3.1*elapsed);
 const up=clamp(axes.up||0,-1,1)*4.25*elapsed;
 if(step.lengthSq()<1e-9&&Math.abs(up)<1e-9)return false;
 const meshes=colliders||inspectionColliders(world);let changed=false;
 // Limit horizontal displacement separately from height so climbing does not pull the
 // camera sideways, and diagonal motion can continue along a blocked surface.
 function move(delta){
  const distance=delta.length();if(distance<.0001)return;
  const ray=new T.Raycaster(camera.position,delta.clone().normalize(),0,distance+.18);
  const hit=ray.intersectObjects(meshes,false)[0];if(hit)delta.setLength(Math.min(distance,Math.max(0,hit.distance-.18)));
  if(delta.lengthSq()>1e-8){camera.position.add(delta);changed=true}
 }
 const desired=camera.position.clone().add(step);
 const ox=desired.x-origin.x,oz=desired.z-origin.z,len=Math.hypot(ox,oz);
 if(len>radius){desired.x=origin.x+ox*radius/len;desired.z=origin.z+oz*radius/len}
 const xRoom=Math.sqrt(Math.max(0,radius*radius-(camera.position.z-origin.z)**2));move(new T.Vector3(clamp(desired.x,origin.x-xRoom,origin.x+xRoom)-camera.position.x,0,0));
 const zRoom=Math.sqrt(Math.max(0,radius*radius-(camera.position.x-origin.x)**2));move(new T.Vector3(0,0,clamp(desired.z,origin.z-zRoom,origin.z+zRoom)-camera.position.z));
 const height=clamp(camera.position.y+up,origin.y-1,origin.y+(outdoors?roofHeight:5.5));
 move(new T.Vector3(0,height-camera.position.y,0));
 if(changed)camera.updateMatrixWorld(true);return changed
}
export function createInspectionFlight({root,source,world,render,capture,show,back,onShot,outdoors=()=>true}){
 const held=new Set(),pointers=new Map();let cam=null,origin=null,looking=null,yaw=0,pitch=0,dirty=false,colliders=null,level='',outside=true;
 const keys={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyE:'up',Space:'up',KeyQ:'down',ShiftLeft:'down'};
 const buttons=[...root.querySelectorAll('[data-flight-move]')],look=root.querySelector('#droneLook'),range=root.querySelector('#droneFlightRange');
 function actions(){return new Set([...Array.from(held,k=>keys[k]),...Array.from(pointers.values(),p=>p.move)])}
 function paint(){const active=actions();buttons.forEach(b=>{const on=active.has(b.dataset.flightMove);b.classList.toggle('flight-pressed',on);b.setAttribute('aria-pressed',String(on))})}
 function clear(){held.clear();const active=[...pointers];pointers.clear();const drag=looking;looking=null;for(const [id,p] of active)try{p.button.releasePointerCapture(id)}catch{}if(drag)try{look.releasePointerCapture(drag.id)}catch{}paint()}
 function orient(){cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld(true);dirty=true}
 function open(){clear();const original=source();cam=original.clone(false);cam.rotation.reorder('YXZ');origin=cam.position.clone();yaw=cam.rotation.y;pitch=cam.rotation.x;outside=outdoors();world().updateMatrixWorld(true);colliders=inspectionColliders(world());level='';show('droneFlight');dirty=true;render(cam)}
 function close(){clear();cam=null;colliders=null;back()}
 function shot(){if(!cam)return;const result=capture(cam);clear();cam=null;colliders=null;onShot(result)}
 const down=e=>{if(!cam||!keys[e.code]||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.add(e.code);paint()};
 const up=e=>{if(held.delete(e.code))paint()};
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 const end=e=>{if(pointers.delete(e.pointerId))paint();if(looking?.id===e.pointerId)looking=null};
 for(const n of ['pointerup','pointercancel'])window.addEventListener(n,end,true);
 buttons.forEach(b=>{b.addEventListener('pointerdown',e=>{if(!cam||e.button>0)return;e.preventDefault();pointers.set(e.pointerId,{move:b.dataset.flightMove,button:b});paint();try{b.setPointerCapture(e.pointerId)}catch{}},{passive:false});b.addEventListener('lostpointercapture',end)});
 function startLook(e){if(!cam||pointers.has(e.pointerId)||e.button>0)return;if(looking&&looking.id!==e.pointerId){if(!e.isPrimary)return;try{look.releasePointerCapture(looking.id)}catch{}}looking={id:e.pointerId,x:e.clientX,y:e.clientY};try{look.setPointerCapture(e.pointerId)}catch{}}
 look.addEventListener('pointerdown',e=>{if(!cam)return;e.preventDefault();startLook(e)},{passive:false});
 window.addEventListener('pointermove',e=>{
  if(!cam||pointers.has(e.pointerId))return;
  if(looking?.id!==e.pointerId){if(!looking&&e.target===look&&e.buttons>0)startLook(e);return}
  if(e.pointerType==='mouse'&&e.buttons===0){end(e);return}
  if(e.cancelable)e.preventDefault();const dx=e.clientX-looking.x,dy=e.clientY-looking.y;looking.x=e.clientX;looking.y=e.clientY;
  yaw-=clamp(dx,-120,120)*.004;pitch=clamp(pitch-clamp(dy,-120,120)*.004,-1.55,1.4);orient()
 },{passive:false,capture:true});
 look.addEventListener('lostpointercapture',end);
 root.querySelector('#droneFlightShot').onclick=shot;root.querySelector('#droneFlightBack').onclick=close;
 root.querySelector('#droneDownView').onclick=()=>{if(cam){pitch=-1.50;orient()}};
 root.querySelector('#droneResetView').onclick=()=>{if(cam){const original=source();cam.position.copy(origin);yaw=original.rotation.y;pitch=original.rotation.x;clear();orient()}};
 function frame(dt){if(!cam)return;
 const s=source();if(cam.aspect!==s.aspect||cam.fov!==s.fov){cam.aspect=s.aspect;cam.fov=s.fov;cam.updateProjectionMatrix();dirty=true}
 const a=actions(),changed=inspectionMotion(cam,origin,{forward:+a.has('forward')-a.has('back'),right:+a.has('right')-a.has('left'),up:+a.has('up')-a.has('down')},dt,world(),{outdoors:outside,colliders});
 if(changed||dirty){render(cam);dirty=false}
 const label='الارتفاع: '+(cam.position.y-origin.y).toFixed(1)+' م · معاينة محلية';if(label!==level){range.textContent=label;level=label}
 }
 return {open,close,shot,frame,active:()=>!!cam,invalidate:()=>{dirty=true}};
}
