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
for(const id of ['onlineEnterPublic','onlineSwitchPrivate','onlineSwitchPublic','onlinePrivateFields','offlineLaunch','onlineVoice','onlineModePublic'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id)
console.log('PASS: 12 distinct generic student rigs, skeletal animation, cleanup, public/private controls')
