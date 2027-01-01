import assert from 'node:assert/strict'
import {CampusRoom} from '../multiplayer/worker.mjs'
import {loungeChairs,chairPosition,LECTURER,loungeRoom} from '../multiplayer/lounge-rules.mjs'
class Socket{constructor(id){this.att={id,at:Date.now(),rate:0,rateAt:0};this.messages=[]}deserializeAttachment(){return structuredClone(this.att)}serializeAttachment(v){this.att=structuredClone(v)}send(x){this.messages.push(JSON.parse(x))}close(){this.closed=true}}
const sockets=['a','b','c','d'].map(id=>new Socket(id)),room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)},{})
const send=(s,m)=>room.webSocketMessage(s,JSON.stringify(m))
for(const s of sockets)send(s,{type:'join',name:s.att.id})
const [a,b,c,d]=sockets,student=loungeChairs.find(x=>x.role==='student').id
send(a,{type:'move',pos:chairPosition(LECTURER)});send(b,{type:'move',pos:chairPosition(student)});send(c,{type:'move',pos:chairPosition(student)})
send(a,{type:'lounge-chair',chair:LECTURER});send(b,{type:'lounge-chair',chair:student})
assert.equal(a.att.loungeChair,LECTURER);assert.equal(b.att.loungeChair,student)
send(c,{type:'lounge-chair',chair:student});assert.equal(c.messages.at(-1).type,'lounge-denied')
send(b,{type:'lecture-stream',enabled:true});assert(!b.att.lectureSharing)
send(a,{type:'lecture-stream',enabled:true});assert.equal(a.att.lectureSharing,true)
send(b,{type:'screen-fit',fill:false});assert.equal(a.att.lectureFill,false);assert.equal(b.messages.at(-1).fill,false);assert.equal(c.messages.at(-1).fill,false)
b.att.screenRequestAt=0;send(b,{type:'screen-request'});assert.equal(b.messages.at(-1).fill,false)
send(a,{type:'screen-fit',fill:true});assert.equal(a.att.lectureFill,true)

send(a,{type:'lecture-signal',to:'b',data:{kind:'offer',sdp:'test'}});assert.equal(b.messages.at(-1).type,'lecture-signal')
const before=c.messages.length;send(a,{type:'lecture-signal',to:'c',data:{kind:'offer',sdp:'not seated'}});assert.equal(c.messages.length,before)
send(b,{type:'lecture-signal',to:'a',data:{kind:'answer',sdp:'test'}});assert.equal(a.messages.at(-1).type,'lecture-signal')
send(b,{type:'screen-share',kind:'youtube',videoId:'AbCdEf12345',seconds:0,playing:true,takeover:true});assert.equal(b.messages.at(-1).type,'screen-denied')
send(a,{type:'lounge-chair',chair:null});assert(!a.att.lectureSharing);assert(b.messages.some(x=>x.type==='lecture-stream'&&x.host===null))
d.att.moveAt=0;send(d,{type:'move',pos:{x:loungeRoom.x,y:0,z:loungeRoom.z+5,yaw:0,zone:loungeRoom.floor}});send(d,{type:'lounge-door',open:false});assert.equal(room.loungeDoorState(),false)
send(d,{type:'lounge-door',open:true});assert.equal(room.loungeDoorState(),false) // rate-limited, decorative only
console.log('PASS: virtual exclusive chairs, lecturer-only screen share signaling, seated viewers only, stop on stand, decorative door state')
