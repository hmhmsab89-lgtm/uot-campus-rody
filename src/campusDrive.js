import {newVehicleState,stepVehicle} from './vehicles.js'
import {campusBounds} from './layout.js'
const bounds={minX:campusBounds[0]+1.1,maxX:campusBounds[2]-1.1,minZ:campusBounds[1]+1.1,maxZ:campusBounds[3]-1.1}
export function footprint(s,type){
 const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw),r=type==='bike'?.47:.99,end=type==='bike'?.79:1.42
 return [-end,0,end].map(d=>({x:s.x+fx*d,z:s.z+fz*d,r}))
}
export function vehicleClear(s,type,obstacles){
 if(s.x<bounds.minX||s.x>bounds.maxX||s.z<bounds.minZ||s.z>bounds.maxZ)return false
 for(const p of footprint(s,type))for(const b of obstacles){
  const dx=Math.max(0,Math.abs(p.x-b.x)-b.w/2),dz=Math.max(0,Math.abs(p.z-b.z)-b.d/2)
  if(dx*dx+dz*dz<p.r*p.r)return false
 }
 return true
}
export function parkNear(type,x,z,obstacles){
 for(let radius=0;radius<=22;radius+=.8)for(let i=0;i<Math.max(1,Math.ceil(radius*7));i++){
  const a=i/Math.max(1,Math.ceil(radius*7))*Math.PI*2,s=newVehicleState(x+Math.cos(a)*radius,z+Math.sin(a)*radius,0)
  if(vehicleClear(s,type,obstacles))return s
 }
 const s=newVehicleState(33,57,0);if(vehicleClear(s,type,obstacles))return s
 return null
}
export function campusStep(state,input,obstacles,dt,type){
 const prev={x:state.x,z:state.z,yaw:state.yaw}
 stepVehicle(state,input,bounds,dt,type)
 // Vehicle stops on obstacles rather than affecting students or other scenery.
 const cap=state.x<26?7.5:17.0
 if(state.speed>cap){const k=cap/state.speed;state.vx*=k;state.vz*=k;state.speed=cap}
 if(!vehicleClear(state,type,obstacles)){
  state.x=prev.x;state.z=prev.z;state.yaw=prev.yaw;state.vx*=.09;state.vz*=.09;state.speed=Math.hypot(state.vx,state.vz);state.slip=0;state.braking=true;return false
 }
 return true
}
export function nearestVehicle(player,parked,maxDistance=Infinity){
 let best=null;for(const type of ['car','bike']){const s=parked[type];if(!s)continue;const d=Math.hypot(player.x-s.x,player.z-s.z);if(d<=maxDistance&&(!best||d<best.distance))best={type,state:s,distance:d}}
 return best
}
export function clearExit(s,obstacles,type='car'){
 // Prefer the driver's door (left side of the vehicle), then nearby clear ground.
 for(let r=1.6;r<=4.5;r+=.45)for(let i=0;i<16;i++){let a=Math.PI-s.yaw+i*Math.PI/8,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)continue;
  if(!footprint(s,type).some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.33)&&!obstacles.some(b=>Math.abs(x-b.x)<b.w*.5+.32&&Math.abs(z-b.z)<b.d*.5+.32))return {x,z,yaw:-s.yaw,pitch:0,jump:0,dy:0,sway:0}
 }
 return null
}
