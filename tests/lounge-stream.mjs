import assert from 'node:assert/strict'
import {createLoungeStream} from '../src/loungeStream.js'
const track={kind:'video',stopped:false,stop(){this.stopped=true}},audio={kind:'audio',stopped:false,stop(){this.stopped=true}},capture={getTracks:()=>[track,audio],getVideoTracks:()=>[track],getAudioTracks:()=>[audio]}
let pickerCalls=0
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getDisplayMedia(opts){pickerCalls++;assert.equal(opts.audio,true);assert.equal(opts.systemAudio,'include');assert.equal(opts.video.width.ideal,3840);assert.equal(opts.video.height.ideal,2160);return capture}}}})
class MockPC{
 static all=[]
 constructor(){this.connectionState='new';this.tracks=[];MockPC.all.push(this)}
 addTrack(t){this.tracks.push(t)}
 async createOffer(){return {type:'offer',sdp:'synthetic-offer'}}
 async createAnswer(){return {type:'answer',sdp:'synthetic-answer'}}
 async setLocalDescription(d){this.localDescription=d}
 async setRemoteDescription(d){this.remoteDescription=d}
 async addIceCandidate(c){this.candidate=c}
 close(){this.connectionState='closed'}
}
globalThis.RTCPeerConnection=MockPC
globalThis.MediaStream=class{
 constructor(tracks=[]){this.tracks=[...tracks]}
 getTracks(){return this.tracks}
 getAudioTracks(){return this.tracks.filter(t=>t.kind==='audio')}
 getVideoTracks(){return this.tracks.filter(t=>t.kind==='video')}
 addTrack(t){this.tracks.push(t)}
}
let hostSeat=null,viewerSeat='chair-0'
const a=[],b=[],hostMedia=[],viewerMedia=[],messages=[]
const host=createLoungeStream({send:m=>(a.push(m),true),self:()=> 'a',peers:()=>[{id:'b',chair:viewerSeat},{id:'c',chair:null}],chair:()=>hostSeat,connected:()=>true,onStream:s=>hostMedia.push(s),notice:m=>messages.push(m)})
await host.toggle();assert.equal(pickerCalls,0)
hostSeat='lecturer';await host.toggle();assert.equal(pickerCalls,1);assert(host.sharing);assert(a.some(m=>m.type==='lecture-stream'&&m.enabled))
await host.receive({type:'lecture-stream',host:'a'});await new Promise(r=>setTimeout(r,20))
assert(a.some(m=>m.type==='lecture-signal'&&m.to==='b'&&m.data.kind==='offer'));assert(!a.some(m=>m.to==='c'));assert.deepEqual(MockPC.all[0].tracks,[track,audio])
const viewer=createLoungeStream({send:m=>(b.push(m),true),self:()=> 'b',peers:()=>[{id:'a',chair:'lecturer'}],chair:()=>viewerSeat,connected:()=>true,onStream:s=>viewerMedia.push(s),notice(){}})
await viewer.receive({type:'lecture-stream',host:'a'})
await viewer.receive({type:'lecture-signal',from:'a',data:{kind:'offer',sdp:'synthetic-offer'}})
assert(b.some(m=>m.type==='lecture-signal'&&m.to==='a'&&m.data.kind==='answer'))
await host.receive({type:'lecture-signal',from:'b',data:{kind:'answer',sdp:'synthetic-answer'}})
MockPC.all.at(-1).ontrack({track,streams:[capture]})
const combined=viewerMedia.at(-1);assert.deepEqual(combined.getVideoTracks(),[track]);assert.equal(combined.getAudioTracks().length,0)
MockPC.all.at(-1).ontrack({track:audio,streams:[new MediaStream([audio])]})
assert.equal(viewerMedia.at(-1),combined);assert.deepEqual(combined.getAudioTracks(),[audio]);assert(host.sharingAudio);assert.equal(track.contentHint,'detail')
viewerSeat=null;viewer.reconcile();assert.equal(viewerMedia.at(-1),null)
host.stop();assert(track.stopped&&audio.stopped);assert(a.some(m=>m.type==='lecture-stream'&&!m.enabled));assert.equal(hostMedia.at(-1),null)
console.log('PASS: no capture without lecturer seat, explicit picker, source video and optional source audio, peer offer-answer, seated viewers, stop track')
