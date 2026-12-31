import assert from 'node:assert/strict'
import {STEP_SURFACES,renderFootstep,createFootstepCadence,createFootstepPlayer} from '../src/footsteps.js'
for(const surface of STEP_SURFACES){
 const a=renderFootstep(surface,0,false),b=renderFootstep(surface,1,false),c=renderFootstep(surface,0,true)
 assert(a.data.every(Number.isFinite));assert(a.data.length>=6000)
 assert(a.data.some((v,i)=>v!==b.data[i]));assert(a.data.some((v,i)=>v!==c.data[i]))
 const peak=a.data.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
 const rms=Math.sqrt(a.data.reduce((s,v)=>s+v*v,0)/a.data.length)
 assert(peak<=.601&&peak>.3);assert(rms>.025&&rms<.25);assert(Math.abs(a.data.at(-1))<.007)
 console.log(surface,'peak',peak.toFixed(3),'rms',rms.toFixed(3))
}
function gait(speed,dt){const gait=createFootstepCadence(),events=[];for(let t=0;t<10-1e-6;t+=dt){const e=gait.advance(dt,speed*dt);if(e)events.push(e)}return {gait,events}}
const walk=gait(3.16,.02),run=gait(5.75,.02)
assert(walk.events.length>=19&&walk.events.length<=23);assert(run.events.length>=27&&run.events.length<=31)
assert(walk.events.every(x=>!x.running));assert(run.events.every(x=>x.running))
assert(run.events[1].gain>walk.events[1].gain)
assert.equal(walk.events[0].pan,-walk.events[1].pan)
assert(Math.abs(gait(3.16,.01).events.length-walk.events.length)<=1)
for(let i=0;i<20;i++)assert.equal(walk.gait.advance(.02,0),null)
assert.equal(walk.gait.advance(.02,50),null)
let buffers=0,plays=0
const n=()=>({connect(t){return t},disconnect(){},gain:{},pan:{},playbackRate:{},start(){plays++}})
const ctx={createBuffer(c,l){buffers++;const data=new Float32Array(l);return{getChannelData:()=>data}},createBufferSource:n,createGain:n,createStereoPanner:n}
const play=createFootstepPlayer(ctx,n());play('tile',walk.events[0]);play('tile',walk.events[0]);play('grass',walk.events[0]);assert.equal(buffers,2);assert.equal(plays,3)
console.log('PASS: five surfaces, original variants, walk/run cadence, blocked/idle/teleport silence, cached playback')
