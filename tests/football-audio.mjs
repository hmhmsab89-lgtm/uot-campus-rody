import assert from 'node:assert/strict'
import {SPORT_SOUNDS,renderSportSound,sportSoundSpatial,createSportSoundPlayer} from '../src/footballAudio.js'
for(const kind of SPORT_SOUNDS){
 const a=renderSportSound(kind,1),b=renderSportSound(kind,2)
 assert(a.data.length>1000);assert(a.data.every(Number.isFinite));assert(Math.max(...a.data)<.75)
 assert(Math.abs(a.data.at(-1))<.01)
 if(kind!=='tick')assert(a.data.some((v,i)=>v!==b.data[i]))
 const rms=Math.sqrt(a.data.reduce((sum,x)=>sum+x*x,0)/a.data.length)
 assert(rms>.025&&rms<.35)
}
const camera={position:{x:0,z:0},rotation:{y:0}}
assert(sportSoundSpatial(camera,3,0).pan>0)
assert(sportSoundSpatial(camera,-3,0).pan<0)
assert(sportSoundSpatial(camera,1,0).gain>sportSoundSpatial(camera,8,0).gain)
assert.equal(sportSoundSpatial(camera,50,0).gain,0)
let buffers=0,plays=0
const node=()=>({connect(other){return other},disconnect(){},gain:{value:0},pan:{value:0},start(){plays++}})
const ctx={createBuffer(c,n){buffers++;const data=new Float32Array(n);return{getChannelData:()=>data}},createBufferSource:node,createGain:node,createStereoPanner:node}
const play=createSportSoundPlayer(ctx,node());play('touch',.6,.2,1);play('touch',.5,-.2,1);play('kickoff',.8,0,0);play('goal',0,0,0)
assert.equal(buffers,2);assert.equal(plays,3)
console.log('PASS: all 7 original effects, safe sample headroom, stereo attenuation and buffer caching')
