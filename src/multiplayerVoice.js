// Direct WebRTC audio; only participants explicitly joining voice are connected.
// Listening is receive-only until the user explicitly enables the microphone. Never recorded.
export function createVoice({send,peers,self,report}){
 let stream=null,enabled=false,talking=false,listening=false,micPending=false,micEpoch=0
 const links=new Map()
 const audioSupported=()=>!!window.RTCPeerConnection
 function drop(id){const v=links.get(id);if(!v)return;v.pc.close();v.audio?.remove();links.delete(id)}
 function stopTracks(){
  ++micEpoch;micPending=false;talking=false
  stream?.getTracks().forEach(t=>t.stop());stream=null
  for(const v of links.values())v.sender?.replaceTrack(null).catch(()=>{})
 }
 function mute(){stopTracks()}
 function stop(notify=true){
  if(notify&&enabled)send({type:'voice',enabled:false})
  enabled=false;listening=false;mute();for(const id of [...links.keys()])drop(id)
 }
 function enable(){
  if(enabled)return true
  if(!audioSupported()){report('الصوت غير متاح بهذا المتصفح');return false}
  enabled=true;if(!send({type:'voice',enabled:true})){stop(false);return false}return true
 }
 function setListen(value){
  if(!enabled)return false
  listening=!!value
  for(const v of links.values())if(v.audio){v.audio.muted=!listening;if(listening)v.audio.play().catch(()=>{})}
  return listening
 }
 async function setTalk(value){
  if(!enabled)return false
  if(!value){mute();return false}
  if(talking||micPending)return talking
  if(!navigator.mediaDevices?.getUserMedia){report('المايك غير متاح بهذا المتصفح');return false}
  const epoch=++micEpoch;micPending=true
  try{
   const captured=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
   if(!enabled||epoch!==micEpoch){captured.getTracks().forEach(t=>t.stop());return false}
   stream=captured;talking=true
   const track=stream.getAudioTracks()[0]
   if(!track){mute();return false}
   for(const v of links.values())v.sender?.replaceTrack(track).catch(()=>{})
   return true
  }catch{if(epoch===micEpoch)report('تعذّر تشغيل المايك. تأكد من إذن الميكروفون.');return false}
  finally{if(epoch===micEpoch)micPending=false}
 }
 async function configureSender(v,transceiver){
  if(!transceiver)return
  transceiver.direction='sendrecv';v.sender=transceiver.sender
  await v.sender.replaceTrack(stream?.getAudioTracks()[0]||null)
 }
 function peer(id){
  if(links.has(id))return links.get(id)
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]})
  const v={pc,audio:null,sender:null,ice:[],chain:Promise.resolve()};links.set(id,v)
  pc.onicecandidate=e=>{if(e.candidate)send({type:'signal',to:id,data:{kind:'ice',candidate:e.candidate.toJSON()}})}
  pc.ontrack=e=>{
   if(!v.audio){v.audio=document.createElement('audio');v.audio.autoplay=true;v.audio.muted=!listening;v.audio.playsInline=true;v.audio.hidden=true;document.body.append(v.audio)}
   v.audio.srcObject=e.streams[0]||new MediaStream([e.track])
   if(listening)v.audio.play().catch(()=>report('اضغط أيقونة السماعة إذا لم تسمع أحداً'))
  }
  pc.onconnectionstatechange=()=>{
   if(pc.connectionState==='connected'){
    for(const sender of pc.getSenders())if(sender.track?.kind==='audio'){
     try{const parameters=sender.getParameters();if(parameters.encodings?.length){for(const encoding of parameters.encodings)encoding.maxBitrate=24000;sender.setParameters(parameters).catch(()=>{})}}catch{}
    }
   }
   if(pc.connectionState==='failed')report('تعذّر اتصال صوت أحد اللاعبين؛ قد تحتاج شبكته إلى ترحيل TURN.')
  }
  return v
 }
 async function gather(id){
  if(!enabled||links.has(id)||!peers().get(id)?.voice||!(self()<id))return
  try{const v=peer(id);await configureSender(v,v.pc.addTransceiver('audio',{direction:'sendrecv'}));await v.pc.setLocalDescription(await v.pc.createOffer());send({type:'signal',to:id,data:{kind:'offer',sdp:v.pc.localDescription.sdp}})}
  catch{drop(id);report('تعذّر إنشاء اتصال صوتي')}
 }
 function sync(){
  if(!enabled)return
  for(const [id,v] of links)if(!peers().get(id)?.voice)drop(id)
  for(const [id,p] of peers())if(p.voice)gather(id)
 }
 function signal(from,d){
  if(!enabled||!peers().get(from)?.voice||!d)return
  const v=peer(from);v.chain=v.chain.then(async()=>{
   if(d.kind==='ice'){if(v.pc.remoteDescription)await v.pc.addIceCandidate(d.candidate);else v.ice.push(d.candidate);return}
   if(d.kind==='offer'||d.kind==='answer'){
    await v.pc.setRemoteDescription({type:d.kind,sdp:d.sdp})
    for(const c of v.ice.splice(0))await v.pc.addIceCandidate(c)
    if(d.kind==='offer'){await configureSender(v,v.pc.getTransceivers().find(t=>t.receiver?.track?.kind==='audio'));await v.pc.setLocalDescription(await v.pc.createAnswer());send({type:'signal',to:from,data:{kind:'answer',sdp:v.pc.localDescription.sdp}})}
   }
  }).catch(()=>report('مشكلة اتصال صوتي؛ جرّب إيقاف الصوت وتشغيله.'))
 }
 function unlock(){if(listening)for(const v of links.values())v.audio?.play().catch(()=>{})}
 return {enable,stop,setTalk,setListen,mute,drop,sync,signal,unlock,get enabled(){return enabled},get talking(){return talking},get listening(){return listening},get micPending(){return micPending}}
}
