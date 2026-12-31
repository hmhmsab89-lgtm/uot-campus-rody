import assert from 'node:assert/strict'
import {CampusRoom} from '../multiplayer/worker.mjs'
import {freshFootball,advanceFootball,touchFootball,reconcileFootball,footballSpawn,FOOTBALL} from '../multiplayer/football-rules.mjs'
const real=Date.now;let now=100000;Date.now=()=>now
class S{constructor(id){this.att={id,name:null,at:now,voice:false,rateAt:0,rate:0,chatAt:0,voiceAt:0};this.messages=[]}deserializeAttachment(){return structuredClone(this.att)}serializeAttachment(a){this.att=structuredClone(a)}send(s){this.messages.push(JSON.parse(s))}close(){this.closed=true}}
const sockets=Array.from({length:6},(_,i)=>new S('p'+i));const room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {})
const send=(i,m)=>room.webSocketMessage(sockets[i],JSON.stringify(m));const state=i=>sockets[i].messages.findLast(m=>m.type==='football')?.state;const msg=i=>sockets[i].messages.findLast(m=>m.type==='football');
const pos=(x,z)=>({x,y:0,z,yaw:Math.PI/2,zone:FOOTBALL.zone})
try{
 for(let i=0;i<6;i++)send(i,{type:'join',name:'P'+i})
 send(0,{type:'football-watch',enabled:true});send(0,{type:'football-team',team:'blue'});assert.equal(state(0).phase,'practice')
 send(1,{type:'football-watch',enabled:true});send(1,{type:'football-team',team:'red'});assert.equal(state(0).phase,'playing');assert.equal(state(1).endsAt,now+300000+FOOTBALL.kickoffMs)
 send(2,{type:'football-watch',enabled:true});send(2,{type:'football-team',team:'blue'});send(3,{type:'football-watch',enabled:true});send(3,{type:'football-team',team:'blue'});assert.equal(sockets[3].att.footballTeam,null)
 assert.equal(state(4).phase,'playing')
 now+=FOOTBALL.kickoffMs+200;send(0,{type:'move',pos:pos(-1.7,0)});send(1,{type:'move',pos:pos(-8,0)})
 now+=200;send(1,{type:'move',pos:pos(-7,0)});assert.equal(state(1).ball.vx,0)
 // A passer receives state but cannot move the ball. No action button or yaw input.
 send(4,{type:'move',pos:pos(-.7,0)});now+=200;send(4,{type:'move',pos:pos(-.1,0)});assert.equal(state(4).ball.vx,0)
 send(0,{type:'move',pos:pos(-.7,0)});now+=200;send(0,{type:'move',pos:pos(-.10,0)})
 assert(state(1).ball.vx>4);assert.equal(state(1).event.kind,'touch');assert.deepEqual(state(0).event,state(4).event);assert.equal(state(0).rev,state(1).rev);assert.equal(state(4).rev,state(1).rev)
 now+=1000;send(1,{type:'football-poll'});assert(state(1).ball.x>3)
 // Hibernation rebuilds from serialized state; no score/ball loss.
 const resumed=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {});assert(resumed.sportState(now).ball.x>3)
 // Simulated goal line crossing and wall correction, no physical scene coordinates.
 let goal={...freshFootball(now),phase:'playing',endsAt:now+50000,ball:{x:13.8,z:0,vx:9,vz:0}};assert.equal(advanceFootball(goal,now+120).blue,1)
 const bounce={...goal,ball:{x:13.8,z:5,vx:9,vz:0}};assert(advanceFootball(bounce,now+120).ball.vx<0);assert.equal(advanceFootball(bounce,now+120).event.kind,'bounce');assert.equal(advanceFootball(bounce,now+120).blue,0)
 // Goal resets both teams to their own slots (not passers), and locks movement.
 const goalState={...goal,rev:state(0).rev+5};room.sportPublish(goalState,now)
 now+=200;send(0,{type:'football-poll'});const reset=state(0)
 assert.equal(reset.blue,1);assert.equal(reset.event.kind,'goal');assert.deepEqual(reset.event,state(4).event);assert.equal(reset.ball.x,0);assert.equal(reset.kickoffUntil,now+FOOTBALL.kickoffMs)
 assert.deepEqual(sockets[0].att.pos,footballSpawn('blue',msg(0).members,'p0'))
 assert.deepEqual(sockets[1].att.pos,footballSpawn('red',msg(0).members,'p1'))
 assert.notEqual(sockets[2].att.pos.z,sockets[0].att.pos.z)
 const restartPose=sockets[0].att.pos;now+=200;send(0,{type:'move',pos:pos(0,0)});assert.deepEqual(sockets[0].att.pos,restartPose)
 assert.equal(sockets[4].att.pos.x,-.1)
 now+=FOOTBALL.kickoffMs;send(0,{type:'move',pos:pos(-4.5,-1)});assert.equal(sockets[0].att.pos.x,-4.5)
 const player={footballTeam:'blue',footballWatch:true,pos:pos(-.3,0)}
 const rest={...freshFootball(now),phase:'practice'}
 const walk=touchFootball(rest,player,pos(-.8,0),now,.2)
 const run=touchFootball(rest,player,pos(-1.3,0),now,.2)
 assert(walk&&run&&run.ball.vx>walk.ball.vx);assert(Math.abs(walk.ball.x)<=.23)
 assert.equal(touchFootball(rest,{...player,pos:pos(-1,0)},pos(-.4,0),now),null)
 const coast=advanceFootball(run,now+1000);assert(coast.ball.vx>0&&coast.ball.vx<run.ball.vx)
 let ended=advanceFootball(goal,now+60000);assert.equal(ended.phase,'finished')
 now+=1200;send(1,{type:'football-watch',enabled:false});assert.equal(state(0).phase,'practice');room.webSocketClose(sockets[0]);assert(!msg(2).members.some(p=>p.id==='p0'))
 console.log('PASS: football solo practice, shared match clock and ball, 2 per team, passers see live state, far contact rejection, room hibernation, goals/bounces, leaving')
}finally{Date.now=real}
