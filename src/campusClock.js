// Keep the same campus clock and animation systems alive in both walk and drive.
// The player proxy follows the car so distance-based character animation stays active.
export function advanceDrivingCampus(elapsed,dt,vehicle,player,{traffic,door,club,animateSite,pranks,scene}){
 const t=elapsed+dt;
 Object.assign(player,{x:vehicle.x,z:vehicle.z,yaw:-vehicle.yaw,pitch:0,jump:0,dy:0});
 traffic.update(t,dt,vehicle);door(dt);club.update(t,dt,false,true);
 animateSite(t,dt,player);pranks.game.update(dt,t,scene);
 return t;
}
