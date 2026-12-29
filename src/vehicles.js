// Arcade vehicle simulation for fictional game space, not a real driving guide.
import * as T from 'three';
import {vehicleGeometry} from './street.js';
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,approach=(a,b,s,dt)=>lerp(a,b,1-Math.exp(-s*dt));
export function newVehicleState(x=0,z=12,yaw=-Math.PI/2){return {x,z,yaw,vx:0,vz:0,steer:0,throttle:0,slip:0,speed:0,score:0,braking:false}}
export function stepVehicle(s,input,bounds,dt,type='car'){
 dt=clamp(dt,0,.05);
 let turn=clamp(input.steer||0,-1,1),gas=clamp(input.gas||0,0,1),brake=clamp(input.brake||0,0,1),hand=!!input.drift;
 s.steer=approach(s.steer,turn,8,dt);s.throttle=approach(s.throttle,gas,6,dt);
 let fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw);
 let long=s.vx*fx+s.vz*fz,lat=s.vx*rx+s.vz*rz;
 let acc=(type==='bike'?7.5:6.9)*s.throttle;
 if(brake){if(long>0.65)acc-=brake*12;else if(!gas)acc-=brake*4.0}
 if(hand)acc-=Math.sign(long)*1.9;
 long=clamp(long+acc*dt,-7,type==='bike'?24:27);
 long*=Math.exp(-(gas?.19:.60)*dt);
 if(Math.abs(long)<.08&&!gas&&!brake)long=0;
 const rate=(type==='bike'?1.65:1.22)*(hand?1.50:1)*(Math.min(Math.abs(long)/5.5,1))*Math.sign(long);
 // Car body's heading changes first; inertia continues in world space.
 s.yaw+=-s.steer*rate*dt;
 s.vx=fx*long+rx*lat;s.vz=fz*long+rz*lat;
 fx=-Math.sin(s.yaw);fz=-Math.cos(s.yaw);rx=Math.cos(s.yaw);rz=-Math.sin(s.yaw);
 long=s.vx*fx+s.vz*fz;lat=s.vx*rx+s.vz*rz;
 const grip=hand?(type==='bike'?2.4:.95):7.8;lat*=Math.exp(-grip*dt);
 s.vx=fx*long+rx*lat;s.vz=fz*long+rz*lat;
 s.x+=s.vx*dt;s.z+=s.vz*dt;
 let hit=false;if(s.x<bounds.minX||s.x>bounds.maxX){s.x=clamp(s.x,bounds.minX,bounds.maxX);s.vx*=-.14;hit=true}
 if(s.z<bounds.minZ||s.z>bounds.maxZ){s.z=clamp(s.z,bounds.minZ,bounds.maxZ);s.vz*=-.14;hit=true}
 if(hit){s.vx*=.50;s.vz*=.50}
 s.speed=Math.hypot(s.vx,s.vz);s.slip=approach(s.slip,Math.min(1,Math.abs(lat)/3.1)*(s.speed>2.5?1:0),8,dt);
 s.braking=brake>.1||hand;if(hand&&s.slip>.24&&s.speed>3)s.score+=Math.round(s.slip*s.speed*dt*15);
 return s
}
const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.65,...extra});
export function createVehicle(scene,type='car'){
 const root=new T.Group(),body=new T.Group(),wheels=[],mats={paint:material(type==='bike'?0xb92b27:0x182d39,{metalness:.65,roughness:.24}),dark:material(0x191d21,{metalness:.12,roughness:.87}),rubber:material(0x151618,{roughness:1}),glass:material(0x2b3e4c,{metalness:.48,roughness:.16}),trim:material(0xb2b8bd,{metalness:.80,roughness:.27}),lamp:material(0xeaf8ff,{emissive:0xc5e1ff,emissiveIntensity:.7}),red:material(0xd03236,{emissive:0xb70811,emissiveIntensity:.25}),plate:material(0xe2e5d8)};
 root.add(body);scene.add(root);
 const box=(par,x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;par.add(o);return o};
 const round=(par,x,y,z,r,h,m,axis='y')=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,20),m);if(axis==='x')o.rotation.z=Math.PI/2;else if(axis==='z')o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
 const beam=(par,a,b,r,m)=>{let va=new T.Vector3(...a),vb=new T.Vector3(...b),v=vb.clone().sub(va);let o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),12),m);o.position.copy(va.add(vb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.castShadow=true;par.add(o);return o};
 const ell=(par,x,y,z,a,b,c,m)=>{let o=new T.Mesh(new T.SphereGeometry(1,16,10),m);o.scale.set(a,b,c);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
 function profile(par,sections,m){
  const pos=[],idx=[];for(let i=0;i<sections.length;i++){const [z,w,b,t]=sections[i];pos.push(-w,b,z,w,b,z,w,t-.05,z,w*.77,t,z,-w*.77,t,z,-w,t-.05,z);if(i){for(let j=0;j<6;j++){let a=(i-1)*6+j,b=(i-1)*6+(j+1)%6,c=i*6+j,d=i*6+(j+1)%6;idx.push(a,b,c,b,d,c)}}}
  for(let j=1;j<5;j++){idx.push(0,j+1,j);let k=(sections.length-1)*6;idx.push(k,k+j,k+j+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;par.add(o);return o
 }
 function wheel(x,z,front,r=.35,th=.24){
  const pivot=new T.Group(),spin=new T.Group();pivot.position.set(x,r,z);pivot.add(spin);body.add(pivot);
  round(spin,0,0,0,r,th,mats.rubber,'x');
  const alloy=new T.Mesh(new T.TorusGeometry(r*.69,.024,10,32),mats.trim);alloy.rotation.y=Math.PI/2;alloy.position.x=th/2+.006;spin.add(alloy);
  const alloy2=alloy.clone();alloy2.position.x=-th/2-.006;spin.add(alloy2);
  round(spin,0,0,0,r*.58,th+.004,mats.dark,'x');
  for(const sign of [-1,1]){
   round(spin,sign*(th/2-.012),0,0,r*.51,.012,mats.trim,'x');
   for(let i=0;i<10;i++){const a=i*Math.PI/5;beam(spin,[sign*(th/2+.015),Math.cos(a)*r*.17,Math.sin(a)*r*.17],[sign*(th/2+.015),Math.cos(a+.12)*r*.66,Math.sin(a+.12)*r*.66],.013,mats.trim)}
  }
  for(const sign of [-1,1]){round(spin,sign*(th/2+.019),0,0,r*.17,.022,mats.dark,'x');for(let i=0;i<5;i++){let a=i*Math.PI*2/5;beam(spin,[sign*(th/2+.02),0,0],[sign*(th/2+.02),Math.cos(a)*r*.58,Math.sin(a)*r*.58],.024,mats.dark)}}
  wheels.push({pivot,spin,front,r});
 }
 let tails=[];
 if(type==='car'){
  // Detailed original campus sedan silhouette: curved roof, swept glass, bonnet,
  // side mirrors, four door seams and handles, grilles and wraparound lamps.
  const shell=new T.Mesh(vehicleGeometry(0x315065,false,false,false,true),new T.MeshStandardMaterial({vertexColors:true,metalness:.30,roughness:.38,side:T.DoubleSide}));
  shell.rotation.y=Math.PI;shell.castShadow=shell.receiveShadow=true;body.add(shell);
  for(const x of [-.88,.88])for(const z of [-1.417,1.417])wheel(x,z,z<0,.328,.245);
  for(const x of [-.56,.56]){
   tails.push(box(body,x,.685,2.365,.27,.043,.025,mats.red));
   box(body,x,.687,-2.35,.23,.035,.018,mats.lamp);
  }
  // Black valance, twin exhaust tips, individual brake calipers and tyre grooves.
  box(body,0,.246,2.33,1.22,.10,.045,mats.dark);
  for(const x of [-.53,.53])round(body,x,.248,2.37,.055,.085,mats.trim,'z');
 }else{
  wheel(0,-1.04,true,.34,.16);wheel(0,.91,false,.34,.20);
  const frame=mats.trim;beam(body,[0,.37,.91],[0,.70,.24],.065,frame);beam(body,[0,.70,.24],[0,.68,-.56],.065,frame);beam(body,[0,.68,-.56],[0,.34,.91],.045,frame);
  ell(body,0,.74,-.22,.27,.23,.49,mats.paint);ell(body,0,.88,.43,.22,.075,.46,mats.dark);ell(body,0,.90,.79,.18,.045,.24,mats.paint);
  beam(body,[-.11,.34,-1.04],[-.11,1.08,-.59],.038,frame);beam(body,[.11,.34,-1.04],[.11,1.08,-.59],.038,frame);
  beam(body,[-.43,1.13,-.56],[.43,1.13,-.56],.025,frame);for(const x of [-.44,.44])round(body,x,1.13,-.56,.045,.15,mats.dark,'x');
  ell(body,0,.93,-.84,.18,.145,.11,mats.lamp);tails.push(ell(body,0,.84,1.02,.14,.07,.065,mats.red));box(body,0,.53,1.10,.22,.13,.04,mats.plate);
  round(body,0,.43,.04,.2,.29,mats.dark,'x');round(body,.19,.35,.50,.075,.61,mats.trim,'z');ell(body,0,.67,1.01,.22,.07,.25,mats.paint);
  // Generic helmeted rider; stylized and animated lean.
  const jacket=material(0x4f666c),pants=material(0x202830),helmet=material(0x303b47,{roughness:.30});
  const rider=new T.Group();rider.position.set(0,.89,.35);body.add(rider);ell(rider,0,.32,-.10,.23,.36,.15,jacket);ell(rider,0,.74,-.23,.15,.16,.15,helmet);
  box(rider,0,.77,-.365,.23,.085,.035,mats.glass);
  for(const x of [-.15,.15]){beam(rider,[x,.48,-.08],[x*2.6,.25,-.88],.067,jacket);beam(rider,[x,.09,.02],[x*1.6,-.30,-.25],.085,pants);beam(rider,[x*1.6,-.3,-.25],[x*1.3,-.45,.10],.07,pants)}
  root.userData.rider=rider;rider.visible=false;
 }
 return {root,body,wheels,update(s,dt,riding=false){
  root.position.set(s.x,.04,s.z);root.rotation.y=s.yaw;
  body.rotation.z=approach(body.rotation.z,type==='bike'?-s.steer*Math.min(s.speed/9,1)*.40:s.steer*Math.min(s.speed/15,1)*.07,8,dt);
  for(const {pivot,spin,front,r} of wheels){pivot.rotation.y=front?-s.steer*.48:0;spin.rotation.x-=(s.vx*(-Math.sin(s.yaw))+s.vz*(-Math.cos(s.yaw)))*dt/r}
  mats.red.emissiveIntensity=s.braking?1.7:.3;if(root.userData.rider)root.userData.rider.visible=riding;
 }}
}
export function makeDriveSound(){
 let ctx,osc,sub,noise,engineGain,skidGain,filter,master,enabled=true;
 function start(){try{
  if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   osc=ctx.createOscillator();osc.type='sawtooth';sub=ctx.createOscillator();sub.type='triangle';engineGain=ctx.createGain();engineGain.gain.value=.055;filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=450;osc.connect(filter);sub.connect(filter);filter.connect(engineGain);engineGain.connect(master);osc.start();sub.start();
   let b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=ctx.createBufferSource();noise.buffer=b;noise.loop=true;let f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.85;skidGain=ctx.createGain();skidGain.gain.value=0;noise.connect(f);f.connect(skidGain);skidGain.connect(master);noise.start()
  }ctx.resume().catch(()=>{});master.gain.setTargetAtTime(enabled?.52:0,ctx.currentTime,.12)
 }catch{}}
 return {start,update(s){if(!ctx)return;let t=ctx.currentTime,hz=39+s.speed*4.8+s.throttle*34;osc.frequency.setTargetAtTime(hz,t,.09);sub.frequency.setTargetAtTime(hz*.5,t,.12);filter.frequency.setTargetAtTime(360+s.speed*36+s.throttle*290,t,.1);engineGain.gain.setTargetAtTime(.05+.06*s.throttle,t,.09);skidGain.gain.setTargetAtTime(Math.max(0,s.slip-.12)*.12,t,.07)},stop(){if(ctx)master.gain.setTargetAtTime(0,ctx.currentTime,.10)},toggle(){enabled=!enabled;if(ctx)master.gain.setTargetAtTime(enabled?.52:0,ctx.currentTime,.1);return enabled}}
}
export function makeSkids(scene){
 const tracks=[],smoke=[],mat=new T.MeshBasicMaterial({color:0x17191b,transparent:true,opacity:.46,depthWrite:false});
 let last=null,index=0,puff=0;
 for(let i=0;i<180;i++){let o=new T.Mesh(new T.PlaneGeometry(.18,1),mat);o.rotation.x=-Math.PI/2;o.visible=false;scene.add(o);tracks.push(o)}
 for(let i=0;i<22;i++){let m=new T.MeshBasicMaterial({color:0xcdd2d7,transparent:true,opacity:0,depthWrite:false}),o=new T.Mesh(new T.SphereGeometry(.22,7,5),m);o.visible=false;scene.add(o);smoke.push({o,life:0})}
 return {update(s,dt,ground=.02){
  for(const p of smoke){if(p.life>0){p.life-=dt;p.o.position.y+=dt*.39;p.o.scale.multiplyScalar(1+dt*.9);p.o.material.opacity=Math.max(0,p.life)*.20;if(p.life<=0)p.o.visible=false}}
  if(s.slip<.24||s.speed<3){last=null;return}
  const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw);
  let a=[s.x-fx*1.32,s.z-fz*1.32];
  if(last&&Math.hypot(a[0]-last[0],a[1]-last[1])>.22){for(const sign of [-1,1]){const o=tracks[index++%tracks.length],dx=a[0]-last[0],dz=a[1]-last[1];o.visible=true;o.position.set((a[0]+last[0])/2+rx*.78*sign,ground,(a[1]+last[1])/2+rz*.78*sign);o.rotation.set(-Math.PI/2,0,-Math.atan2(dx,dz));o.scale.y=Math.hypot(dx,dz)+.08}last=a}else if(!last)last=a;
  if(Math.random()<dt*18){const p=smoke[puff++%smoke.length];p.life=.65;p.o.visible=true;p.o.position.set(a[0]+rx*(Math.random()-.5),.25,a[1]+rz*(Math.random()-.5));p.o.scale.setScalar(.7)}
 },clear(){last=null;for(const o of tracks)o.visible=false;for(const p of smoke){p.o.visible=false;p.life=0}}}
}
