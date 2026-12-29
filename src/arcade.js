import * as T from 'three'
import {createVehicle,newVehicleState,stepVehicle,makeDriveSound,makeSkids} from './vehicles.js'
import './arcade.css'
import {orbitView,driveLook} from './driveCamera.js'
import {campusStep,parkNear,clearExit,nearestVehicle} from './campusDrive.js'
const $=id=>document.getElementById(id)
export function createArcade(renderer,{onEnter,onExit,campus}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.06,220),bounds={minX:-37,maxX:37,minZ:-43,maxZ:43}
 scene.background=new T.Color(0xbcd6dc);scene.fog=new T.Fog(0xbcd6dc,85,155)
 const hemi=new T.HemisphereLight(0xf1faff,0xa4a181,2.2);scene.add(hemi)
 const light=new T.DirectionalLight(0xffecce,2.25);light.position.set(-22,36,18);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-43,right:43,top:48,bottom:-48,near:1,far:110});scene.add(light)
 const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness})
 const road=mat(0x555d60),curb=mat(0xe0ddd1),white=mat(0xf6f5dd),green=mat(0x4b7668),amber=mat(0xcfa65a),brick=mat(0xaa9f8b),steel=mat(0x2d414c),black=mat(0x1b292b),blue=mat(0x2887bc),orange=mat(0xef9b42)
 const box=(p,x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 box(scene,0,-.13,0,86,.26,98,road)
 for(const x of [-40,40])box(scene,x,.17,0,.34,.34,92,curb)
 for(const z of [-46,46])box(scene,0,.17,z,80,.34,.34,curb)
 for(let z=-41;z<43;z+=5)box(scene,0,.012,z,.13,.018,2.6,white)
 for(let x=-35;x<36;x+=3){box(scene,x,.03,-39,1.8,.025,.12,white);box(scene,x,.03,39,1.8,.025,.12,white)}
 for(const x of [-35,35])for(let z=-39;z<=39;z+=7){box(scene,x,.07,z,.12,.08,2.8,amber)}
 // Practice lot is fictional, not the real campus or a location of real people.
 for(let i=0;i<5;i++){const x=-36+i*18;box(scene,x,1.8,-48,15,3.6,1.4,brick);for(let j=-5;j<=5;j+=2.5)box(scene,x+j,2.0,-47.22,1.62,1.0,.12,steel)}
 box(scene,0,2.2,47.5,33,4.4,1.25,brick)
 for(const x of [-25,25]){box(scene,x,1.7,48,14,3.4,2,brick)}
 for(const x of [-38,38])for(let z=-40;z<45;z+=20){box(scene,x,2.4,z,.10,4.8,.10,steel);box(scene,x,4.9,z,.65,.13,.24,white)}
 function sign(text,x,z,y,w){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#1d312e';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#ddb66a';ctx.lineWidth=10;ctx.strokeRect(15,15,994,226);ctx.fillStyle='#f3e6bb';ctx.font='bold 58px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,132);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const o=new T.Mesh(new T.PlaneGeometry(w,w/4),m);o.position.set(x,y,z);scene.add(o)
 }
 sign('UOT | ARCADE TRAINING',0,-47,3.9,13);sign('ساحة قيادة وتدريب خيالية',0,46.7,3.0,13)
 const car=createVehicle(campus.scene,'car'),bike=createVehicle(campus.scene,'bike'),sound=makeDriveSound(),skids=makeSkids(campus.scene);
 const practiceCar=createVehicle(scene,'car'),practiceBike=createVehicle(scene,'bike'),practiceSkids=makeSkids(scene);
 const models={car,bike},parked={};
 function obstacles(exclude){const all=campus.obstacles();for(const type of ['car','bike'])if(type!==exclude&&parked[type]){const s=parked[type];all.push({x:s.x,z:s.z,w:Math.abs(Math.cos(s.yaw))*(type==='car'?1.9:.7)+Math.abs(Math.sin(s.yaw))*(type==='car'?4.5:2.2),d:Math.abs(Math.sin(s.yaw))*(type==='car'?1.9:.7)+Math.abs(Math.cos(s.yaw))*(type==='car'?4.5:2.2)})}return all}
 function place(type){const s=parkNear(type,type==='car'?17.5:13.5,57.4,obstacles(type));if(!s)return null;parked[type]=s;let v=models[type];v.root.visible=true;v.update(s,0,false);v.root.position.y=campus.ground(s)+.04;return s}
 place('car');place('bike');

 let exitRequested=false,returnSpot=null,freeCamera=true,orbit={azimuth:0,elevation:.42},drivePointer=null;
 let active=false,mode='car',practice=false,state=newVehicleState(-5,25,0),keys=new Set(),camInit=false,score=0,shots=0,yaw=0,pitch=0,pos=new T.Vector3(0,1.65,12),lastShot=0
 const camPos=new T.Vector3(),camAim=new T.Vector3()
 const robotGroup=new T.Group();scene.add(robotGroup)
 // Brightly colored fictional, non-human training robots: hits tag them, never kill.
 const robots=[]
 for(let i=0;i<9;i++){
  const g=new T.Group();robotGroup.add(g);const color=i%3===0?blue:i%3===1?orange:green
  box(g,0,.78,0,.64,.80,.49,color);box(g,0,1.34,0,.48,.38,.46,white);box(g,0,1.36,.241,.37,.14,.04,black)
  for(const x of [-.11,.11])box(g,x,1.36,.27,.08,.055,.03,blue)
  box(g,-.41,.76,0,.12,.46,.14,steel);box(g,.41,.76,0,.12,.46,.14,steel)
  for(const x of [-.18,.18]){box(g,x,.28,0,.18,.42,.19,steel);box(g,x,.09,.08,.22,.10,.30,black)}
  const badge=new T.Mesh(new T.CircleGeometry(.16,20),new T.MeshBasicMaterial({color:0xfcdf88,side:T.DoubleSide}));badge.position.set(0,.88,.251);g.add(badge)
  const bx=(i%3-1)*4.5,bz=-4-Math.floor(i/3)*6.3;g.position.set(bx,0,bz);robots.push({g,bx,bz,phase:i*1.4,tag:0})
 }
 const tags=[];for(let i=0;i<32;i++){const b=new T.Mesh(new T.SphereGeometry(.1,7,6),new T.MeshBasicMaterial({color:0xe8c643}));b.visible=false;scene.add(b);tags.push({b,v:new T.Vector3(),life:0})}
 robotGroup.visible=false
 function setMode(m,practiceMode=false){
  if(active&&mode&&mode!=='tag'&&!practice&&parked[mode]){returnSpot=clearExit(state,obstacles(mode),mode)||returnSpot;parked[mode]=state;state.vx=state.vz=0;state.speed=0;models[mode].update(state,0,false)}
  exitRequested=false;mode=m;practice=practiceMode;orbit={azimuth:0,elevation:.42};freeCamera=m!=='tag';document.body.classList.toggle('drive-free-camera',freeCamera);$('arcadeCamera').hidden=m==='tag';$('arcadeCenterTop').hidden=m==='tag';$('arcadeCamera').textContent='كامرة حرة';$('arcadeCameraTouch').lastElementChild.textContent='كامرة حرة';$('arcadeExitTouch').lastElementChild.textContent='نزول';if(m==='tag'&&document.pointerLockElement===renderer.domElement)document.exitPointerLock();$('arcadeExit').textContent='نزول';$('arcadeMessage').textContent='';$('arcadeMode').textContent=m==='tag'?'تحدي ألوان خيالي':(m==='car'?'سيارة':'ماطور')+(practice?' · حلبة تدريب':' · داخل الجامعة');
  $('arcadeSpeed').hidden=m==='tag';$('arcadeTagScore').hidden=m!=='tag';$('arcadeDriveControls').hidden=m==='tag';$('arcadeTagControls').hidden=m!=='tag';$('arcadeAim').hidden=m!=='tag';keys.clear();practiceSkids.clear();camInit=false;
  if(m==='tag'){sound.stop();state=newVehicleState();camera.parent?.remove(camera);scene.add(camera);pos.set(0,1.65,12);yaw=pitch=0;score=shots=0;for(const r of robots){r.tag=0;r.g.visible=true};$('tagPoints').textContent='0';$('tagShots').textContent='0'}
  else if(practice){state=newVehicleState(-5,25,0);camera.parent?.remove(camera);scene.add(camera);sound.start()}
  else{state=parked[m]||place(m);if(!state){practice=true;state=newVehicleState(-5,25,0);$('arcadeMode').textContent='ساحة التدريب · لا يتوفر موقف خال';scene.add(camera)}else{state.vx=state.vz=0;state.speed=0;campus.scene.add(camera)}sound.start()}
  practiceCar.root.visible=practice&&m==='car';practiceBike.root.visible=practice&&m==='bike';robotGroup.visible=m==='tag';
  for(const type of ['car','bike'])models[type].root.visible=!!parked[type];
  for(const b of document.querySelectorAll('[data-arcade-mode]'))b.classList.toggle('selected',b.dataset.arcadeMode===m&&!practice);
  $('arcadePractice').classList.toggle('selected',practice)
 }
 function enter(m='car'){if(active||!parked[m]||!campus.canEnter()||nearestVehicle(campus.player(),parked,3.2)?.type!==m)return;mode=null;practice=false;returnSpot=clearExit(parked[m],obstacles(m),m);exitRequested=false;active=true;onEnter(m);document.body.classList.add('arcade-active');$('arcade').hidden=false;renderer.shadowMap.autoUpdate=true;setMode(m)}
 function exit(){
  if(!active)return;let dest=returnSpot;
  if(mode!=='tag'&&!practice&&parked[mode]){
   if(state.speed>.45){exitRequested=true;keys.clear();$('arcadeExit').textContent='يتوقف…';$('arcadeExitTouch').lastElementChild.textContent='يتوقف…';$('arcadeMessage').textContent='السيارة تتوقف قبل النزول';return}
   dest=clearExit(state,obstacles(mode),mode);
   if(!dest){exitRequested=false;$('arcadeExit').textContent='نزول';$('arcadeExitTouch').lastElementChild.textContent='نزول';$('arcadeMessage').textContent='حرّك المركبة لمكان أوسع حتى تنزل';return}
   parked[mode]=state;state.vx=state.vz=0;state.speed=0;models[mode].update(state,0,false);
  }
  if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();document.body.classList.remove('drive-free-camera');drivePointer=null;
  exitRequested=false;sound.stop();keys.clear();active=false;$('arcade').hidden=true;document.body.classList.remove('arcade-active');renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;onExit(dest);
 }
 function parking(){const near=nearestVehicle(campus.player(),parked,3.2)||nearestVehicle(campus.player(),{car:parked.car})||nearestVehicle(campus.player(),parked);if(near)campus.parkingHint(near,clearExit(near.state,obstacles(near.type),near.type));}
 $('arcadeOpen').onclick=parking;$('arcadeLaunch').onclick=parking;$('arcadeExit').onclick=exit;$('arcadeExitTouch').onclick=exit;
 $('arcadeReset').onclick=()=>{if(mode!=='tag'&&!practice){$('arcadeMessage').textContent='انزل أولاً، ثم اركب المركبة من الحرم';return}setMode(mode,practice)};
 $('arcadeMute').onclick=()=>{$('arcadeMute').textContent=sound.toggle()?'الصوت شغال':'الصوت صامت'};
 function toggleCamera(){if(!active||mode==='tag')return;freeCamera=!freeCamera;orbit={azimuth:0,elevation:.42};document.body.classList.toggle('drive-free-camera',freeCamera);$('arcadeCamera').textContent=freeCamera?'كامرة حرة':'كامرة تتبع';$('arcadeCameraTouch').lastElementChild.textContent=freeCamera?'كامرة حرة':'كامرة تتبع';if(!freeCamera&&document.pointerLockElement===renderer.domElement)document.exitPointerLock()}
 $('arcadeCamera').onclick=toggleCamera;$('arcadeCameraTouch').onclick=toggleCamera;function centerCamera(){orbit={azimuth:0,elevation:.42};camInit=false} $('arcadeCenterTop').onclick=centerCamera;$('arcadeCenterTouch').onclick=centerCamera;

 for(const b of document.querySelectorAll('[data-arcade-mode]'))b.onclick=()=>{const next=b.dataset.arcadeMode;if(next!=='tag'&&!practice&&mode!=='tag'&&next!==mode){$('arcadeMessage').textContent='انزل من المركبة الحالية واركب الثانية';return}if(next==='tag'){if(!practice&&mode!=='tag'&&state.speed>.45){$('arcadeMessage').textContent='أوقف السيارة قبل تبديل الوضع';return}setMode(next)}else if(practice||mode==='tag'){setMode(next,true)}else return};
 $('arcadePractice').onclick=()=>{if(!practice&&mode!=='tag'&&state.speed>.45){$('arcadeMessage').textContent='أوقف السيارة قبل دخول الحلبة';return}setMode(mode==='bike'?'bike':'car',true)}
 for(const b of document.querySelectorAll('[data-arcade-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.arcadeKey);b.classList.add('held')};for(const e of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(e,()=>{keys.delete(b.dataset.arcadeKey);b.classList.remove('held')})}
 const controls={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'drift'}
 window.addEventListener('keydown',e=>{if(!active)return;e.stopImmediatePropagation();const k=controls[e.code];if(k){e.preventDefault();keys.add(k)}if(e.code==='KeyV'&&!e.repeat)toggleCamera();if(e.code==='KeyX'&&!e.repeat)centerCamera();if(e.code==='Escape'||(e.code==='KeyE'&&mode!=='tag'&&!e.repeat))exit();if(e.code==='KeyE'&&mode==='tag'&&!e.repeat)shoot()},true)
 window.addEventListener('keyup',e=>{const k=controls[e.code];if(k)keys.delete(k)},true);window.addEventListener('blur',()=>keys.clear())
 let pointer=null;const canvas=renderer.domElement;
 // Mobile drag, desktop mouse lock (on click), and unlocked desktop movement.
 canvas.addEventListener('pointerdown',e=>{if(!active||mode==='tag'||!freeCamera)return;if(e.pointerType==='mouse'){try{Promise.resolve(canvas.requestPointerLock()).catch(()=>{})}catch{};return}drivePointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)},true);
 canvas.addEventListener('pointermove',e=>{if(!active||mode==='tag'||!freeCamera)return;if(e.pointerType==='mouse'){if(document.pointerLockElement!==canvas)orbit=driveLook(orbit,e.movementX||0,e.movementY||0,false);return}if(drivePointer?.id!==e.pointerId)return;orbit=driveLook(orbit,e.clientX-drivePointer.x,e.clientY-drivePointer.y,true);drivePointer.x=e.clientX;drivePointer.y=e.clientY},true);
 document.addEventListener('mousemove',e=>{if(active&&mode!=='tag'&&freeCamera&&document.pointerLockElement===canvas)orbit=driveLook(orbit,e.movementX,e.movementY,false)},true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>drivePointer=null);

 canvas.addEventListener('pointerdown',e=>{if(!active||mode!=='tag')return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};canvas.setPointerCapture(e.pointerId)},true)
 canvas.addEventListener('pointermove',e=>{if(!active||mode!=='tag'||pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;pointer.d+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.0049;pitch=T.MathUtils.clamp(pitch-dy*.0048,-.85,.85)},true)
 canvas.addEventListener('pointerup',e=>{if(active&&mode==='tag'&&pointer?.id===e.pointerId){if(pointer.d<8)shoot();pointer=null}},true)
 $('arcadeShoot').onclick=()=>shoot()
 function shoot(){
  if(!active||mode!=='tag'||performance.now()-lastShot<170)return;lastShot=performance.now();shots++;$('tagShots').textContent=shots
  const dir=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  let best=null,dist=35;for(const r of robots){if(r.tag>0)continue;const center=r.g.position.clone().add(new T.Vector3(0,.88,0)),delta=center.sub(pos),t=delta.dot(dir);if(t<.2||t>dist)continue;const off=delta.addScaledVector(dir,-t);if(off.length()<.63){best=r;dist=t}}
  if(best){best.tag=2.7;score+=100;$('tagPoints').textContent=score;$('arcadeAim').classList.add('hit');setTimeout(()=>$('arcadeAim').classList.remove('hit'),160)}
  const tracer=tags.find(v=>v.life<=0);if(tracer){tracer.b.visible=true;tracer.b.position.copy(pos).addScaledVector(dir,.5);tracer.v.copy(dir).multiplyScalar(20);tracer.life=Math.min(1.0,dist/20)}
  try{const C=window.AudioContext||window.webkitAudioContext,ctx=shoot.ctx||(shoot.ctx=new C);ctx.resume();let o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(420,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(100,ctx.currentTime+.075);g.gain.setValueAtTime(.09,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.1)}catch{}
 }
 // Stylized toy blaster in-camera: bright foam colors, no real weapon geometry.
 const toy=new T.Group();camera.add(toy);box(toy,.30,-.25,-.65,.20,.14,.27,orange);box(toy,.30,-.24,-.81,.13,.10,.15,blue);box(toy,.30,-.37,-.60,.10,.16,.13,orange);toy.visible=false;scene.add(camera)
 let elapsed=0
 function frame(dt){
  if(!active)return false
  const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;if(w&&h&&Math.abs(camera.aspect-w/h)>.001){camera.aspect=w/h;camera.updateProjectionMatrix()}
  elapsed+=dt
  if(mode==='tag'){
   const a=(keys.has('right')?1:0)-(keys.has('left')?1:0),b=(keys.has('back')?1:0)-(keys.has('forward')?1:0),len=Math.hypot(a,b)||1;
   pos.x=T.MathUtils.clamp(pos.x+(a*Math.cos(yaw)+b*Math.sin(yaw))*dt*3.6/len,-31,31);pos.z=T.MathUtils.clamp(pos.z+(-a*Math.sin(yaw)+b*Math.cos(yaw))*dt*3.6/len,-30,31);camera.position.copy(pos);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);toy.visible=true
   for(const r of robots){r.tag=Math.max(0,r.tag-dt);r.g.visible=r.tag<=0;r.g.position.x=r.bx+Math.sin(elapsed*.65+r.phase)*1.35;r.g.position.z=r.bz+Math.cos(elapsed*.48+r.phase)*.55;r.g.rotation.y=Math.sin(elapsed+r.phase)*.15}
   for(const t of tags){if(t.life>0){t.life-=dt;t.b.position.addScaledVector(t.v,dt);if(t.life<=0)t.b.visible=false}}
  }else{
   toy.visible=false;const i=exitRequested?{steer:0,gas:0,brake:1,drift:false}:{steer:(keys.has('right')?1:0)-(keys.has('left')?1:0),gas:keys.has('forward')?1:0,brake:keys.has('back')?1:0,drift:keys.has('drift')};
   const v=practice?(mode==='car'?practiceCar:practiceBike):models[mode];
   if(practice)stepVehicle(state,i,bounds,dt,mode);else{campus.update(dt,state);const obs=obstacles(mode);for(let j=0;j<Math.max(1,Math.ceil(dt/.015));j++)campusStep(state,i,obs,dt/Math.max(1,Math.ceil(dt/.015)),mode);parked[mode]=state}
   if(exitRequested&&state.speed<=.45){exit();if(!active)return true}
   v.update(state,dt,true);if(!practice)v.root.position.y=campus.ground(state)+.04;sound.update(state);(practice?practiceSkids:skids).update(state,dt,practice?.015:campus.ground(state)+.013);$('arcadeKph').textContent=Math.round(state.speed*3.6);$('arcadeDrift').textContent=Math.floor(state.score)
   const orbitPose=orbitView(state,freeCamera?orbit.azimuth:0,freeCamera?orbit.elevation:.42),g=new T.Vector3(...orbitPose.position),aim=new T.Vector3(...orbitPose.target)
   if(!camInit){camInit=true;camPos.copy(g);camAim.copy(aim)}else{camPos.lerp(g,1-Math.exp(-dt*5.6));camAim.lerp(aim,1-Math.exp(-dt*8))}
   camera.position.copy(camPos);camera.lookAt(camAim);camera.updateMatrixWorld();if(!practice)campus.prepare(camera)
  }
  renderer.render(mode==='tag'||practice?scene:campus.scene,camera);return true
 }
 return {get active(){return active},get parkedObstacles(){return ['car','bike'].filter(t=>parked[t]).map(t=>{let s=parked[t];return {x:s.x,z:s.z,w:Math.abs(Math.cos(s.yaw))*(t==='car'?2.1:.9)+Math.abs(Math.sin(s.yaw))*(t==='car'?4.6:2.3),d:Math.abs(Math.sin(s.yaw))*(t==='car'?2.1:.9)+Math.abs(Math.cos(s.yaw))*(t==='car'?4.6:2.3)}})},nearby(p){return nearestVehicle(p,parked,3.2)},enter,exit,frame}
}
