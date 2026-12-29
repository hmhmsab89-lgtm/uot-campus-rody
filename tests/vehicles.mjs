import assert from 'node:assert/strict';
import * as T from 'three';
import {newVehicleState,stepVehicle,createVehicle} from '../src/vehicles.js';
for(const type of ['car','bike']){
 const s=newVehicleState(0,0,0),b={minX:-37,maxX:37,minZ:-43,maxZ:43};
 for(let i=0;i<180;i++)stepVehicle(s,{gas:1},b,1/60,type);
 assert(s.speed>8);
 for(let i=0;i<120;i++)stepVehicle(s,{gas:1,steer:1,drift:true},b,1/60,type);
 assert(s.score>0);assert(s.x>=b.minX&&s.x<=b.maxX&&s.z>=b.minZ&&s.z<=b.maxZ);
 let o=createVehicle(new T.Scene(),type);assert(o.wheels.length===(type==='car'?4:2));if(type==='car'){const hull=o.body.children.find(x=>x.geometry?.attributes.color);assert(hull&&hull.geometry.attributes.position.count>500);assert(hull.material.vertexColors);}
}
console.log('Campus car/bike physics and geometry passed');
