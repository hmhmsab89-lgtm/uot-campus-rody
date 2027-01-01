import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})}
const {createOnlineStudent}=await import('../src/people.js')
const scene=new T.Scene(),rigs=Array.from({length:12},(_,i)=>createOnlineStudent(i))
for(const r of rigs){
 assert(r.mesh.isSkinnedMesh);assert(r.mesh.geometry.attributes.position.count>1000)
 scene.add(r.mesh);r.update(.1,1.4);assert(r.mesh.skeleton.bones.every(b=>b.quaternion.toArray().every(Number.isFinite)));r.dispose()
}
assert.equal(new Set(rigs.map(r=>r.mesh.geometry)).size,12);assert.equal(scene.children.length,0)
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
for(const id of ['onlineEnterPublic','onlineSwitchPrivate','onlineSwitchPublic','onlinePrivateFields','offlineLaunch','onlineVoiceHud','onlineListenHud','onlineModePublic'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id)
console.log('PASS: 12 distinct generic student rigs, skeletal animation, cleanup, public/private controls')
const {onlineAvatarYaw}=await import('../src/people.js')
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,.53,-2.3]){
 const forward=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),onlineAvatarYaw(yaw))
 assert.ok(forward.distanceTo(new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)))<1e-10)
}
for(let n=0;n<12;n++){
 const male=createOnlineStudent(n,'male'),female=createOnlineStudent(n,'female')
 assert.ok([0,1,2,5,11,12,14].includes(male.style))
 assert.ok([3,4,9,10,13].includes(female.style))
 male.dispose();female.dispose()
}
console.log('PASS: avatar forward matches camera yaw in six directions and selected appearance')
const actor=createOnlineStudent(2,'male'),bones=actor.mesh.skeleton.bones
actor.update(.016,0);const neutral=bones[11].rotation.z
actor.update(.016,0,{kind:'wave',progress:.5});assert.ok(bones[11].rotation.z>neutral+1)
actor.update(.016,0,{kind:'clap',progress:3/7});assert.ok(bones[6].quaternion.toArray().every(Number.isFinite)&&bones[11].quaternion.toArray().every(Number.isFinite))
actor.mesh.updateMatrixWorld(true)
const wrist=(i)=>new T.Vector3(0,-.286,0).applyMatrix4(bones[i].matrixWorld)
const closed=wrist(7).distanceTo(wrist(12));console.log('clap hand distance',closed.toFixed(3))
actor.update(.016,0,{kind:'clap',progress:.5});actor.mesh.updateMatrixWorld(true)
const open=wrist(7).distanceTo(wrist(12))
console.log('open hand distance',open.toFixed(3));assert.ok(closed<open)
actor.update(.016,0);assert.ok(Math.abs(bones[11].rotation.z-neutral)<.01);actor.dispose()
console.log('PASS: full avatar bones wave/clap and return to ordinary pose')
const phoneActor=createOnlineStudent(4,'female')
phoneActor.update(.016,0);assert.equal(phoneActor.mesh.getObjectByName('OnlinePhone'),undefined)
for(let i=0;i<40;i++)phoneActor.update(.016,0,null,true)
const handset=phoneActor.mesh.getObjectByName('OnlinePhone')
assert(handset?.visible);assert.equal(handset.children.length,3)
phoneActor.mesh.updateMatrixWorld(true)
const pos=handset.getWorldPosition(new T.Vector3())
for(const i of [7,12]){
 const hand=new T.Vector3(0,-.34,0).applyMatrix4(phoneActor.mesh.skeleton.bones[i].matrixWorld)
 assert(hand.distanceTo(pos)<.27,'phone held within reach of both hands')
}
assert(phoneActor.mesh.skeleton.bones[2].rotation.x>.3)
for(let i=0;i<45;i++)phoneActor.update(.016,0,null,false)
assert.equal(handset.visible,false);assert(Math.abs(phoneActor.mesh.skeleton.bones[2].rotation.x)<.04)
phoneActor.dispose();assert.equal(handset.parent,null)
console.log('PASS: visible generic phone prop, two-arm pose, head tilt, close and disposal')
const seatedActor=createOnlineStudent(1,'female')
for(let i=0;i<35;i++)seatedActor.update(.016,0,null,false,true)
assert(seatedActor.mesh.skeleton.bones[0].position.y<.65)
assert(seatedActor.mesh.skeleton.bones[3].rotation.x<-.9)
for(let i=0;i<35;i++)seatedActor.update(.016,0,null,false,false)
assert(seatedActor.mesh.skeleton.bones[0].position.y>.85)
seatedActor.dispose()
console.log('PASS: students sit on virtual chairs and stand again')

const lecturer=createOnlineStudent(2,'male')
for(let i=0;i<40;i++)lecturer.update(.016,0,null,false,true,true)
const mouse=lecturer.mesh.getObjectByName('LecturerMouse');assert(mouse?.visible)
const start=mouse.position.clone();for(let i=0;i<30;i++)lecturer.update(.016,0,null,false,true,true)
assert(start.distanceTo(mouse.position)>.002);assert(lecturer.mesh.skeleton.bones.every(b=>b.quaternion.toArray().every(Number.isFinite)))
for(let i=0;i<40;i++)lecturer.update(.016,0,null,false,true,false)
assert.equal(mouse.visible,false);lecturer.dispose();assert.equal(mouse.parent,null)
console.log('PASS: seated lecturer mouse animation, movement, stop and disposal')

const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
const loungeBlock=main.split('if(r.id===LOUNGE_ID){')[1].split('if(r.office)')[0]
assert(loungeBlock.includes('lounge-chair'));assert(!loungeBlock.includes('مراجعة الدرس'))
assert(main.includes("visited.has(r.id)?'مراجعة الدرس'"))
console.log('PASS: classroom G02 removes old review prompt, other lessons retained')
