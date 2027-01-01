import * as T from 'three'
import './multiplayer.css'
import {createVoice} from './multiplayerVoice.js'
import {createOnlineStudent,onlineAvatarYaw} from './people.js'
import {nearVirtual,validEmote,EMOTE_DURATION} from '../multiplayer/social-rules.mjs'

const el=id=>document.getElementById(id)
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n)
const validRoom=s=>/^\d{3}$/.test(s)
function createAvatar(name,id,avatar){
 const root=new T.Group()
 let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))|0
 const student=createOnlineStudent(hash,avatar)
 root.add(student.mesh)
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112
 const ctx=canvas.getContext('2d');ctx.fillStyle='#142c3a';ctx.beginPath();ctx.roundRect(3,3,506,106,18);ctx.fill();ctx.strokeStyle='#80eadc';ctx.lineWidth=5;ctx.stroke();ctx.font='bold 39px Vazirmatn, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f7fffc';ctx.fillText(name,256,58,470)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:true,transparent:true}));label.position.y=1.99;label.scale.set(1.52,.33,1);root.add(label)
 return {root,student,label,texture}
}
function releaseAvatar(a){a.root.removeFromParent();a.texture.dispose();a.label.material.dispose();a.student.dispose();if(a.teamDisc){a.teamDisc.geometry.dispose();a.teamDisc.material.dispose()}}

export function createMultiplayer({show,close,notice,getState,onJoin,onPiano=()=>{},onSeat=()=>{},onPianoNote=()=>{},onGesture=()=>{},onFootball=()=>{},onScreen=()=>{},onLounge=()=>{}}){
 const peers=new Map(),avatars=new Map(),blocked=new Set()
 let ws=null,id=null,room='',nickname='',joined=false,requested=false,attempt=0,retry=null,watchdog=null,endpoint='',lastPos='',unread=0,roomToken='',roomKind='public',mode='public',busy=false,spawned=false,autoStarted=false,joinEpoch=0,avatarChoice='male'
 let voiceConfirmed=false,voicePending=false,voiceGeneration=0,talkGeneration=0,wantTalk=false,wantListen=false,seat=null,lectureHost=null,presentationOwner=null
 function applySeat(holder){seat=holder||null;onSeat(seat,!!seat&&seat.id===id)}
 const report=m=>{el('onlineStatus').textContent=m}
 const voice=createVoice({send,peers:()=>new Map([...peers].filter(([i])=>!blocked.has(i))),self:()=>id,report,onMicEnded:()=>{wantTalk=false;++talkGeneration;idleVoice();setStatus(joined?'connected':'idle');notice('توقف المايك من الجهاز؛ اضغط المايك لإعادة تشغيله.')},onLevel:level=>{const mic=el('onlineVoiceHud');mic.classList.toggle('speaking',level>.025);mic.style?.setProperty('--mic-level',level.toFixed(3));mic.style?.setProperty('--mic-glow',(level*9).toFixed(1)+'px')}})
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
  el('onlineVoiceControls').hidden=!connected
  el('onlineVoiceHud').classList.toggle('live',voice.talking)
  el('onlineVoiceHud').setAttribute('aria-pressed',String(voice.talking))
  el('onlineVoiceHud').setAttribute('aria-label',voice.talking?'كتم المايك':'تشغيل المايك')
  el('onlineVoiceHud').disabled=voice.micPending
  el('onlineListenHud').classList.toggle('live',voice.listening)
  el('onlineListenHud').setAttribute('aria-pressed',String(voice.listening))
  el('onlineListenHud').setAttribute('aria-label',voice.listening?'كتم السماع':'تشغيل السماع')
  el('onlineLeave').hidden=!connected&&!requested
  el('onlineSwitchPrivate').hidden=roomKind!=='public';el('onlineSwitchPublic').hidden=roomKind==='public';el('onlineCopy').hidden=roomKind==='public'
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
 function clearPeers(){for(const a of avatars.values())releaseAvatar(a);avatars.clear();peers.clear();blocked.clear();id=null;lectureHost=null;presentationOwner=null;onScreen({type:'screen-reset'});onLounge({type:'lounge-reset'})}
 function resetVoice(preserve=false){++voiceGeneration;++talkGeneration;if(!preserve){wantTalk=false;wantListen=false}voice.stop(false);voiceConfirmed=false;voicePending=false;setStatus(joined?'connected':'idle')}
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
   if(m.type==='hello'){send({type:'join',name:nickname,avatar:avatarChoice});return}
   if(m.type==='welcome'){
    clearTimeout(watchdog);clearPeers();id=m.id;for(const p of m.peers||[])if(p.id!==id)peers.set(p.id,p)
    joined=true;requested=true;attempt=0;lastPos='';el('onlineRoomCode').textContent=room;el('onlineRoomKind').textContent=roomKind==='public'?'الساحة العامة':'الغرفة الخاصة';el('onlineRoomCode').hidden=roomKind==='public';roster();report('متصل الآن');restoreVoice()
    if(!spawned){spawned=true;onJoin(Number.isInteger(m.slot)?m.slot:0)}onPiano(true,m.piano??null,m.serverNow);applySeat(m.seat);if(m.football)onFootball(m.football);onLounge({type:'lounge-door',open:m.loungeDoor!==false});lectureHost=m.lectureHost||null;onLounge({type:'lecture-stream',host:lectureHost});return
   }
   if(!joined)return
   if(m.type==='football'){onFootball(m);return}
   if(['screen','screen-resend','screen-denied','screen-fit'].includes(m.type)){if(m.type==='screen'&&String(m.room)==='G02')presentationOwner=m.state?.owner||null;onScreen(m);return}
   if(m.type==='lounge-chair'){const peer=peers.get(m.id);if(peer)peer.chair=m.chair||null;onLounge(m);return}
   if(['lounge-door','lounge-denied','lecture-stream','lecture-signal'].includes(m.type)){if(m.type==='lecture-stream')lectureHost=m.host||null;onLounge(m);return}
   if(m.type==='gesture'&&validEmote(m.kind)){
    const p=peers.get(m.id)
    if(p&&!blocked.has(m.id)){p.gesture={kind:m.kind,start:performance.now()};const state=getState()
     if(nearVirtual(state,p.pos,8))onGesture(m.kind,p.name,m.target===id)
    }
    return
   }
   if(m.type==='piano-note'){if(seat?.id===m.id)onPianoNote(m.note,m.on,m.velocity);return}
   if(m.type==='seat'){applySeat(m.holder);return}
   if(m.type==='piano'){onPiano(true,m.state,m.serverNow);return}
   if(m.type==='peer'){peers.set(m.peer.id,m.peer);roster();voice.sync();onLounge({type:'lounge-peers'})}
   if(m.type==='move'&&peers.has(m.id)){peers.get(m.id).pos=m.pos}
   if(m.type==='leave'){removePeer(m.id);onLounge({type:'lounge-peers'})}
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
  const socket=new WebSocket(endpoint+'/room/'+roomToken);ws=socket
  watchdog=setTimeout(()=>{if(ws===socket&&!joined)socket.close()},15000)
  socket.onmessage=e=>{if(ws!==socket)return;try{process(JSON.parse(e.data))}catch{report('وصل تحديث غير صالح')}}
  socket.onclose=()=>{
   if(ws!==socket)return
   clearTimeout(watchdog);ws=null;joined=false;onPiano(false,null);applySeat(null);resetVoice(true);clearPeers();setStatus('idle')
   if(requested&&attempt<3){retry=setTimeout(connect,1000*2**attempt++);report('انقطع الاتصال. جاري إعادة المحاولة…')}
   else {requested=false;resetVoice();setStatus('idle');report('تعذّر الاتصال. تأكد من الرابط والإنترنت، أو أن الغرفة ليست ممتلئة.')}
  }
 }
 async function api(path,data){
  if(!await loadEndpoint())throw new Error('خادم الأونلاين غير مربوط بعد')
  const url=endpoint.replace(/^wss:/,'https:').replace(/^ws:/,'http:')+path
  const opts=data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}
  const res=await fetch(url,{...opts,cache:'no-store'})
  const v=await res.json();if(!res.ok)throw new Error(v.error||'تعذر الاتصال بالخادم')
  return v
 }
 function setMode(value){
  mode=value;el('onlineModePublic').setAttribute('aria-pressed',String(mode==='public'));el('onlineModePrivate').setAttribute('aria-pressed',String(mode==='private'))
  el('onlinePrivateFields').hidden=mode!=='private';el('onlineEnterPublic').hidden=mode!=='public'
 }
 function selectAvatar(value){
  avatarChoice=value==='female'?'female':'male'
  el('launchAvatar').value=avatarChoice;el('onlineAvatar').value=avatarChoice
  try{localStorage.setItem('campusAvatarChoice',avatarChoice)}catch{}
 }
 try{selectAvatar(localStorage.getItem('campusAvatarChoice'))}catch{selectAvatar('male')}
 el('launchAvatar').onchange=e=>selectAvatar(e.target.value)
 el('launchAvatar').onpointerdown=e=>e.stopPropagation()
 el('onlineAvatar').onchange=e=>selectAvatar(e.target.value)
 function applyNickname(){
  nickname=clean(el('onlineName').value,24)||'زائر '+String(crypto.getRandomValues(new Uint16Array(1))[0]%10000).padStart(4,'0')
  el('onlineName').value=nickname
 }
 async function enterPublic(){
  if(requested||busy)return
  autoStarted=true;applyNickname();setMode('public')
  busy=true;const epoch=++joinEpoch;el('onlineEnterPublic').disabled=true
  try{
   if(!await loadEndpoint())throw Error('خادم الأونلاين غير مربوط بعد')
   if(epoch!==joinEpoch)return
   room='';roomToken='public';roomKind='public';requested=true;joined=false;spawned=false;attempt=0;el('onlineMessages').replaceChildren();connect()
  }catch(e){report(e.message||'تعذر دخول الساحة العامة')}
  finally{busy=false;el('onlineEnterPublic').disabled=false}
 }
 function autoPublic(){if(!autoStarted){autoStarted=true;enterPublic()}}
 async function join(create=false){
   if(requested||busy)return
   applyNickname()
   const code=el('onlineCode').value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));const password=mode==='private'?el('onlinePassword').value:''
   if(!nickname||(!create&&!validRoom(code))){report('اكتب اسمك ورمز غرفة من 3 أرقام، أو أنشئ غرفة جديدة');return}
   if(create&&password&&password.length<6){report('كلمة المرور لا تقل عن 6 أحرف');return}
   busy=true;const epoch=++joinEpoch;el('onlineConnect').disabled=true;el('onlineCreate').disabled=true
   report(create?'جاري إنشاء الغرفة…':'جاري التحقق من الرمز…')
   try{
    const v=await api(create?'/rooms/create':'/rooms/join',create?{visibility:mode,password}:{code,password})
    if(epoch!==joinEpoch)return
    if(!validRoom(v.code)||!/^[a-f0-9]{32}$/.test(v.token))throw new Error('استجابة غرفة غير صالحة')
    room=v.code;roomToken=v.token;roomKind=v.visibility;el('onlineCode').value=room;el('onlinePassword').value=''
    requested=true;joined=false;spawned=false;attempt=0;el('onlineMessages').replaceChildren();setStatus('idle');connect()
   }catch(e){report(e.message||'تعذر الوصول للغرفة')}
   finally{busy=false;el('onlineConnect').disabled=false;el('onlineCreate').disabled=false}
 }
 function leave(){
  joinEpoch++;requested=false;joined=false;spawned=false;onPiano(false,null);applySeat(null);clearTimeout(retry);clearTimeout(watchdog);wantTalk=false;wantListen=false;++talkGeneration;++voiceGeneration;voice.stop();voiceConfirmed=false;voicePending=false
  if(ws){const old=ws;ws=null;old.close(1000,'Leave')}
  clearPeers();lastPos='';unread=0;setStatus('idle');report('خرجت من الغرفة. تم إيقاف المايك.')
 }
 let voiceExplained=false
 function ensureVoice(){
  if(!joined)return false
  if(voice.enabled)return true
  if(!voiceExplained){voiceExplained=true;notice('صوت مباشر بين اللاعبين دون تسجيل؛ استخدمه فقط مع أشخاص تثق بهم.')}
  voicePending=true
  if(!voice.enable()){voicePending=false;notice('تعذّر اتصال الصوت');return false}
  const generation=++voiceGeneration
  setTimeout(()=>{if(generation===voiceGeneration&&voicePending&&voice.enabled){voice.stop();resetVoice();notice('تعذّر تأكيد الانضمام الصوتي؛ اضغط المايك للمحاولة مجدداً.')}},8000)
  return true
 }
 function idleVoice(){
  if(!voice.talking&&!voice.listening&&!voice.micPending){++voiceGeneration;voice.stop();voiceConfirmed=false;voicePending=false}
 }
 async function restoreVoice(){
  if(!joined||document.hidden||(!wantTalk&&!wantListen))return
  if(!ensureVoice()){wantTalk=false;wantListen=false;setStatus('connected');return}
  if(wantListen){voice.setListen(true);voice.unlock()}
  if(wantTalk&&!voice.talking&&!voice.micPending){
   const generation=++talkGeneration
   const pending=voice.setTalk(true);setStatus('connected')
   const ok=await pending
   if(generation!==talkGeneration)return
   if(!ok){wantTalk=false;notice('المايك لم يتفعّل؛ تأكد من إذن الميكروفون.')}
  }
  idleVoice();setStatus(joined?'connected':'idle')
 }
 async function toggleTalk(){
  if(!joined||voice.micPending)return
  if(wantTalk||voice.talking){wantTalk=false;++talkGeneration;await voice.setTalk(false);idleVoice();setStatus('connected');return}
  wantTalk=true;await restoreVoice()
 }
 function toggleListen(){
  if(!joined)return
  wantListen=!wantListen
  if(!wantListen){voice.setListen(false);idleVoice();setStatus('connected')}
  else restoreVoice()
 }
 el('onlineCreate').onclick=()=>join(true)
 el('onlineModePublic').onclick=()=>setMode('public');el('onlineModePrivate').onclick=()=>setMode('private');el('onlineEnterPublic').onclick=enterPublic
 el('onlineSwitchPrivate').onclick=()=>{leave();setMode('private');el('onlineCode').value='';report('أدخل رمز غرفة خاصة أو أنشئ واحدة')}
 el('onlineSwitchPublic').onclick=()=>{leave();enterPublic()}
 el('onlineJoin').onsubmit=e=>{e.preventDefault();mode==='public'?enterPublic():join()}
 el('onlineLeave').onclick=leave
 el('onlineCopy').onclick=async()=>{try{await navigator.clipboard.writeText(room);report('تم نسخ رمز الغرفة')}catch{report('انسخ الرمز الظاهر يدوياً')}}
 el('onlineChatForm').onsubmit=e=>{e.preventDefault();const v=clean(el('onlineMessage').value,240);if(v&&joined&&send({type:'chat',text:v}))el('onlineMessage').value=''}
 el('onlineVoiceHud').onclick=toggleTalk
 el('onlineListenHud').onclick=toggleListen
 document.addEventListener('visibilitychange',()=>{if(document.hidden){++talkGeneration;voice.mute();idleVoice();setStatus(joined?'connected':'idle')}else restoreVoice()})
 window.addEventListener('pagehide',leave)
 function open(){unread=0;setStatus(joined?'connected':'idle');show('onlinePanel')}
 el('onlineOpen').onclick=open;el('onlineLaunch').onclick=open
 // Send at most 5 changed virtual poses/second; idle clients send nothing.
 const timer=setInterval(()=>{
   if(!joined)return
   const state=getState();if(!state)return
   const pos={x:Math.round(state.x*20)/20,y:Math.round(state.y*20)/20,z:Math.round(state.z*20)/20,yaw:Math.round(state.yaw*20)/20,zone:state.zone,phone:state.phone===true}
   const s=JSON.stringify(pos);if(s!==lastPos){if(send({type:'move',pos})){lastPos=s}}
 },200)
 function frame(dt,world,zone,teams=null,sportView=null,hideNames=false){
  for(const [peerId,p] of peers){
   if(seat?.id===peerId||!p.pos||!(p.pos.zone===zone||sportView&&((zone===11&&p.pos.zone===-1)||(zone===-1&&p.pos.zone===11)))){const a=avatars.get(peerId);if(a)a.root.visible=false;continue}
   const pos=p.pos.zone===11&&sportView?{...p.pos,x:p.pos.x+sportView.x,z:p.pos.z+sportView.z}:p.pos
   let a=avatars.get(peerId)
   if(!a){a=createAvatar(p.name,p.id,p.avatar);a.root.position.set(pos.x,pos.y,pos.z);avatars.set(peerId,a)}
   if(a.root.parent!==world)world.add(a.root)
   a.root.visible=true;a.label.visible=!hideNames
   if(teams){
    if(!a.teamDisc){a.teamDisc=new T.Mesh(new T.RingGeometry(.30,.39,24),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));a.teamDisc.rotation.x=-Math.PI/2;a.teamDisc.position.y=.035;a.root.add(a.teamDisc)}
    const team=teams.get(peerId);a.teamDisc.visible=team==='blue'||team==='red';if(a.teamDisc.visible)a.teamDisc.material.color.set(team==='blue'?0x4ea7ff:0xff626a)
   }else if(a.teamDisc)a.teamDisc.visible=false
   const prev=a.root.position,dist=Math.hypot(prev.x-pos.x,prev.z-pos.z)
   if(dist>5||Math.abs(prev.y-pos.y)>3)prev.set(pos.x,pos.y,pos.z)
   else prev.lerp(new T.Vector3(pos.x,pos.y,pos.z),1-Math.exp(-10*dt))
   a.root.rotation.y=onlineAvatarYaw(p.pos.yaw)
   const g=p.gesture,progress=g?(performance.now()-g.start)/EMOTE_DURATION:1
   if(progress>=1&&g)delete p.gesture
   a.student.update(dt,Math.min(3,dist*10),g&&progress<1?{kind:g.kind,progress}:null,p.pos.phone===true&&p.pos.zone!==11,!!p.chair,p.chair==='lecturer'&&(peerId===lectureHost||peerId===presentationOwner))
  }
 }
 setStatus('idle')
 return {open,leave,frame,autoPublic,get selfId(){return id},get loungePeers(){return [...peers.values()].map(p=>({id:p.id,chair:p.chair||null}))},sendLounge(payload){return joined&&['lounge-chair','lounge-door','lecture-stream','lecture-signal'].includes(payload?.type)&&send(payload)},sendScreen(payload){return joined&&['screen-share','screen-stop','screen-request','screen-fit'].includes(payload?.type)&&send(payload)},sendFootball(payload){return joined&&['football-watch','football-team','football-poll','football-restart'].includes(payload?.type)&&send(payload)},
  nearbyPeer(state=getState()){let best=null;for(const p of peers.values())if(!blocked.has(p.id)&&nearVirtual(state,p.pos)){const d=Math.hypot(state.x-p.pos.x,state.z-p.pos.z);if(!best||d<best.distance)best={id:p.id,name:p.name,distance:d}}return best},
  sendGesture(kind,target){return joined&&validEmote(kind)&&send({type:'gesture',kind,target})},requestSeat(occupy){return joined&&send({type:'seat',occupy})},get pianist(){return seat},get selfSeated(){return !!seat&&seat.id===id},playPiano(track){return joined&&send({type:'piano',track})},sendNote(note,on,velocity){return joined&&!!seat&&seat.id===id&&send({type:'piano-note',note,on,velocity})},resetAuto(){autoStarted=false},get connected(){return joined},destroy(){clearInterval(timer);leave()}}
}
