// Football only uses an abstract virtual arena. It has no GPS or real-world access geometry.
export const FOOTBALL=Object.freeze({zone:11,halfLength:14,halfWidth:7.5,goalHalfWidth:2.15,matchMs:300000,maxTeam:2,contactRadius:.54,ballRadius:.24,kickoffMs:3000})
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export const teamChoice=t=>t==='blue'||t==='red'?t:null
export function freshFootball(now=Date.now()){return {rev:0,phase:'lobby',blue:0,red:0,endsAt:0,at:now,ball:{x:0,z:0,vx:0,vz:0},kickoffUntil:0,kickoffId:0,event:null}}
export function footballMembers(peers){return peers.filter(p=>p.footballWatch).map(p=>({id:p.id,name:p.name,team:teamChoice(p.footballTeam)}))}
// Team-relative positions, shared by client and server.
export function footballSpawn(team,members,id){
 const idx=members.filter(v=>v.team===team).findIndex(v=>v.id===id)
 return {x:team==='blue'?-5:team==='red'?5:0,y:0,z:team?(idx===1?1.9:-1):8.8,yaw:team==='blue'?Math.PI/2:team==='red'?-Math.PI/2:0,zone:FOOTBALL.zone}
}
export function reconcileFootball(state,members,now,reset=false){
 const blue=members.filter(p=>p.team==='blue').length,red=members.filter(p=>p.team==='red').length
 if(!blue&&!red){
  return state.phase==='lobby'?state:{...freshFootball(now),rev:state.rev+1}
 }
 if(!blue||!red){
  return state.phase==='practice'?state:{...freshFootball(now),rev:state.rev+1,phase:'practice'}
 }
 if(state.phase==='lobby'||state.phase==='practice'||reset)return {...freshFootball(now),rev:state.rev+1,phase:'playing',endsAt:now+FOOTBALL.matchMs+FOOTBALL.kickoffMs,kickoffUntil:now+FOOTBALL.kickoffMs,kickoffId:state.rev+1}
 return state
}
export function insideFootball(pos){return !!pos&&pos.zone===FOOTBALL.zone&&Number.isFinite(pos.x)&&Number.isFinite(pos.z)&&Math.abs(pos.x)<=FOOTBALL.halfLength+.25&&Math.abs(pos.z)<=FOOTBALL.halfWidth+.25}
export function advanceFootball(state,now){
 if(!state||!['playing','practice'].includes(state.phase))return state
 if(state.phase==='playing'&&now>=state.endsAt)return {...state,rev:state.rev+1,phase:'finished',at:now,ball:{...state.ball,vx:0,vz:0}}
 if(now<=state.at||now<=state.kickoffUntil)return state
 const b={...state.ball};if(Math.hypot(b.vx,b.vz)<.04)return state
 let sec=Math.min(10,(now-Math.max(state.at,state.kickoffUntil))/1000),scored=null,event=state.event||null
 while(sec>0){
  const dt=Math.min(.016,sec);sec-=dt
  b.x+=b.vx*dt;b.z+=b.vz*dt
  if(Math.abs(b.x)>=FOOTBALL.halfLength){
   if(Math.abs(b.z)<=FOOTBALL.goalHalfWidth-FOOTBALL.ballRadius){scored=b.x>0?'blue':'red';break}
   b.x=clamp(b.x,-FOOTBALL.halfLength+.1,FOOTBALL.halfLength-.1);event={id:state.rev+1,kind:'bounce',x:b.x,z:b.z,strength:Math.abs(b.vx),at:now-sec*1000};b.vx*=-.56;b.vz*=.92
  }
  if(Math.abs(b.z)>=FOOTBALL.halfWidth){b.z=clamp(b.z,-FOOTBALL.halfWidth+.1,FOOTBALL.halfWidth-.1);event={id:state.rev+1,kind:'bounce',x:b.x,z:b.z,strength:Math.abs(b.vz),at:now-sec*1000};b.vz*=-.56;b.vx*=.92}
  // Rolling resistance plus modest speed-dependent loss. The ball comes to rest.
  const speed=Math.hypot(b.vx,b.vz),next=Math.max(0,speed-(.48+.34*speed)*dt)
  const drag=speed?next/speed:0;b.vx*=drag;b.vz*=drag
 }
 if(scored)return {...state,rev:state.rev+1,event:{id:state.rev+1,kind:'goal',x:b.x,z:b.z,strength:1,at:now},[scored]:state[scored]+1,at:now,kickoffId:state.rev+1,kickoffUntil:now+FOOTBALL.kickoffMs,endsAt:state.phase==='playing'?state.endsAt+FOOTBALL.kickoffMs:state.endsAt,ball:{x:0,z:0,vx:0,vz:0}}
 if(Math.hypot(b.vx,b.vz)<.08)b.vx=b.vz=0
 return {...state,rev:state.rev+1,at:now,event,ball:b}
}
// Contacts derive from consecutive validated virtual sport poses, not aim or buttons.
export function touchFootball(state,p,previous,now,moveSeconds=.2){
 if(!['playing','practice'].includes(state.phase)||now<state.kickoffUntil||!teamChoice(p.footballTeam)||p.seated||!p.footballWatch||!insideFootball(p.pos)||!insideFootball(previous))return null
 const dx=p.pos.x-previous.x,dz=p.pos.z-previous.z,len=Math.hypot(dx,dz)
 if(len<.025||len>1.55)return null
 const ux=dx/len,uz=dz/len,b=state.ball,r=FOOTBALL.contactRadius
 const bx=b.x-previous.x,bz=b.z-previous.z,along=bx*ux+bz*uz
 const perpendicular2=Math.max(0,bx*bx+bz*bz-along*along)
 if(along<-.08||perpendicular2>r*r)return null
 const impact=along-Math.sqrt(Math.max(0,r*r-perpendicular2))
 if(impact>len)return null
 const t=clamp(impact,0,len),nx0=bx-ux*t,nz0=bz-uz*t,dist=Math.hypot(nx0,nz0)
 const nx=dist>.01?nx0/dist:ux,nz=dist>.01?nz0/dist:uz
 const speed=clamp(len/clamp(moveSeconds,.15,.25),0,6.4)
 const approach=speed*(ux*nx+uz*nz),normalVelocity=b.vx*nx+b.vz*nz
 // Transfer only relative motion along the contact normal. A glancing touch
 // deflects the ball naturally and a moving-away player cannot pull it.
 const relative=approach-normalVelocity
 if(approach<=.025||relative<=.025)return null
 const impulse=relative*1.72
 const vx=b.vx+nx*impulse,vz=b.vz+nz*impulse,cap=Math.max(1,Math.hypot(vx,vz)/12)
 // Bounded overlap correction, not a teleport to the player's front.
 const ex=b.x-p.pos.x,ez=b.z-p.pos.z,overlap=Math.max(0,r-Math.hypot(ex,ez))
 const correction=Math.min(.23,overlap)
 const x=clamp(b.x+nx*correction,-FOOTBALL.halfLength+.015,FOOTBALL.halfLength-.015)
 const z=clamp(b.z+nz*correction,-FOOTBALL.halfWidth+.015,FOOTBALL.halfWidth-.015)
 return {...state,rev:state.rev+1,at:now,event:{id:state.rev+1,kind:'touch',x:b.x,z:b.z,strength:Math.min(12,impulse),at:now},ball:{x,z,vx:vx/cap,vz:vz/cap}}
}
