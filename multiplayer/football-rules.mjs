// Football only uses an abstract virtual arena. It has no GPS or real-world access geometry.
export const FOOTBALL=Object.freeze({zone:11,halfLength:14,halfWidth:7.5,goalHalfWidth:2.15,matchMs:300000,maxTeam:2,contactRadius:.67})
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
// Contacts derive from consecutive validated virtual sport poses, not aim or buttons.
export function touchFootball(state,p,previous,now){
 if(!['playing','practice'].includes(state.phase)||now<state.kickoffUntil||!teamChoice(p.footballTeam)||p.seated||!p.footballWatch||!insideFootball(p.pos)||!insideFootball(previous))return null
 const dx=p.pos.x-previous.x,dz=p.pos.z-previous.z,len=Math.hypot(dx,dz)
 if(len<.035||len>1.55)return null // Reject spawn/teleport displacement.
 const ux=dx/len,uz=dz/len,b=state.ball
 const along=(b.x-previous.x)*ux+(b.z-previous.z)*uz
 if(along<-.20||along>len+FOOTBALL.contactRadius)return null
 const t=clamp(along,0,len),cx=previous.x+ux*t,cz=previous.z+uz*t
 const nx=b.x-cx,nz=b.z-cz,d=Math.hypot(nx,nz)
 if(d>FOOTBALL.contactRadius)return null
 // Only push toward the ball. A glancing contact deflects with the approach.
 const dot=nx*ux+nz*uz
 if(dot<-.10)return null
 const ax=ux*.8+(d>.015?nx/d:ux)*.2,az=uz*.8+(d>.015?nz/d:uz)*.2
 const norm=Math.hypot(ax,az)||1,speed=clamp(len/.2*2.25,2.4,13)
 const vx=ax/norm*speed+b.vx*.23,vz=az/norm*speed+b.vz*.23,cap=Math.max(1,Math.hypot(vx,vz)/14)
 // Separate the ball from the player's body, preserving boundary/goal logic.
 const x=clamp(p.pos.x+ax/norm*(FOOTBALL.contactRadius+.07),-FOOTBALL.halfLength+.035,FOOTBALL.halfLength-.035)
 const z=clamp(p.pos.z+az/norm*(FOOTBALL.contactRadius+.07),-FOOTBALL.halfWidth+.035,FOOTBALL.halfWidth-.035)
 return {...state,rev:state.rev+1,at:now,ball:{x,z,vx:vx/cap,vz:vz/cap}}
}
