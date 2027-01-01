import assert from 'node:assert/strict'
import {createVoice} from '../src/multiplayerVoice.js'
const sent=[],reports=[],elements=[];let requests=0,stops=0
const track={kind:'audio',stop(){stops++}}
const stream={getAudioTracks:()=>[track],getTracks:()=>[track]}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getUserMedia(o){requests++;assert.equal(o.video,false);return stream}}}})
class PC {
 static instances=[]
 constructor(){this.trans=[];PC.instances.push(this)}
 addTransceiver(kind,{direction}){const sender={track:null,async replaceTrack(t){this.track=t}};const v={direction,sender,receiver:{track:{kind}}};this.trans.push(v);return v}
 getTransceivers(){return this.trans}
 async createOffer(){return {type:'offer',sdp:'offer'}}
 async createAnswer(){return {type:'answer',sdp:'answer'}}
 async setLocalDescription(d){this.localDescription=d}
 async setRemoteDescription(d){this.remoteDescription=d;if(d.type==='offer'&&!this.trans.length)this.addTransceiver('audio',{direction:'recvonly'})}
 async addIceCandidate(){}
 close(){this.closed=true}
}
globalThis.RTCPeerConnection=PC;globalThis.window={RTCPeerConnection:PC}
globalThis.document={createElement:()=>({play(){return Promise.resolve()},remove(){this.removed=true}}),body:{append(e){elements.push(e)}}}
const peers=new Map([['b',{voice:true}]])
const voice=createVoice({send:m=>(sent.push(m),true),peers:()=>peers,self:()=> 'a',report:m=>reports.push(m)})
assert(!voice.talking&&!voice.listening&&!voice.enabled)
assert(voice.enable());assert(voice.setListen(true));assert.equal(requests,0)
voice.sync();await new Promise(r=>setTimeout(r,0));assert(sent.some(m=>m.data?.kind==='offer'))
const pc=PC.instances[0];assert.equal(pc.trans[0].sender.track,null)
pc.ontrack({streams:[stream],track});assert.equal(elements[0].muted,false)
assert(await voice.setTalk(true));assert.equal(requests,1);assert.equal(pc.trans[0].sender.track,track)
voice.setListen(false);assert.equal(elements[0].muted,true);assert(voice.talking)
await voice.setTalk(false);assert.equal(stops,1);assert.equal(pc.trans[0].sender.track,null);assert(!voice.talking)
voice.setListen(true);assert.equal(elements[0].muted,false);assert.equal(requests,1)
voice.stop();assert(pc.closed&&elements[0].removed&&!voice.listening&&!voice.talking)
const other=createVoice({send:m=>(sent.push(m),true),peers:()=>new Map([['a',{voice:true}]]),self:()=> 'b',report:m=>reports.push(m)})
assert(other.enable());other.setListen(true);other.signal('a',{kind:'offer',sdp:'synthetic'});await new Promise(r=>setTimeout(r,0))
assert(sent.some(m=>m.to==='a'&&m.data?.kind==='answer'));assert.equal(PC.instances.at(-1).trans[0].sender.track,null)
other.stop();console.log('PASS: independent microphone and listening, no permission for listening, explicit mic, stop tracks, offer and answer')

let sample=0,closed=false,disconnected=false,analyserConnected=false
const levels=[]
globalThis.AudioContext=class{
 constructor(){this.state='suspended'}
 async resume(){this.state='running'}
 async close(){this.state='closed';closed=true}
 createMediaStreamSource(s){assert.equal(s,stream);return {connect(node){assert.equal(typeof node.getFloatTimeDomainData,'function');analyserConnected=true},disconnect(){disconnected=true}}}
 createAnalyser(){return {fftSize:256,getFloatTimeDomainData(buffer){buffer.fill(sample)},disconnect(){}}}
}
const meter=createVoice({send:m=>(sent.push(m),true),peers:()=>new Map(),self:()=> 'm',report:m=>reports.push(m),onLevel:v=>levels.push(v)})
meter.enable();assert.equal(levels.length,0)
await meter.setTalk(true);await new Promise(r=>setTimeout(r,90));assert(analyserConnected&&levels.at(-1)===0)
sample=.08;await new Promise(r=>setTimeout(r,90));assert(levels.at(-1)>.4)
sample=0;await new Promise(r=>setTimeout(r,560));assert.equal(levels.at(-1),0)
sample=.1;await new Promise(r=>setTimeout(r,90));assert(levels.at(-1)>0)
meter.mute();assert(closed&&disconnected&&levels.at(-1)===0)
const len=levels.length;await new Promise(r=>setTimeout(r,100));assert.equal(levels.length,len,'meter stops sampling when mic muted')
meter.stop()
console.log('PASS: local speech meter reacts to real sample amplitude, quiets on silence, cleans up on mute')
