import assert from 'node:assert/strict';
import {advanceDrivingCampus} from '../src/campusClock.js';
const player={x:0,z:0},vehicle={x:17,z:57,yaw:.3},events=[];
const systems={traffic:{update:t=>events.push(['traffic',t])},door:dt=>events.push(['door',dt]),club:{update:t=>events.push(['club',t])},animateSite:(t,dt,p)=>{events.push(['people',t]);assert.equal(p.x,vehicle.x);assert.equal(p.z,vehicle.z)},pranks:{game:{update:(dt,t)=>events.push(['ducks',t])}},scene:{}};
let elapsed=8;for(let i=0;i<60;i++){vehicle.z-=.04;elapsed=advanceDrivingCampus(elapsed,1/60,vehicle,player,systems)}
assert(Math.abs(elapsed-9)<1e-9);for(const system of ['traffic','club','people','ducks']){let times=events.filter(([n])=>n===system).map(([,t])=>t);assert.equal(times.length,60);assert(times.every((t,i)=>i===0||t>times[i-1]))}assert.equal(player.yaw,-vehicle.yaw);
console.log('Driving clock, pedestrian/crowd/animal animations and player proxy passed');
