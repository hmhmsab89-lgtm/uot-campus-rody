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
msg(sockets[0],{type:'join',name:'Toot',avatar:'female'})
msg(sockets[1],{type:'join',name:'Rody'})
assert.ok(check(sockets[0],'welcome'));assert.ok(check(sockets[0],'peer'));assert.equal(sockets[1].messages.at(-1).peers[0].name,'Toot');assert.equal(sockets[1].messages.at(-1).peers[0].avatar,'female')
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
assert.equal(sockets.filter(s=>s.att.voice).length,7)
assert.equal(sockets[6].att.voice,true)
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
let db={}
const dir=new CampusRoom({storage:{transaction:fn=>fn({get:async k=>structuredClone(db[k]),put:async(k,v)=>{db[k]=structuredClone(v)}})}},{})
const request=(path,body)=>new Request('https://example.com'+path,body?{method:'POST',body:JSON.stringify(body)}:{})
const create=async body=>(await dir.fetch(request('/rooms/create',body))).json()
const pub=await create({visibility:'public',title:'Test public'})
const priv=await create({visibility:'private',password:'secret-pass'})
assert.match(pub.code,/^\d{3}$/);assert.match(priv.code,/^\d{3}$/);assert.notEqual(pub.code,priv.code)
const listing=await (await dir.fetch(request('/rooms'))).json()
assert.deepEqual(listing.rooms,[{code:pub.code,title:'Test public'}])
assert.equal((await dir.fetch(request('/rooms/join',{code:priv.code,password:'wrong'}))).status,403)
assert.equal((await (await dir.fetch(request('/rooms/join',{code:priv.code,password:'secret-pass'}))).json()).token,priv.token)
assert.equal((await (await dir.fetch(request('/rooms/join',{code:pub.code}))).json()).token,pub.token)
assert.notEqual(pub.token,priv.token)
const origin='https://hmhmsab89-lgtm.github.io'
const env={ROOMS:{idFromName:x=>x,get:()=>dir}}
const preflight=await worker.fetch(new Request('https://example.com/rooms/create',{method:'OPTIONS',headers:{Origin:origin}}),env)
assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),origin)
assert.equal((await worker.fetch(new Request('https://example.com/rooms',{headers:{Origin:'https://evil.example'}}),env)).status,403)
console.log('PASS: three-digit unique codes, public directory, private password, opaque room token, CORS')

const fullSockets=Array.from({length:20},(_,i)=>new Socket('full-'+i))
const fullRoom=new CampusRoom({getWebSockets:()=>fullSockets}, {})
for(const s of fullSockets)fullRoom.webSocketMessage(s,JSON.stringify({type:'join',name:s.att.id}))
for(const s of fullSockets)fullRoom.webSocketMessage(s,JSON.stringify({type:'voice',enabled:true}))
assert.equal(fullSockets.filter(s=>s.att.voice).length,20)
for(let i=1;i<20;i++)for(let j=0;j<4;j++)fullRoom.webSocketMessage(fullSockets[0],JSON.stringify({type:'signal',to:fullSockets[i].att.id,data:{kind:'ice',candidate:{candidate:'test-'+j}}}))
assert.equal(fullSockets.slice(1).reduce((n,s)=>n+s.messages.filter(m=>m.type==='signal').length,0),76)
assert.equal((await fullRoom.fetch(new Request('https://example.com/room/test'))).status,429)
console.log('PASS: 20 participants voice-enabled, 76 ICE messages, room capacity 20')
let target=''
const publicEnv={ROOMS:{idFromName:n=>{target=n;return n},get:()=>({fetch:()=>new Response('public room routing')})}}
const publicRes=await worker.fetch(new Request('https://example.com/room/public',{headers:{Origin:origin,Upgrade:'websocket'}}),publicEnv)
assert.equal(await publicRes.text(),'public room routing')
assert.equal(target,'public')
console.log('PASS: shared lobby route without room code; legacy rooms unaffected')
const musicSockets=[new Socket('music-1'),new Socket('music-2'),new Socket('music-3')]
const musicCtx={getWebSockets:()=>musicSockets.filter(s=>!s.closed)}
const musicRoom=new CampusRoom(musicCtx,{})
for(const s of musicSockets.slice(0,2))musicRoom.webSocketMessage(s,JSON.stringify({type:'join',name:s.att.id}))
musicRoom.webSocketMessage(musicSockets[0],JSON.stringify({type:'piano',track:'private-floating'}))
const first=musicSockets[0].messages.at(-1),second=musicSockets[1].messages.at(-1)
assert.equal(first.type,'piano');assert.deepEqual(first,second);assert.equal(first.state.track,'private-floating')
assert.equal(first.state.startAt-first.serverNow,1500)
const resumed=new CampusRoom(musicCtx,{})
resumed.webSocketMessage(musicSockets[2],JSON.stringify({type:'join',name:'late'}))
assert.deepEqual(musicSockets[2].messages.at(-1).piano,first.state)
assert.equal(resumed.pianoState(first.state.startAt+70000).track,null)
resumed.webSocketMessage(musicSockets[1],JSON.stringify({type:'piano',track:'other-track'}))
assert.equal(musicSockets[1].messages.at(-1).type,'error')
console.log('PASS: same piano timestamp broadcast, late join state restored, expiry, rate/track validation')
