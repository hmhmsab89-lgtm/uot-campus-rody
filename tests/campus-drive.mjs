import assert from 'node:assert/strict';
import {newVehicleState} from '../src/vehicles.js';
import {campusStep,vehicleClear,parkNear,clearExit,nearestVehicle} from '../src/campusDrive.js';
const wall={x:3,z:0,w:1,d:10},people={x:0,z:-5,w:.8,d:.8};
let s=newVehicleState(0,1,0);assert(vehicleClear(s,'car',[wall,people]));
for(let i=0;i<300;i++)campusStep(s,{gas:1,steer:0},[wall,people],1/60,'car');
assert(s.z>-4.5);assert(vehicleClear(s,'car',[wall,people]));
let p=parkNear('bike',4,8,[wall,people]);assert(p&&vehicleClear(p,'bike',[wall,people]));assert(clearExit(p,[wall,people]));
console.log('Campus parking, obstacle stop and pedestrian buffer passed');

const nearCar=newVehicleState(12,17,0), nearBike=newVehicleState(23,18,0);
assert.equal(nearestVehicle({x:12,z:15.5},{car:nearCar,bike:nearBike},3.2).type,'car');
assert.equal(nearestVehicle({x:0,z:0},{car:nearCar,bike:nearBike},3.2),null);
const door=clearExit(nearCar,[],'car');assert(door.x<nearCar.x);assert(Math.hypot(door.x-nearCar.x,door.z-nearCar.z)<3.2);
assert.equal(clearExit(nearCar,[{x:12,z:17,w:12,d:12}],'car'),null);
console.log('Proximity riding and safe driver-side exit passed');
