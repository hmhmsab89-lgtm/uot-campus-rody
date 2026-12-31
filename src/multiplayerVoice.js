// Direct WebRTC audio; only participants explicitly joining voice are connected.
// The microphone is requested on a click and begins muted. Never recorded.
export function createVoice({send,peers,self,report}){
 let stream=null,enabled=false,talking=false
 const links=new Map()
 const audioSupported=()=>!!window.RTCPeerConnection&&!!navigator.mediaDevices?.getUserMedia
 function drop(id){const v=links.get(id);if(!v)return;v.pc.close();v.audio?.remove();links.delete(id)}
 function mute(){talking=false;stream?.getAudioTracks().forEach(t=>t.enabled=false)}
 function stop(notify=true){if(notify&&enabled)send({type:'voice',enabled:false});enabled=false;mute();stream?.getTracks().forEach(t=>t.stop());stream=null;for(const id of [...links.keys()])drop(id)}
 async function enable(){
  if(enabled)return true
  if(!audioSupported()){report('المايك غير متاح بهذا المتصفح');return false}
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});mute();enabled=true
   if(!send({type:'voice',enabled:true})){stop(false);return false}
   return true
  }catch{report('تعذّر تشغيل المايك. تأكد من إذن الميكروفون.');return false}
 }
 function setTalk(value){if(!enabled||!stream)return false;talking=!!value;stream.getAudioTracks().forEach(t=>t.enabled=talking);return talking}
 function peer(id){
  if(links.has(id))return links.get(id)
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]})
  const v={pc,audio:null,ice:[],chain:Promise.resolve()};links.set(id,v)
  for(const t of stream.getAudioTracks())pc.addTrack(t,stream)
  pc.onicecandidate=e=>{if(e.candidate)send({type:'signal',to:id,data:{kind:'ice',candidate:e.candidate.toJSON()}})}
  pc.ontrack=e=>{
   if(!v.audio){v.audio=document.createElement('audio');v.audio.autoplay=true;v.audio.playsInline=true;v.audio.hidden=true;document.body.append(v.audio)}
   v.audio.srcObject=e.streams[0]||new MediaStream([e.track])
   v.audio.play().catch(()=>report('اضغط زر تفعيل سماع الصوت إذا لم تسمع أحداً'))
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
  if(!enabled||!stream||links.has(id)||!peers().get(id)?.voice||!(self()<id))return
  try{const v=peer(id);await v.pc.setLocalDescription(await v.pc.createOffer());send({type:'signal',to:id,data:{kind:'offer',sdp:v.pc.localDescription.sdp}})}
  catch{drop(id);report('تعذّر إنشاء اتصال صوتي')}
 }
 function sync(){
  if(!enabled||!stream)return
  for(const [id,v] of links)if(!peers().get(id)?.voice)drop(id)
  for(const [id,p] of peers())if(p.voice)gather(id)
 }
 function signal(from,d){
  if(!enabled||!stream||!peers().get(from)?.voice||!d)return
  const v=peer(from);v.chain=v.chain.then(async()=>{
   if(d.kind==='ice'){if(v.pc.remoteDescription)await v.pc.addIceCandidate(d.candidate);else v.ice.push(d.candidate);return}
   if(d.kind==='offer'||d.kind==='answer'){
    await v.pc.setRemoteDescription({type:d.kind,sdp:d.sdp})
    for(const c of v.ice.splice(0))await v.pc.addIceCandidate(c)
    if(d.kind==='offer'){await v.pc.setLocalDescription(await v.pc.createAnswer());send({type:'signal',to:from,data:{kind:'answer',sdp:v.pc.localDescription.sdp}})}
   }
  }).catch(()=>report('مشكلة اتصال صوتي؛ جرّب إيقاف الصوت وتشغيله.'))
 }
 function unlock(){for(const v of links.values())v.audio?.play().catch(()=>{})}
 return {enable,stop,setTalk,mute,drop,sync,signal,unlock,get enabled(){return enabled},get talking(){return talking}}
}
