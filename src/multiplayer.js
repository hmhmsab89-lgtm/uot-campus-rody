import * as T from 'three'
import './multiplayer.css'
import {createVoice} from './multiplayerVoice.js'

const el=id=>document.getElementById(id)
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n)
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
const validRoom=s=>/^[A-Z0-9]{8,12}$/.test(s)
const nameColors=[0x24538c,0x42644e,0x8b5044,0x385e62,0x68547f,0xc58e42]
const sharedGeo={
 body:new T.CapsuleGeometry(.20,.40,3,8),head:new T.SphereGeometry(.135,10,8),limb:new T.CapsuleGeometry(.064,.24,2,6)
}
function createAvatar(name,id){
 const root=new T.Group()
 let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))|0
 const jacket=new T.MeshStandardMaterial({color:nameColors[Math.abs(hash)%nameColors.length],roughness:.9})
 const pants=new T.MeshStandardMaterial({color:0x29313a,roughness:.86})
 const skin=new T.MeshStandardMaterial({color:0xc99b79,roughness:.85})
 const body=new T.Mesh(sharedGeo.body,jacket);body.position.y=1.08
 const head=new T.Mesh(sharedGeo.head,skin);head.position.y=1.59
 const legs=[],arms=[]
 for(const dir of [-1,1]){
   const leg=new T.Group();leg.position.set(dir*.109,.73,0)
   const mesh=new T.Mesh(sharedGeo.limb,pants);mesh.scale.y=1.6;mesh.position.y=-.29;leg.add(mesh);legs.push(leg);root.add(leg)
   const arm=new T.Group();arm.position.set(dir*.265,1.29,0)
   const a=new T.Mesh(sharedGeo.limb,jacket);a.position.y=-.17;arm.add(a);arms.push(arm);root.add(arm)
 }
 root.add(body,head)
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112
 const ctx=canvas.getContext('2d');ctx.fillStyle='#142c3a';ctx.beginPath();ctx.roundRect(3,3,506,106,18);ctx.fill();ctx.strokeStyle='#80eadc';ctx.lineWidth=5;ctx.stroke();ctx.font='bold 39px Vazirmatn, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f7fffc';ctx.fillText(name,256,58,470)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:true,transparent:true}));label.position.y=1.99;label.scale.set(1.52,.33,1);root.add(label)
 return {root,legs,arms,materials:[jacket,pants,skin,label.material],texture,phase:0}
}
function releaseAvatar(a){a.root.removeFromParent();a.texture.dispose();a.materials.forEach(m=>m.dispose())}

export function createMultiplayer({show,close,notice,getState,onJoin}){
 const peers=new Map(),avatars=new Map(),blocked=new Set()
 let ws=null,id=null,room='',nickname='',joined=false,requested=false,attempt=0,retry=null,watchdog=null,endpoint='',lastPos='',unread=0
 let voiceConfirmed=false,voicePending=false
 const report=m=>{el('onlineStatus').textContent=m}
 const voice=createVoice({send,peers:()=>new Map([...peers].filter(([i])=>!blocked.has(i))),self:()=>id,report})
 function send(payload){if(ws?.readyState!==WebSocket.OPEN)return false;try{ws.send(JSON.stringify(payload));return true}catch{return false}}
 function setStatus(state){
  const connected=state==='connected'
  el('onlineJoin').hidden=connected
  el('onlineRoomView').hidden=!connected
  el('onlineOpen').classList.toggle('online-active',connected)
  el('onlineOpen').setAttribute('aria-label',connected?'غرفة أونلاين '+(peers.size+1)+' لاعبين':'فتح اللعب الجماعي')
  el('onlineOpen').textContent=connected?'● '+(peers.size+1)+' أونلاين':'أونلاين'
  el('onlineChatBadge').hidden=!unread
  el('onlineChatBadge').textContent=unread>9?'9+':String(unread)
  el('onlineVoiceHud').hidden=!connected||!voiceConfirmed
  el('onlineVoiceHud').textContent=voice.talking?'🎙 المايك شغال':'🎙 المايك مكتوم'
  el('onlineVoiceHud').classList.toggle('live',voice.talking)
  el('onlineVoice').textContent=voiceConfirmed?'إيقاف الصوت':'تفعيل الغرفة الصوتية'
  el('onlineVoice').disabled=voicePending
  el('onlineTalk').hidden=!voiceConfirmed
  el('onlineTalk').textContent=voice.talking?'كتم المايك':'تشغيل المايك'
  el('onlineLeave').hidden=!connected&&!requested
 }
 function roster(){
  const list=el('onlineMembers');list.replaceChildren()
  for(const p of [{id,name:nickname,voice:voiceConfirmed},...peers.values()]){
    const row=document.createElement('li'),name=document.createElement('span');name.textContent=p.name+(p.id===id?' (أنت)':'')+(p.voice?' 🎧':'');row.append(name)
    if(p.id!==id){const b=document.createElement('button');b.type='button';b.textContent=blocked.has(p.id)?'إلغاء الكتم':'كتم';b.onclick=()=>{
     if(blocked.has(p.id)){blocked.delete(p.id);voice.sync()}else{blocked.add(p.id);voice.drop(p.id)}
     roster()
    };row.append(b)}
    list.append(row)
  }
  el('onlineCount').textContent=String(peers.size+1)+' / 20'
  setStatus(joined?'connected':'idle')
 }
 function addChat(msg){
   if(blocked.has(msg.id))return
   const line=document.createElement('div'),name=document.createElement('b'),body=document.createElement('span')
   name.textContent=msg.name+' · ';body.textContent=msg.text;line.append(name,body)
   const chat=el('onlineMessages');chat.append(line);while(chat.children.length>100)chat.firstElementChild.remove();chat.scrollTop=chat.scrollHeight
   if(el('onlinePanel').hidden&&msg.id!==id){unread++;setStatus('connected')}
 }
 function clearPeers(){for(const a of avatars.values())releaseAvatar(a);avatars.clear();peers.clear();blocked.clear();id=null}
 function resetVoice(){voice.stop(false);voiceConfirmed=false;voicePending=false;setStatus(joined?'connected':'idle')}
 async function loadEndpoint(){
  if(endpoint)return endpoint
  try{
    const u=new URL('./multiplayer-config.json',location.href),res=await fetch(u,{cache:'no-store'})
    if(!res.ok)return ''
    const config=await res.json(),candidate=new URL(config.endpoint)
    if(candidate.protocol!=='wss:'&&!(candidate.protocol==='ws:'&&['127.0.0.1','localhost'].includes(candidate.hostname)))return ''
    if(candidate.username||candidate.password||candidate.search||candidate.hash)return ''
    endpoint=candidate.href.replace(/\/$/,'')
    return endpoint
  }catch{return ''}
 }
 function removePeer(peerId){peers.delete(peerId);voice.drop(peerId);if(avatars.has(peerId)){releaseAvatar(avatars.get(peerId));avatars.delete(peerId)}roster()}
 function process(m){
   if(!m||typeof m!=='object')return
   if(m.type==='hello'){send({type:'join',name:nickname});return}
   if(m.type==='welcome'){
    clearTimeout(watchdog);clearPeers();id=m.id;for(const p of m.peers||[])if(p.id!==id)peers.set(p.id,p)
    joined=true;requested=true;attempt=0;lastPos='';el('onlineRoomCode').textContent=room;roster();report('متصل الآن · المايك مكتوم افتراضياً')
    onJoin(Number.isInteger(m.slot)?m.slot:0);return
   }
   if(!joined)return
   if(m.type==='peer'){peers.set(m.peer.id,m.peer);roster();voice.sync()}
   if(m.type==='move'&&peers.has(m.id)){peers.get(m.id).pos=m.pos}
   if(m.type==='leave')removePeer(m.id)
   if(m.type==='chat')addChat(m)
   if(m.type==='voice'){
    if(m.id===id){voiceConfirmed=m.enabled;voicePending=false;voice.sync();setStatus('connected')}
    else if(peers.has(m.id)){peers.get(m.id).voice=m.enabled;voice.sync();roster()}
   }
   if(m.type==='voice-denied'){resetVoice();report(m.message)}
   if(m.type==='signal'&&!blocked.has(m.from))voice.signal(m.from,m.data)
   if(m.type==='error')report(m.message)
 }
 function connect(){
  if(!requested)return
  clearTimeout(retry);clearTimeout(watchdog)
  report(attempt?'جاري إعادة الاتصال…':'جاري دخول الغرفة…')
  const socket=new WebSocket(endpoint+'/room/'+room);ws=socket
  watchdog=setTimeout(()=>{if(ws===socket&&!joined)socket.close()},15000)
  socket.onmessage=e=>{if(ws!==socket)return;try{process(JSON.parse(e.data))}catch{report('وصل تحديث غير صالح')}}
  socket.onclose=()=>{
   if(ws!==socket)return
   clearTimeout(watchdog);ws=null;joined=false;resetVoice();clearPeers();setStatus('idle')
   if(requested&&attempt<3){retry=setTimeout(connect,1000*2**attempt++);report('انقطع الاتصال. جاري إعادة المحاولة…')}
   else {requested=false;setStatus('idle');report('تعذّر الاتصال. تأكد من الرابط والإنترنت، أو أن الغرفة ليست ممتلئة.')}
  }
 }
 async function join(){
   if(requested)return
   nickname=clean(el('onlineName').value,24);room=el('onlineCode').value.trim().toUpperCase()
   if(!nickname||!validRoom(room)){report('اكتب اسمك ورمز غرفة من 8 إلى 12 حرفاً أو رقماً');return}
   el('onlineConnect').disabled=true
   try{if(!await loadEndpoint()){report('خادم الأونلاين غير مربوط بعد. اللعب الفردي يعمل كالمعتاد.');return}
    requested=true;joined=false;attempt=0;el('onlineMessages').replaceChildren();setStatus('idle');connect()
   }finally{el('onlineConnect').disabled=false}
 }
 function leave(){
  requested=false;joined=false;clearTimeout(retry);clearTimeout(watchdog);voice.stop();voiceConfirmed=false;voicePending=false
  if(ws){const old=ws;ws=null;old.close(1000,'Leave')}
  clearPeers();lastPos='';unread=0;setStatus('idle');report('خرجت من الغرفة. تم إيقاف المايك.')
 }
 function toggleTalk(){if(!voiceConfirmed)return;voice.setTalk(!voice.talking);setStatus('connected')}
 el('onlineCreate').onclick=()=>{el('onlineCode').value=roomCode();report('شارك الرمز مع أصدقائك ثم اضغط دخول الغرفة')}
 el('onlineJoin').onsubmit=e=>{e.preventDefault();join()}
 el('onlineLeave').onclick=leave
 el('onlineCopy').onclick=async()=>{try{await navigator.clipboard.writeText(room);report('تم نسخ رمز الغرفة')}catch{report('انسخ الرمز الظاهر يدوياً')}}
 el('onlineChatForm').onsubmit=e=>{e.preventDefault();const v=clean(el('onlineMessage').value,240);if(v&&joined&&send({type:'chat',text:v}))el('onlineMessage').value=''}
 el('onlineTalk').onclick=toggleTalk;el('onlineVoiceHud').onclick=toggleTalk
 el('onlineUnlockAudio').onclick=()=>voice.unlock()
 el('onlineVoice').onclick=async()=>{
  if(voiceConfirmed||voice.enabled){voice.stop();voiceConfirmed=false;voicePending=false;setStatus('connected');return}
  voicePending=true;setStatus('connected')
  try{if(!await voice.enable())voicePending=false;else setTimeout(()=>{if(voicePending){voicePending=false;voice.stop();report('تعذّر تأكيد الانضمام الصوتي');setStatus('connected')}},8000)}
  finally{setStatus(joined?'connected':'idle')}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){voice.mute();setStatus(joined?'connected':'idle')}})
 window.addEventListener('pagehide',leave)
 function open(){unread=0;setStatus(joined?'connected':'idle');show('onlinePanel')}
 el('onlineOpen').onclick=open;el('onlineLaunch').onclick=open
 // Send at most 5 changed virtual poses/second; idle clients send nothing.
 const timer=setInterval(()=>{
   if(!joined)return
   const state=getState();if(!state)return
   const pos={x:Math.round(state.x*20)/20,y:Math.round(state.y*20)/20,z:Math.round(state.z*20)/20,yaw:Math.round(state.yaw*20)/20,zone:state.zone}
   const s=JSON.stringify(pos);if(s!==lastPos){if(send({type:'move',pos})){lastPos=s}}
 },200)
 function frame(dt,world,zone){
  for(const [peerId,p] of peers){
   if(!p.pos||p.pos.zone!==zone){const a=avatars.get(peerId);if(a)a.root.visible=false;continue}
   let a=avatars.get(peerId)
   if(!a){a=createAvatar(p.name,p.id);a.root.position.set(p.pos.x,p.pos.y,p.pos.z);avatars.set(peerId,a)}
   if(a.root.parent!==world)world.add(a.root)
   a.root.visible=true
   const prev=a.root.position,dist=Math.hypot(prev.x-p.pos.x,prev.z-p.pos.z)
   if(dist>5||Math.abs(prev.y-p.pos.y)>3)prev.set(p.pos.x,p.pos.y,p.pos.z)
   else prev.lerp(new T.Vector3(p.pos.x,p.pos.y,p.pos.z),1-Math.exp(-10*dt))
   a.root.rotation.y=-p.pos.yaw
   a.phase+=dt*9
   const swing=Math.min(.56,dist*1.5)*Math.sin(a.phase)
   for(let i=0;i<2;i++){a.legs[i].rotation.x=(i===0?1:-1)*swing;a.arms[i].rotation.x=(i===0?-1:1)*swing*.75}
  }
 }
 setStatus('idle')
 return {open,leave,frame,get connected(){return joined},destroy(){clearInterval(timer);leave()}}
}
