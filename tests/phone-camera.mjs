import assert from 'node:assert/strict';
import {loadPhoneState,savePhoneState,fileStore,makeEntry,clampPage} from '../src/phoneStore.js';
import {driveLook,orbitView} from '../src/driveCamera.js';
const storage={value:'',getItem(){return this.value},setItem(k,v){this.value=v}};
assert.equal(loadPhoneState(storage).notes,'');const state={notes:'study',messages:{saved:[{text:'hi'}]},posts:[]};assert(savePhoneState(storage,state));assert.deepEqual(loadPhoneState(storage),state);
const db=fileStore(null),pic=makeEntry(new Blob(['image'],{type:'image/jpeg'}),'campus.jpg','photo',123),pdf=makeEntry(new Blob(['pdf'],{type:'application/pdf'}),'notes.pdf','file',124);await db.put(pic);await db.put(pdf);assert.equal((await db.list()).length,2);assert.equal((await db.list())[0].name,'notes.pdf');await db.remove(pic.id);assert.equal((await db.list()).length,1);assert.equal(clampPage(0),1);assert.equal(clampPage(123),93);
const s={x:1,z:2,yaw:0,speed:0};const a=orbitView(s);assert(a.position[2]>s.z);let orbit=driveLook({azimuth:0,elevation:.42},100,200,false);assert(orbit.azimuth<0&&orbit.elevation>.42);const b=orbitView(s,Math.PI,.42);assert(b.position[2]<s.z);assert.deepEqual(a.target,b.target);assert.equal(driveLook({azimuth:0,elevation:.42},0,100000).elevation,1.27);
console.log('Phone state, files/photos, page bounds and independent free camera passed');
