import assert from 'node:assert/strict'
import {midiFrequency,validMidi,createPianoVoice} from '../src/livePiano.js'
assert.equal(midiFrequency(69),440);assert.equal(midiFrequency(81),880)
assert.ok(Math.abs(midiFrequency(60)-261.625565)<.001)
for(let i=48;i<=84;i++){assert(validMidi(i));if(i<84)assert.ok(Math.abs(midiFrequency(i+1)/midiFrequency(i)-2**(1/12))<1e-12)}
assert(!validMidi(47));assert(!validMidi(85));assert(!validMidi(69.5))
const started=[],stops=[]
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelAndHoldAtTime(){}})
const node=()=>({connect(){return this},disconnect(){},gain:param(),pan:param()})
const ctx={currentTime:1,createGain:node,createStereoPanner:node,createOscillator(){return {...node(),frequency:{value:0},start(){started.push(this.frequency.value)},stop(t){stops.push(t)}}}}
const voice=createPianoVoice(ctx,{})
assert.equal(voice.play(69,.8,1,0),true);assert.equal(started.length,6);assert.ok(Math.abs(started[0]-440)<.1)
voice.release(69);assert(stops.some(t=>t===1.25))
assert.equal(voice.play(90),false);voice.clear()
console.log('PASS: equal-tempered pitches across 37 keys, A4 440 Hz, per-note synthesis and release')
