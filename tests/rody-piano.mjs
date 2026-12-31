import assert from 'node:assert/strict';
import * as T from 'three';
// Minimal no-op canvas so the procedural portrait atlas can be constructed in Node.
const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const {createRody,aimRody}=await import('../src/rodyAvatar.js');const {rody}=await import('../src/layout.js');
const scene=new T.Scene(),solids=[],a=createRody(scene,(...x)=>solids.push(x));
assert(a.mesh.isSkinnedMesh);assert.equal(a.mesh.name,'Rody | رودي');assert(solids.length===2);assert(a.mesh.geometry.attributes.position.count>1000);
const before=a.mesh.skeleton.bones.map(b=>b.quaternion.toArray().join(','));a.update(1,true,.83);const after=a.mesh.skeleton.bones.map(b=>b.quaternion.toArray().join(','));assert(after.some((b,i)=>b!==before[i]));assert(a.mesh.skeleton.bones.every(b=>b.quaternion.toArray().every(Number.isFinite)));
const cam=new T.PerspectiveCamera(65,1,.04,150);cam.position.set(rody.x+2.3,1.6,rody.z+2.2);cam.lookAt(rody.x,1.18,rody.z);assert(aimRody(cam,rody));cam.lookAt(rody.x+5,1.7,rody.z+5);assert.equal(aimRody(cam,rody),null);
console.log('Rody procedural portrait rig, seated piano animation, collision objects and name reticle passed');

const html=(await import('node:fs')).readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const id of ['pianoPanel','pianoTracks','pianoStatus','pianoUpload','rodyLabel','performanceName','phone','arcadeCenterTouch'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
console.log('Required DOM IDs present exactly once');

const {cleanTracks,clockTime}=await import('../src/pianoPlaylist.js');assert.equal(clockTime(159.8),'2:39');assert.equal(clockTime(69.5),'1:09');assert.equal(cleanTracks({tracks:[{id:'test',name:'Local track',file:'test.mp3',duration:90},{id:'bad',name:'Bad',file:'../bad.mp3'}]}).length,1);assert.equal((html.match(/id="pianoStop"/g)||[]).length,1);assert(rody.z>39.955&&rody.z<45.8&&rody.x>4.2&&rody.x<10.04);
console.log('Track manifest, duration formatting and grassy piano location passed');

const {visibleSlots,namedPianoSlots}=await import('../src/pianoPlaylist.js');assert.equal(visibleSlots([],[]).length,3);assert(visibleSlots([],[]).every(x=>x.missing));assert.equal(visibleSlots([{id:'private-interstellar'}],[]).length,2);assert.equal(visibleSlots([],[{id:'local-comptine',duration:36}]).find(x=>x.id==='local-comptine').missing,false);console.log('Named local-only track presets verified');

assert.equal((await import('../src/pianoPlaylist.js')).pianoTracks.length,0);console.log('No demo recordings remain in the playlist');
a.setHolder({id:'test-pianist',avatar:'female',name:'QA'},false);assert.equal(a.mesh.visible,false);a.update(1,true,.5)
a.setHolder(null);assert.equal(a.mesh.visible,true)
console.log('PASS: replacement seated player rig and original pianist restored')
