import * as T from 'three';
import assert from 'node:assert/strict';
import {inspectionMotion,createInspectionFlight} from '../src/markerFlight.js';
import fs from 'node:fs';
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,100);
cam.position.set(0,2,0);cam.lookAt(0,2,-1);cam.updateMatrixWorld(true);
const origin=cam.position.clone();
assert(inspectionMotion(cam,origin,{forward:1},.08,scene));assert(cam.position.z<0);
const z=cam.position.z;inspectionMotion(cam,origin,{right:1,up:1},.08,scene);assert(cam.position.x>0&&cam.position.y>2&&cam.position.z===z);
for(let i=0;i<80;i++)inspectionMotion(cam,origin,{forward:1},.08,scene);assert(Math.hypot(cam.position.x-origin.x,cam.position.z-origin.z)<=7.00001);
const before=cam.position.clone();for(let i=0;i<60;i++)inspectionMotion(cam,origin,{up:1},.08,scene);assert(cam.position.y-origin.y>=15.9);assert.equal(cam.position.x,before.x);assert.equal(cam.position.z,before.z);
cam.position.copy(origin);cam.updateMatrixWorld(true);for(let i=0;i<60;i++)inspectionMotion(cam,origin,{up:1},.08,scene,{outdoors:false});assert(cam.position.y-origin.y<=5.50001);
cam.position.copy(origin);cam.updateMatrixWorld(true);const wall=new T.Mesh(new T.BoxGeometry(10,5,.1),new T.MeshBasicMaterial());wall.position.set(0,2,-1);scene.add(wall);scene.updateMatrixWorld(true);
for(let i=0;i<20;i++)inspectionMotion(cam,origin,{forward:1},.08,scene);assert(cam.position.z>-.8);
assert.deepEqual(origin.toArray(),[0,2,0]);
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const id of ['droneFlight','droneFlightShot','droneFlightBack','droneLook','markerFly','droneFlightRange','droneDownView','droneResetView'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
for(const key of ['forward','back','left','right','up','down'])assert(html.includes('data-flight-move="'+key+'"'));
console.log('Local free camera movement, altitude/radius bounds, wall stop, independent player origin and touch controls passed');

// End-to-end controller wiring using synthetic touch events: concurrent movement/look,
// lost capture recovery, key aliases, reset and shot without moving the source.
class Node {
 constructor(name=''){this.dataset={flightMove:name};this.events={};this.classList={toggle(){}};this.textContent=''}
 addEventListener(name,cb){(this.events[name]??=[]).push(cb)}
 setAttribute(){} setPointerCapture(){} releasePointerCapture(){}
 emit(name,event={}){for(const cb of this.events[name]||[])cb({preventDefault(){},cancelable:true,button:0,buttons:1,...event})}
}
globalThis.window=new Node();globalThis.document=new Node();
const controls=Object.fromEntries(['forward','back','left','right','up','down'].map(k=>[k,new Node(k)]));
const named=Object.fromEntries(['droneLook','droneFlightRange','droneFlightShot','droneFlightBack','droneDownView','droneResetView'].map(k=>[k,new Node()]));
const root={querySelectorAll:()=>Object.values(controls),querySelector:k=>named[k.slice(1)]};
const base=new T.PerspectiveCamera(60,1,.1,100);base.position.set(0,2,0);base.lookAt(0,2,-1);base.updateMatrixWorld(true);
const empty=new T.Scene();let latest,shot,shown=false;const ui=createInspectionFlight({root,source:()=>base,world:()=>empty,render:c=>{latest=c.clone()},capture:c=>c.position.clone(),show:()=>{shown=true},back(){},onShot:r=>{shot=r}});
ui.open();assert(shown);controls.forward.emit('pointerdown',{pointerId:1,pointerType:'touch'});named.droneLook.emit('pointerdown',{pointerId:2,pointerType:'touch',clientX:20,clientY:20});window.emit('pointermove',{pointerId:2,pointerType:'touch',clientX:55,clientY:20,target:named.droneLook});ui.frame(.08);assert(latest.position.z<0);assert(latest.rotation.y!==0);
window.emit('pointerup',{pointerId:1});window.emit('pointercancel',{pointerId:2});let stop=latest.position.clone();ui.frame(.08);assert(latest.position.equals(stop));
window.emit('keydown',{code:'KeyW'});window.emit('keydown',{code:'ArrowUp'});window.emit('keyup',{code:'KeyW'});ui.frame(.08);assert(!latest.position.equals(stop));window.emit('keyup',{code:'ArrowUp'});
named.droneDownView.onclick();ui.frame(.08);assert(latest.rotation.x<-1.4);
named.droneResetView.onclick();ui.frame(.08);assert(latest.position.equals(base.position));named.droneFlightShot.onclick();assert(shot.equals(base.position));assert.deepEqual(base.position.toArray(),[0,2,0]);assert(!ui.active());
console.log('Multi-touch, release recovery, key alias independence, reset and snapshot controller passed');
