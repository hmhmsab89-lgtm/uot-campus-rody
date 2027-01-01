import assert from 'node:assert/strict'
import {CampusRoom} from '../multiplayer/worker.mjs'
import {lessons} from '../src/floors.js'
import {screenPayload,classroomKey,videoSeconds} from '../multiplayer/screen-rules.mjs'
class Socket{constructor(id){this.att={id,at:Date.now(),rate:0,rateAt:0};this.messages=[]}deserializeAttachment(){return structuredClone(this.att)}serializeAttachment(v){this.att=structuredClone(v)}send(x){this.messages.push(JSON.parse(x))}close(){this.closed=true}}
const sockets=[0,1,2,3].map(i=>new Socket('test-'+i)),room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)},{})
const send=(s,m)=>room.webSocketMessage(s,JSON.stringify(m))
const room1=lessons[0],room2=lessons.find(r=>r.id!==room1.id)
const pose=r=>({x:r.x,y:r.floor*3.6,z:r.z,yaw:0,zone:r.floor})
for(let i=0;i<sockets.length;i++)send(sockets[i],{type:'join',name:'Player '+i})
const [a,b,c,d]=sockets
send(a,{type:'move',pos:pose(room1)});send(b,{type:'move',pos:pose(room1)});send(c,{type:'move',pos:pose(room2)})
assert(classroomKey(pose(room1))!==classroomKey(pose(room2)))
send(a,{type:'screen-share',kind:'youtube',videoId:'AbCdEf12345',seconds:17,playing:true})
const shared=b.messages.at(-1);assert.equal(shared.type,'screen');assert.equal(shared.state.videoId,'AbCdEf12345');assert.equal(shared.state.owner,a.att.id);assert.equal(videoSeconds(shared.state,shared.state.at+5000),22)
assert(!c.messages.some(m=>m.type==='screen'&&m.state?.videoId))
send(b,{type:'screen-share',kind:'youtube',videoId:'12345AbCdEf',seconds:0,playing:true});assert.equal(b.messages.at(-1).type,'screen-denied')
const outsideCount=c.messages.length
send(b,{type:'screen-fit',fill:false})
assert.equal(a.att.screen.fill,false);assert.deepEqual(a.messages.at(-1),{type:'screen-fit',room:room1.id,fill:false});assert.deepEqual(b.messages.at(-1),a.messages.at(-1));assert.equal(c.messages.length,outsideCount)
send(c,{type:'screen-fit',fill:true});assert.equal(a.att.screen.fill,false,'outside classroom cannot resize')
a.att.screenAt=0;send(a,{type:'screen-share',kind:'youtube',videoId:'AbCdEf12345',seconds:18,playing:true});assert.equal(b.messages.at(-1).state.fill,false,'timing updates preserve fill mode')
send(d,{type:'move',pos:pose(room1)});assert.equal(d.messages.at(-1).state.videoId,'AbCdEf12345');assert.equal(d.messages.at(-1).state.fill,false,'late join receives current fit')
b.att.screenFitAt=0;send(b,{type:'screen-fit',fill:true});assert.equal(a.att.screen.fill,true)
console.log('PASS: shared fit control, classroom isolation, late join and persistent mode across sync')

a.att.screenAt=0
send(a,{type:'screen-share',kind:'pdf',page:1,total:3,image:'data:image/jpeg;base64,/9j/AAAA'})
assert.equal(b.messages.at(-1).state.image,'data:image/jpeg;base64,/9j/AAAA');assert(!('image'in a.att.screen))
d.att.screenRequestAt=0;send(d,{type:'screen-request'});assert.equal(a.messages.at(-1).type,'screen-resend')
assert(!screenPayload({kind:'pdf',page:1,total:1,image:'data:image/svg+xml;base64,abc'}))
a.att.moveAt=0;send(a,{type:'move',pos:pose(room2)})
assert.equal(a.att.screen,undefined);assert.equal(b.messages.at(-1).state,null)
console.log('PASS: shared video timestamp, PDF relay, classroom isolation, presenter lock, late join, leave and no retained PDF data')
// Any student in the same virtual classroom can deliberately replace or stop
// the presentation; a stale update from a former presenter cannot seize it.
a.att.moveAt=0;send(a,{type:'move',pos:pose(room1)});a.att.screenAt=0
send(a,{type:'screen-share',kind:'youtube',videoId:'AbCdEf12345',seconds:0,playing:true,takeover:true})
b.att.screenAt=0;send(b,{type:'screen-share',kind:'youtube',videoId:'12345AbCdEf',seconds:0,playing:true,takeover:true})
assert.equal(b.att.screen.owner,b.att.id);assert.equal(a.att.screen,undefined)
a.att.screenAt=0;send(a,{type:'screen-share',kind:'youtube',videoId:'AbCdEf12345',seconds:10,playing:true})
assert.equal(a.messages.at(-1).type,'screen-denied');assert.equal(b.att.screen.videoId,'12345AbCdEf')
send(c,{type:'screen-stop'});assert(b.att.screen)
send(a,{type:'screen-stop'});assert.equal(b.att.screen,undefined);assert.equal(b.messages.at(-1).state,null)
console.log('PASS: explicit same-class takeover and stop from any player; outside class and stale sync cannot control')

assert(screenPayload({kind:'pdf',page:1,total:1,image:'data:image/png;base64,iVBORw0KGgoAAAA'}));assert(screenPayload({kind:'pdf',page:2,total:2,image:'data:image/webp;base64,UklGRABC'}));assert.equal(screenPayload({kind:'pdf',page:1,total:1,image:'data:image/png;base64,iVBORw0KGgo'+'A'.repeat(360000)}),null);console.log('PASS: bounded JPEG, PNG, and WebP page images; oversize and SVG rejected')
