// Football only uses an abstract virtual arena. It has no GPS or real-world access geometry.
export const FOOTBALL=Object.freeze({zone:11,halfLength:14,halfWidth:7.5,goalHalfWidth:2.15,matchMs:300000,maxTeam:2,kickRange:1.45})
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export const teamChoice=t=>t==='blue'||t==='red'?t:null
export function freshFootball(now=Date.now()){return {rev:0,phase:'lobby',blue:0,red:0,endsAt:0,at:now,ball:{x:0,z:0,vx:0,vz:0},kickoffUntil:0}}
export function footballMembers(peers){return peers.filter(p=>p.footballWatch).map(p=>({id:p.id,name:p.name,team:teamChoice(p.footballTeam)}))}
export function reconcileFootball(state,members,now,reset=false){
 const blue=members.filter(p=>p.team==='blue').length,red=members.filter(p=>p.team==='red').length
 if(!blue&&!red){
  return state.phase==='lobby'?state:{...freshFootball(now),rev:state.rev+1}
 }
 if(!blue||!red){
  return state.phase==='practice'?state:{...freshFootball(now),rev:state.rev+1,phase:'practice'}
 }
 if(state.phase==='lobby'||state.phase==='practice'||reset)return {...freshFootball(now),rev:state.rev+1,phase:'playing',endsAt:now+FOOTBALL.matchMs,kickoffUntil:now+1000}
 return state
}
export function insideFootball(pos){return !!pos&&pos.zone===FOOTBALL.zone&&Number.isFinite(pos.x)&&Number.isFinite(pos.z)&&Math.abs(pos.x)<=FOOTBALL.halfLength+.25&&Math.abs(pos.z)<=FOOTBALL.halfWidth+.25}
export function advanceFootball(state,now){
 if(!state||!['playing','practice'].includes(state.phase))return state
 if(state.phase==='playing'&&now>=state.endsAt)return {...state,rev:state.rev+1,phase:'finished',at:now,ball:{...state.ball,vx:0,vz:0}}
 if(now<=state.at||now<=state.kickoffUntil)return state
 const b={...state.ball};if(Math.hypot(b.vx,b.vz)<.04)return state
 let sec=Math.min(8,(now-state.at)/1000),scored=null
 while(sec>0){
  const dt=Math.min(.04,sec);sec-=dt
  b.x+=b.vx*dt;b.z+=b.vz*dt
  if(Math.abs(b.x)>=FOOTBALL.halfLength){
   if(Math.abs(b.z)<FOOTBALL.goalHalfWidth){scored=b.x>0?'blue':'red';break}
   b.x=clamp(b.x,-FOOTBALL.halfLength+.1,FOOTBALL.halfLength-.1);b.vx*=-.60
  }
  if(Math.abs(b.z)>=FOOTBALL.halfWidth){b.z=clamp(b.z,-FOOTBALL.halfWidth+.1,FOOTBALL.halfWidth-.1);b.vz*=-.60}
  const drag=Math.exp(-1.18*dt);b.vx*=drag;b.vz*=drag
 }
 if(scored)return {...state,rev:state.rev+1,[scored]:state[scored]+1,at:now,kickoffUntil:now+1000,ball:{x:0,z:0,vx:0,vz:0}}
 if(Math.hypot(b.vx,b.vz)<.08)b.vx=b.vz=0
 return {...state,rev:state.rev+1,at:now,ball:b}
}
export function kickFootball(state,p,kind,yaw,now){
 if(!['playing','practice'].includes(state.phase)||now<state.kickoffUntil||!teamChoice(p.footballTeam)||p.seated||!p.footballWatch||!insideFootball(p.pos)||!['pass','shoot'].includes(kind)||!Number.isFinite(yaw))return null
 if(Math.hypot(p.pos.x-state.ball.x,p.pos.z-state.ball.z)>FOOTBALL.kickRange)return null
 const speed=kind==='shoot'?14:6.6
 return {...state,rev:state.rev+1,at:now,ball:{...state.ball,vx:Math.sin(yaw)*speed,vz:-Math.cos(yaw)*speed}}
}
