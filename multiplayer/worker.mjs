import {LOUNGE_ID,LECTURER,loungeChair,chairPosition,nearLoungeChair,nearLoungeDoor} from './lounge-rules.mjs'
import {classroomKey,screenPayload,MAX_SCREEN_PACKET} from './screen-rules.mjs'
import {nearVirtual,nearVirtualMusician,validEmote} from './social-rules.mjs'
import {FOOTBALL,insideFootball,footballSpawn,teamChoice,freshFootball,footballMembers,reconcileFootball,advanceFootball,touchFootball} from './football-rules.mjs'
// Social game rooms: no GPS, account database, recordings or message storage.
// Directory stores only room metadata and opaque connection capabilities.
const ROOM=/^(?:public|[A-Z0-9]{8,12}|[a-f0-9]{32})$/
const CODE=/^\d{3}$/
const ROOM_TTL=6*60*60*1000
const CAP=100
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}})
const secret=()=>crypto.randomUUID().replaceAll("-","")
export async function passwordHash(salt,password){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+"|"+password))),x=>x.toString(16).padStart(2,"0")).join("")}
const cors=(response,origin)=>{const h=new Headers(response.headers);h.set("Access-Control-Allow-Origin",origin);h.set("Vary","Origin");h.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");h.set("Access-Control-Allow-Headers","Content-Type");return new Response(response.body,{status:response.status,headers:h})}
const MAX_PLAYERS=20,MAX_VOICE=20
const MAX_LEN=16384
const PIANO_TRACKS=Object.freeze({'private-interstellar':159.87,'private-floating':69.59,'private-comptine':35.97})
const allowedOrigin=(origin,env)=>origin==='https://hmhmsab89-lgtm.github.io'||origin==='https://blackangiliq.github.io'||(env.DEV_ORIGIN&&origin===env.DEV_ORIGIN)
const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):''
const avatarChoice=v=>v==='female'?'female':v==='male'?'male':'auto'
const publicPeer=p=>({id:p.id,name:p.name,voice:p.voice,pos:p.pos,avatar:avatarChoice(p.avatar),chair:p.loungeChair||null})
const finite=n=>typeof n==='number'&&Number.isFinite(n)
export function validPosition(p){
 if(!p||!['x','y','z','yaw'].every(k=>finite(p[k])))return null
 if(Math.abs(p.x)>300||Math.abs(p.z)>300||p.y< -10||p.y>50||!Number.isInteger(p.zone)||p.zone< -1||p.zone>12)return null
 return {x:Math.round(p.x*100)/100,y:Math.round(p.y*100)/100,z:Math.round(p.z*100)/100,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),zone:p.zone,...(p.phone===true&&p.zone!==FOOTBALL.zone?{phone:true}:{})}
}
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  if(url.pathname==='/health')return new Response('ok',{headers:{'content-type':'text/plain'}})
  if(['/rooms','/rooms/create','/rooms/join'].includes(url.pathname)){
   const origin=request.headers.get('Origin')
   if(!allowedOrigin(origin,env))return new Response('Forbidden',{status:403})
   if(request.method==='OPTIONS')return cors(new Response(null,{status:204}),origin)
   if((url.pathname==='/rooms'&&request.method!=='GET')||(url.pathname!=='/rooms'&&request.method!=='POST'))return cors(json({error:'method'},405),origin)
   return cors(await env.ROOMS.get(env.ROOMS.idFromName('directory-v2')).fetch(request),origin)
  }
  const room=url.pathname.match(/^\/room\/([A-Za-z0-9]+)$/)?.[1]
  if(!room||!ROOM.test(room)||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Not found',{status:404})
  if(!allowedOrigin(request.headers.get('Origin'),env))return new Response('Forbidden',{status:403})
  return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request)
 }
}
export class CampusRoom {
 constructor(ctx,env){this.ctx=ctx;this.env=env}
 sockets(){return this.ctx.getWebSockets()}
 seatHolder(except){return this.peers(except).find(p=>p.seated===true)||null}
 pianoState(now){
  const states=[this.piano,...this.sockets().map(ws=>ws.deserializeAttachment()?.piano)].filter(Boolean)
  const latest=states.sort((a,b)=>b.updatedAt-a.updatedAt)[0]
  if(!latest)return null
  return latest.track&&now>=latest.startAt+latest.duration*1000?{...latest,track:null}:latest
 }
 setPiano(state,now){
  this.piano=state
  for(const ws of this.sockets()){const p=ws.deserializeAttachment();if(p?.name){p.piano=state;ws.serializeAttachment(p)}}
  this.broadcast({type:'piano',state,serverNow:now})
 }
 sportState(now){
  const states=[this.football,...this.sockets().map(ws=>ws.deserializeAttachment()?.football)].filter(Boolean)
  return advanceFootball(states.sort((a,b)=>b.rev-a.rev)[0]||freshFootball(now),now)
 }
 sportPublish(state,now,except,only=null){
  const members=footballMembers(this.peers(except))
  this.football=state
  // Reset only the sport participants, never ordinary campus visitors.
  const resetMoves=[]
  for(const ws of this.sockets()){
   if(ws===except||only&&ws!==only)continue
   const p=ws.deserializeAttachment()
   if(p?.name){
    p.football=state
    if(p.footballWatch&&p.footballTeam&&state.kickoffId&&now<state.kickoffUntil&&p.footballKickoff!==state.kickoffId){
     p.footballKickoff=state.kickoffId;p.pos=footballSpawn(p.footballTeam,members,p.id);p.moveAt=now
     resetMoves.push({type:'move',id:p.id,pos:p.pos})
    }
    ws.serializeAttachment(p);this.send(ws,{type:'football',state,members,serverNow:now})
   }
  }
  for(const m of resetMoves)this.broadcast(m)

 }
 sportMessage(ws,p,m,now){
  if(m.type==='football-watch'){
   p.footballWatch=m.enabled===true;p.footballTeam=null;p.footballKickoff=0;delete p.football;ws.serializeAttachment(p)
   let state=this.sportState(now);state=reconcileFootball(state,footballMembers(this.peers()),now)
   if(!this.peers().some(x=>x.footballWatch))state={...freshFootball(now),rev:state.rev+1}
   this.sportPublish(state,now);return
  }
  if(!p.footballWatch)return
  let state=this.sportState(now),members=footballMembers(this.peers())
  if(m.type==='football-team'){
   if(now-(p.footballTeamAt||0)<700)return
   const team=teamChoice(m.team)
   if(m.team!==null&&!team)return
   if(team&&members.filter(v=>v.id!==p.id&&v.team===team).length>=FOOTBALL.maxTeam){this.send(ws,{type:'error',message:'الفريق ممتلئ'});return}
   p.footballTeam=team;p.footballTeamAt=now;p.footballKickoff=0;ws.serializeAttachment(p)
   state=reconcileFootball(state,footballMembers(this.peers()),now);this.sportPublish(state,now);return
  }
  if(m.type==='football-restart'){
   if(state.phase!=='finished'||!p.footballTeam)return
   this.sportPublish(reconcileFootball(state,members,now,true),now);return
  }
  if(m.type==='football-poll'){
   if(now-(p.footballPollAt||0)<650)return
   p.footballPollAt=now;ws.serializeAttachment(p)
   const before=this.football;state=reconcileFootball(state,members,now)
   // Broadcast only actual changes; idle requests merely synchronize the requester.
   this.sportPublish(state,now,undefined,before&&state.rev===before.rev?ws:null)
  }
 }
 loungeDoorState(){return this.sockets().map(s=>s.deserializeAttachment()?.loungeDoor).filter(Boolean).sort((a,b)=>b.at-a.at)[0]?.open??true}
 lectureHost(except){return this.peers(except).find(p=>p.loungeChair===LECTURER&&p.lectureSharing===true)||null}
 releaseChair(ws,p){
  if(!p.loungeChair)return
  if(p.lectureSharing){delete p.lectureSharing;delete p.lectureFill;this.broadcast({type:'lecture-stream',host:null})}
  delete p.loungeChair;ws.serializeAttachment(p);this.broadcast({type:'lounge-chair',id:p.id,chair:null})
 }
 loungeMessage(ws,p,m,now){
  if(m.type==='lounge-door'){
   // Pure animation state only; no locking, physical passage or navigation changes.
   if(!nearLoungeDoor(p.pos)||typeof m.open!=='boolean'||now-(p.doorAt||0)<400)return
   p.doorAt=now;ws.serializeAttachment(p)
   for(const other of this.sockets()){const a=other.deserializeAttachment();if(a?.name){a.loungeDoor={open:m.open,at:now};other.serializeAttachment(a)}}
   this.broadcast({type:'lounge-door',open:m.open});return
  }
  if(m.type==='lounge-chair'){
   if(m.chair===null){this.releaseChair(ws,p);return}
   const c=loungeChair(m.chair)
   if(!c||p.seated||p.loungeChair||!nearLoungeChair(p.pos,c.id)||this.peers(ws).some(o=>o.loungeChair===c.id)){this.send(ws,{type:'lounge-denied',message:'اقترب من كرسي فارغ'});return}
   p.loungeChair=c.id;p.pos=chairPosition(c.id);p.moveAt=now;ws.serializeAttachment(p)
   this.broadcast({type:'lounge-chair',id:p.id,chair:c.id});this.broadcast({type:'move',id:p.id,pos:p.pos});return
  }
  if(m.type==='lecture-stream'){
   if(p.loungeChair!==LECTURER||classroomKey(p.pos)!==LOUNGE_ID)return
   const enable=m.enabled===true
   if(enable&&this.lectureHost(ws)){this.send(ws,{type:'lounge-denied',message:'المحاضر يعرض حالياً'});return}
   if(enable){
    const screen=this.screenHost(LOUNGE_ID)
    if(screen){delete screen.p.screen;screen.socket.serializeAttachment(screen.p);this.screenBroadcast(LOUNGE_ID,null)}
    // This same socket could have been the previous presenter.
    delete p.screen;p.lectureSharing=true;p.lectureFill=true
   }else {delete p.lectureSharing;delete p.lectureFill}
   ws.serializeAttachment(p);this.broadcast({type:'lecture-stream',host:enable?p.id:null});if(enable)this.screenFitBroadcast(LOUNGE_ID,true);return
  }
  if(m.type==='lecture-signal'){
   const target=this.sockets().find(s=>s.deserializeAttachment()?.id===m.to),other=target?.deserializeAttachment(),data=m.data
   if(!target||target===ws||!other?.loungeChair||!p.loungeChair||classroomKey(p.pos)!==LOUNGE_ID||classroomKey(other.pos)!==LOUNGE_ID)return
   const fromHost=p.lectureSharing===true&&p.loungeChair===LECTURER,toHost=other.lectureSharing===true&&other.loungeChair===LECTURER
   if(!(fromHost&&other.loungeChair!==LECTURER||toHost&&p.loungeChair!==LECTURER))return
   if(!data||!['offer','answer','ice'].includes(data.kind)||JSON.stringify(data).length>12000)return
   ws.serializeAttachment(p);this.send(target,{type:'lecture-signal',from:p.id,data});return
  }
 }
 screenHost(key,except){
  if(!key)return null
  for(const socket of this.sockets()){if(socket===except)continue;const p=socket.deserializeAttachment();if(p?.name&&p.screen?.room===key&&classroomKey(p.pos)===key)return {socket,p}}
  return null
 }
 screenBroadcast(key,state){
  for(const socket of this.sockets()){const p=socket.deserializeAttachment();if(p?.name&&classroomKey(p.pos)===key)this.send(socket,{type:'screen',room:key,state,serverNow:Date.now()})}
 }
 screenFitBroadcast(key,fill){
  for(const socket of this.sockets()){const p=socket.deserializeAttachment();if(p?.name&&classroomKey(p.pos)===key)this.send(socket,{type:'screen-fit',room:key,fill})}
 }
 syncScreen(socket,p){
  const key=classroomKey(p.pos);if(!key)return
  const lecture=key===LOUNGE_ID&&this.lectureHost()
  if(lecture){this.send(socket,{type:'screen-fit',room:key,fill:lecture.lectureFill!==false});return}
  const host=this.screenHost(key)
  if(!host){this.send(socket,{type:'screen',room:key,state:null,serverNow:Date.now()});return}
  if(host.p.screen.kind==='pdf')this.send(host.socket,{type:'screen-resend',room:key})
  else this.send(socket,{type:'screen',room:key,state:host.p.screen,serverNow:Date.now()})
 }
 screenTransition(socket,p,previous){
  const before=classroomKey(previous),after=classroomKey(p.pos)
  if(before===after)return
  if(p.screen){const key=p.screen.room;delete p.screen;socket.serializeAttachment(p);this.screenBroadcast(key,null)}
  if(after)this.syncScreen(socket,p)
 }
 screenMessage(socket,p,m,now){
  const key=classroomKey(p.pos)
  if(m.type==='screen-stop'){
   if(!key)return
   const host=this.screenHost(key)
   if(host){delete host.p.screen;host.socket.serializeAttachment(host.p);this.screenBroadcast(key,null)}
   return
  }
  if(!key)return
  if(m.type==='screen-request'){if(now-(p.screenRequestAt||0)<650)return;p.screenRequestAt=now;socket.serializeAttachment(p);this.syncScreen(socket,p);return}
  if(m.type==='screen-fit'){
   if(typeof m.fill!=='boolean'||now-(p.screenFitAt||0)<350)return
   p.screenFitAt=now;socket.serializeAttachment(p)
   const lecture=key===LOUNGE_ID&&this.lectureHost()
   if(lecture){
    const presenter=this.sockets().find(s=>s.deserializeAttachment()?.id===lecture.id)
    if(!presenter)return
    const a=presenter.deserializeAttachment();a.lectureFill=m.fill;presenter.serializeAttachment(a)
   }else{
    const host=this.screenHost(key);if(host?.p.screen.kind!=='youtube')return
    host.p.screen.fill=m.fill;host.socket.serializeAttachment(host.p)
   }
   this.screenFitBroadcast(key,m.fill);return
  }
  if(key===LOUNGE_ID&&this.lectureHost()){if(m.type==='screen-share')this.send(socket,{type:'screen-denied',message:'المحاضر يشارك شاشته حالياً'});return}
  const media=screenPayload(m);if(!media)return
  if(now-(p.screenAt||0)<450)return
  const existing=this.screenHost(key),previousScreen=existing?.p.screen
  if(existing&&existing.p.id!==p.id){
   // A deliberate play/share action from any student in this virtual classroom
   // may replace the current presentation. Routine sync packets cannot take over.
   if(m.takeover!==true){this.send(socket,{type:'screen-denied',message:'تم تغيير العرض من لاعب آخر'});return}
   delete existing.p.screen;existing.socket.serializeAttachment(existing.p)
  }
  // Only metadata is retained in the socket attachment. PDF images are ephemeral relay messages.
  const {image,...meta}=media
  const keepFit=meta.kind==='youtube'&&previousScreen?.kind==='youtube'&&previousScreen.videoId===meta.videoId?previousScreen.fill!==false:true
  p.screenAt=now;p.screen={...meta,owner:p.id,room:key,at:now,...(meta.kind==='youtube'?{fill:keepFit}:{})}
  socket.serializeAttachment(p)
  this.screenBroadcast(key,image?{...p.screen,image}:p.screen)
 }
 peers(except){return this.sockets().filter(s=>s!==except).map(s=>s.deserializeAttachment()).filter(p=>p?.name)}
 send(ws,data){try{ws.send(JSON.stringify(data))}catch{}}
 broadcast(data,except){for(const ws of this.sockets())if(ws!==except&&ws.deserializeAttachment()?.name)this.send(ws,data)}
 async directory(request){
   const path=new URL(request.url).pathname,now=Date.now()
   let payload={}
   if(request.method==='POST'){
    try{const body=await request.text();if(body.length>1024)return json({error:'طلب غير صالح'},400);payload=JSON.parse(body)}catch{return json({error:'طلب غير صالح'},400)}
    if(!payload||typeof payload!=='object')return json({error:'طلب غير صالح'},400)
   }
   return this.ctx.storage.transaction(async txn=>{
    let rooms=(await txn.get('directory'))||{}
    for(const [code,r] of Object.entries(rooms))if(r.expires<=now)delete rooms[code]
    if(path==='/rooms')return json({rooms:Object.values(rooms).filter(r=>r.visibility==='public').map(r=>({code:r.code,title:r.title})).sort((a,b)=>a.code.localeCompare(b.code))})
    if(path==='/rooms/create'){
     const visibility=payload.visibility==='public'?'public':'private'
     const password=visibility==='private'&&typeof payload.password==='string'?payload.password:''
     if(password&&(password.length<6||password.length>64))return json({error:'كلمة المرور من 6 إلى 64 حرفاً'},400)
     if(Object.keys(rooms).length>=CAP)return json({error:'الغرف ممتلئة حالياً. حاول لاحقاً.'},429)
     const codes=Array.from({length:1000},(_,i)=>String(i).padStart(3,'0')).filter(c=>!rooms[c])
     const code=codes[crypto.getRandomValues(new Uint32Array(1))[0]%codes.length]
     const token=secret(),salt=secret()
     const r={code,visibility,title:text(payload.title,32)||'غرفة '+code,token,salt,hash:password?await passwordHash(salt,password):'',expires:now+ROOM_TTL,failures:0,blockedUntil:0}
     rooms[code]=r;await txn.put('directory',rooms)
     return json({code,token,visibility,title:r.title})
    }
    if(path==='/rooms/join'){
     const code=typeof payload.code==='string'?payload.code:'',r=rooms[code]
     if(!CODE.test(code)||!r)return json({error:'الغرفة غير موجودة أو انتهت صلاحيتها'},404)
     if(r.blockedUntil>now)return json({error:'محاولات كثيرة. انتظر قليلاً.'},429)
     const password=typeof payload.password==='string'&&payload.password.length<=64?payload.password:''
     if(r.hash&&await passwordHash(r.salt,password)!==r.hash){
      r.failures=(r.failures||0)+1;if(r.failures>=5){r.blockedUntil=now+60000;r.failures=0}
      await txn.put('directory',rooms);return json({error:'كلمة المرور غير صحيحة'},403)
     }
     r.failures=0;r.expires=now+ROOM_TTL;await txn.put('directory',rooms)
     return json({code,token:r.token,visibility:r.visibility,title:r.title})
    }
    return json({error:'Not found'},404)
   })
 }
 async fetch(request){
   if(new URL(request.url).pathname.startsWith('/rooms'))return this.directory(request)
   if(this.sockets().length>=MAX_PLAYERS)return new Response('Room full',{status:429})
   const pair=new WebSocketPair(),[client,server]=Object.values(pair)
   this.ctx.acceptWebSocket(server)
   server.serializeAttachment({id:crypto.randomUUID(),name:null,voice:false,pos:null,at:Date.now(),rateAt:0,rate:0,chatAt:0,voiceAt:0,signalAt:0,signals:0})
   this.send(server,{type:'hello'})
   return new Response(null,{status:101,webSocket:client})
 }
 webSocketMessage(ws,raw){
  const p=ws.deserializeAttachment()
  if(!p||typeof raw!=='string'||raw.length>MAX_SCREEN_PACKET){ws.close(1008,'Invalid message');return}
  let m;try{m=JSON.parse(raw)}catch{return}
  if(!m||typeof m!=='object')return
  if(raw.length>MAX_LEN&&!(m.type==='screen-share'&&m.kind==='pdf')){ws.close(1008,'Invalid message');return}
  const now=Date.now()
  if(!p.name){
   if(m.type!=='join'||now-p.at>30000){ws.close(1008,'Join required');return}
   const name=text(m.name,24);if(!name){this.send(ws,{type:'error',message:'اختر اسماً صالحاً'});return}
   const occupied=new Set(this.peers(ws).map(v=>v.slot));p.slot=Array.from({length:MAX_PLAYERS},(_,i)=>i).find(i=>!occupied.has(i))??0
   p.name=name;p.avatar=avatarChoice(m.avatar);p.piano=this.pianoState(now);p.football=this.sportState(now);ws.serializeAttachment(p)
   this.send(ws,{type:'welcome',id:p.id,slot:p.slot,peers:this.peers(ws).map(publicPeer),piano:p.piano,football:{state:p.football,members:footballMembers(this.peers()),serverNow:now},serverNow:now,loungeDoor:this.loungeDoorState(),lectureHost:this.lectureHost()?.id||null,seat:(this.seatHolder(ws)?publicPeer(this.seatHolder(ws)):null)})
   this.broadcast({type:'peer',peer:publicPeer(p)},ws);return
  }
  if(now-p.rateAt>=1000){p.rateAt=now;p.rate=0}
  if(m.type==='signal'&&!p.voice)return
  if(m.type!=='signal'&&++p.rate>40){ws.serializeAttachment(p);return}
  if(['lounge-door','lounge-chair','lecture-stream','lecture-signal'].includes(m.type)){this.loungeMessage(ws,p,m,now);return}
  if(['screen-share','screen-stop','screen-request','screen-fit'].includes(m.type)){this.screenMessage(ws,p,m,now);return}
  if(['football-watch','football-team','football-restart','football-poll'].includes(m.type)){this.sportMessage(ws,p,m,now);return}
  if(m.type==='seat'){
   if(m.occupy===true&&p.seatAt&&now-p.seatAt<500)return
   const occupy=m.occupy===true,holder=this.seatHolder(ws)
   if(occupy&&p.footballWatch)return
   if(occupy&&holder){this.send(ws,{type:'error',message:'مقعد البيانو مشغول حالياً'});return}
   p.seated=occupy;p.seatAt=now;ws.serializeAttachment(p)
   this.broadcast({type:'seat',holder:occupy?publicPeer(p):holder?publicPeer(holder):null});return
  }
  if(m.type==='gesture'){
   if(p.seated||!validEmote(m.kind)||!p.pos||now-(p.gestureAt||0)<2200)return
   const target=typeof m.target==='string'?m.target:''
   if(target==='musician'){if(!nearVirtualMusician(p.pos))return}
   else {
    if(m.kind!=='wave'||target===p.id)return
    const other=this.peers(ws).find(v=>v.id===target)
    if(!other||!nearVirtual(p.pos,other.pos))return
   }
   p.gestureAt=now;ws.serializeAttachment(p);this.broadcast({type:'gesture',id:p.id,kind:m.kind,target},ws);return
  }
  if(m.type==='piano-note'){
   if(!p.seated||!Number.isInteger(m.note)||m.note<48||m.note>84||typeof m.on!=='boolean')return
   const velocity=m.on&&finite(m.velocity)?Math.max(.2,Math.min(1,m.velocity)):.8
   if(m.on&&this.pianoState(now)?.track){this.setPiano({track:null,startAt:0,duration:0,updatedAt:now},now);p.piano=this.piano}
   ws.serializeAttachment(p)
   this.broadcast({type:'piano-note',id:p.id,note:m.note,on:m.on,velocity},ws);return
  }
  if(m.type==='piano'){
   const current=this.pianoState(now)
   if(current&&now-current.updatedAt<1200){this.send(ws,{type:'error',message:'انتظر قليلاً قبل تبديل المقطوعة'});return}
   const track=m.track===null?null:typeof m.track==='string'&&Object.hasOwn(PIANO_TRACKS,m.track)?m.track:undefined
   if(track===undefined){this.send(ws,{type:'error',message:'هذه المقطوعة غير متاحة للجميع'});return}
   this.setPiano({track,startAt:track?now+1500:0,duration:track?PIANO_TRACKS[track]:0,updatedAt:now},now);return
  }
  if(m.type==='move'){
   if(p.moveAt&&now-p.moveAt<150){ws.serializeAttachment(p);return}
   const pos=validPosition(m.pos);if(!pos)return
   if(p.loungeChair){const chair=chairPosition(p.loungeChair);if(!chair||pos.zone!==chair.zone||Math.hypot(pos.x-chair.x,pos.z-chair.z)>.8)this.releaseChair(ws,p)}
   const previous=p.pos,previousAt=p.moveAt||now-200
   const sporting=p.footballWatch&&p.footballTeam&&insideFootball(pos)
   if(sporting){
    const state=this.sportState(now)
    // Commit a newly reached goal before accepting any old movement packet.
    if(state.kickoffId&&state.kickoffId!==(p.football?.kickoffId||0)){
     this.sportPublish(state,now);return
    }
    if(now<state.kickoffUntil)return
    p.moveAt=now;p.pos=pos;ws.serializeAttachment(p);this.broadcast({type:'move',id:p.id,pos},ws);this.screenTransition(ws,p,previous)
    const contact=touchFootball(state,p,previous,now,(now-previousAt)/1000)
    if(contact){p.footballContactAt=now;ws.serializeAttachment(p);this.sportPublish(contact,now)}
    else if(state.phase==='finished'&&this.football?.phase!=='finished')this.sportPublish(state,now)
   }else{
    p.moveAt=now;p.pos=pos;ws.serializeAttachment(p);this.broadcast({type:'move',id:p.id,pos},ws);this.screenTransition(ws,p,previous)
   }
   return
  }
  if(m.type==='chat'){
   if(now-p.chatAt<1200){this.send(ws,{type:'error',message:'انتظر قليلاً قبل إرسال رسالة ثانية'});return}
   const message=text(m.text,240);if(!message)return
   p.chatAt=now;ws.serializeAttachment(p);this.broadcast({type:'chat',id:p.id,name:p.name,text:message,at:now});return
  }
  if(m.type==='voice'){
   if(now-p.voiceAt<500)return
   const enable=m.enabled===true
   if(enable&&!p.voice&&this.peers(ws).filter(x=>x.voice).length>=MAX_VOICE){this.send(ws,{type:'voice-denied',message:'الغرفة الصوتية ممتلئة (20 شخصاً)'});return}
   p.voice=enable;p.voiceAt=now;ws.serializeAttachment(p);this.broadcast({type:'voice',id:p.id,enabled:enable});return
  }
  if(m.type==='signal'&&p.voice){
   if(now-p.signalAt>1000){p.signalAt=now;p.signals=0}
   if(++p.signals>160){ws.serializeAttachment(p);return}
   ws.serializeAttachment(p)
   const target=this.sockets().find(s=>{const v=s.deserializeAttachment();return v?.id===m.to&&v.voice})
   const d=m.data
   if(target&&target!==ws&&d&&['offer','answer','ice'].includes(d.kind)&&JSON.stringify(d).length<12000){
    ws.serializeAttachment(p);this.send(target,{type:'signal',from:p.id,data:d})
   }
   return
  }
  if(m.type==='ping')this.send(ws,{type:'pong'})
  ws.serializeAttachment(p)
 }
 webSocketClose(ws){const p=ws.deserializeAttachment();if(p?.name){this.releaseChair(ws,p);if(p.screen){const key=p.screen.room;delete p.screen;ws.serializeAttachment(p);this.screenBroadcast(key,null)}this.broadcast({type:'leave',id:p.id},ws);if(p.seated)this.broadcast({type:'seat',holder:null},ws);if(p.footballWatch){const now=Date.now();let state=reconcileFootball(this.sportState(now),footballMembers(this.peers(ws)),now);if(!this.peers(ws).some(x=>x.footballWatch))state={...freshFootball(now),rev:state.rev+1};this.sportPublish(state,now,ws)}}try{ws.close()}catch{}}
 webSocketError(ws){this.webSocketClose(ws)}
}
