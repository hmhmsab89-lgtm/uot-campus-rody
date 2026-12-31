// Ephemeral private-room relay. No GPS, audio recordings, identity database,
// public room directory or server-side storage of messages.
const ROOM=/^[A-Z0-9]{8,12}$/
const MAX_PLAYERS=20,MAX_VOICE=6
const MAX_LEN=16384
const allowedOrigin=(origin,env)=>origin==='https://hmhmsab89-lgtm.github.io'||(env.DEV_ORIGIN&&origin===env.DEV_ORIGIN)
const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):''
const publicPeer=p=>({id:p.id,name:p.name,voice:p.voice,pos:p.pos})
const finite=n=>typeof n==='number'&&Number.isFinite(n)
export function validPosition(p){
 if(!p||!['x','y','z','yaw'].every(k=>finite(p[k])))return null
 if(Math.abs(p.x)>300||Math.abs(p.z)>300||p.y< -10||p.y>50||!Number.isInteger(p.zone)||p.zone< -1||p.zone>12)return null
 return {x:Math.round(p.x*100)/100,y:Math.round(p.y*100)/100,z:Math.round(p.z*100)/100,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),zone:p.zone}
}
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  if(url.pathname==='/health')return new Response('ok',{headers:{'content-type':'text/plain'}})
  const room=url.pathname.match(/^\/room\/([A-Z0-9]{8,12})$/)?.[1]
  if(!room||!ROOM.test(room)||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Not found',{status:404})
  if(!allowedOrigin(request.headers.get('Origin'),env))return new Response('Forbidden',{status:403})
  return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request)
 }
}
export class CampusRoom {
 constructor(ctx,env){this.ctx=ctx;this.env=env}
 sockets(){return this.ctx.getWebSockets()}
 peers(except){return this.sockets().filter(s=>s!==except).map(s=>s.deserializeAttachment()).filter(p=>p?.name)}
 send(ws,data){try{ws.send(JSON.stringify(data))}catch{}}
 broadcast(data,except){for(const ws of this.sockets())if(ws!==except&&ws.deserializeAttachment()?.name)this.send(ws,data)}
 async fetch(request){
   if(this.sockets().length>=MAX_PLAYERS)return new Response('Room full',{status:429})
   const pair=new WebSocketPair(),[client,server]=Object.values(pair)
   this.ctx.acceptWebSocket(server)
   server.serializeAttachment({id:crypto.randomUUID(),name:null,voice:false,pos:null,at:Date.now(),rateAt:0,rate:0,chatAt:0,voiceAt:0,signalAt:0,signals:0})
   this.send(server,{type:'hello'})
   return new Response(null,{status:101,webSocket:client})
 }
 webSocketMessage(ws,raw){
  const p=ws.deserializeAttachment()
  if(!p||typeof raw!=='string'||raw.length>MAX_LEN){ws.close(1008,'Invalid message');return}
  let m;try{m=JSON.parse(raw)}catch{return}
  if(!m||typeof m!=='object')return
  const now=Date.now()
  if(!p.name){
   if(m.type!=='join'||now-p.at>30000){ws.close(1008,'Join required');return}
   const name=text(m.name,24);if(!name){this.send(ws,{type:'error',message:'اختر اسماً صالحاً'});return}
   const occupied=new Set(this.peers(ws).map(v=>v.slot));p.slot=Array.from({length:MAX_PLAYERS},(_,i)=>i).find(i=>!occupied.has(i))??0
   p.name=name;ws.serializeAttachment(p)
   this.send(ws,{type:'welcome',id:p.id,slot:p.slot,peers:this.peers(ws).map(publicPeer)})
   this.broadcast({type:'peer',peer:publicPeer(p)},ws);return
  }
  if(now-p.rateAt>=1000){p.rateAt=now;p.rate=0}
  if(++p.rate>40){ws.serializeAttachment(p);return}
  if(m.type==='move'){
   if(p.moveAt&&now-p.moveAt<150){ws.serializeAttachment(p);return}
   const pos=validPosition(m.pos);if(!pos)return
   p.moveAt=now;p.pos=pos;ws.serializeAttachment(p);this.broadcast({type:'move',id:p.id,pos},ws);return
  }
  if(m.type==='chat'){
   if(now-p.chatAt<1200){this.send(ws,{type:'error',message:'انتظر قليلاً قبل إرسال رسالة ثانية'});return}
   const message=text(m.text,240);if(!message)return
   p.chatAt=now;ws.serializeAttachment(p);this.broadcast({type:'chat',id:p.id,name:p.name,text:message,at:now});return
  }
  if(m.type==='voice'){
   if(now-p.voiceAt<500)return
   const enable=m.enabled===true
   if(enable&&!p.voice&&this.peers(ws).filter(x=>x.voice).length>=MAX_VOICE){this.send(ws,{type:'voice-denied',message:'الغرفة الصوتية ممتلئة (6 أشخاص)'});return}
   p.voice=enable;p.voiceAt=now;ws.serializeAttachment(p);this.broadcast({type:'voice',id:p.id,enabled:enable});return
  }
  if(m.type==='signal'&&p.voice){
   if(now-p.signalAt>1000){p.signalAt=now;p.signals=0}
   if(++p.signals>24)return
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
 webSocketClose(ws){const p=ws.deserializeAttachment();if(p?.name)this.broadcast({type:'leave',id:p.id},ws);try{ws.close()}catch{}}
 webSocketError(ws){this.webSocketClose(ws)}
}
