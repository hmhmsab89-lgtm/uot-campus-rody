import assert from 'node:assert/strict'
import worker,{CampusRoom,validPosition} from '../multiplayer/worker.mjs'
class Socket{
 constructor(id){this.att={id,name:null,voice:false,pos:null,at:Date.now(),rateAt:0,rate:0,chatAt:0,voiceAt:0,signalAt:0,signals:0};this.messages=[]}
 deserializeAttachment(){return structuredClone(this.att)}
 serializeAttachment(p){this.att=structuredClone(p)}
 send(s){this.messages.push(JSON.parse(s))}
 close(){this.closed=true}
}
const sockets=Array.from({length:8},(_,i)=>new Socket('p'+i))
const room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {})
const msg=(s,m)=>room.webSocketMessage(s,JSON.stringify(m))
const check=(s,type)=>s.messages.some(m=>m.type===type)
msg(sockets[0],{type:'join',name:'Toot'})
msg(sockets[1],{type:'join',name:'Rody'})
assert.ok(check(sockets[0],'welcome'));assert.ok(check(sockets[0],'peer'));assert.equal(sockets[1].messages.at(-1).peers[0].name,'Toot')
assert.equal(validPosition({x:Infinity,y:0,z:0,yaw:0,zone:0}),null)
assert.equal(validPosition({x:0,y:100,z:0,yaw:0,zone:0}),null)
msg(sockets[0],{type:'move',pos:{x:1.234,y:0,z:2.2,yaw:0,zone:0}})
assert.equal(sockets[1].messages.at(-1).type,'move')
assert.equal(sockets[1].messages.at(-1).pos.x,1.23)
msg(sockets[0],{type:'chat',text:'هلا رودي'})
assert.equal(sockets[1].messages.at(-1).text,'هلا رودي')
msg(sockets[0],{type:'chat',text:'duplicate'})
assert.equal(sockets[0].messages.at(-1).type,'error')
assert.equal(sockets[1].messages.at(-1).text,'هلا رودي')
for(let i=2;i<8;i++)msg(sockets[i],{type:'join',name:'student'+i})
for(let i=0;i<7;i++)msg(sockets[i],{type:'voice',enabled:true})
assert.equal(sockets.filter(s=>s.att.voice).length,6)
assert.equal(sockets[6].messages.at(-1).type,'voice-denied')
const count=sockets[2].messages.length
msg(sockets[0],{type:'signal',to:sockets[1].att.id,data:{kind:'offer',sdp:'test'}})
assert.equal(sockets[1].messages.at(-1).type,'signal')
assert.equal(sockets[2].messages.length,count)
msg(sockets[7],{type:'signal',to:'p1',data:{kind:'offer',sdp:'bad'}})
assert.equal(sockets[1].messages.at(-1).data.sdp,'test')
room.webSocketClose(sockets[0])
assert.equal(sockets[1].messages.at(-1).type,'leave')
const forbidden=await worker.fetch(new Request('https://example.com/room/ABCDEFGH',{headers:{Upgrade:'websocket',Origin:'https://example.com'}}),{})
assert.equal(forbidden.status,403)
const health=await worker.fetch(new Request('https://example.com/health'),{})
assert.equal(await health.text(),'ok')
console.log('PASS: private room, join, motion, names, chat, limits, voice signaling, leave, origin')
