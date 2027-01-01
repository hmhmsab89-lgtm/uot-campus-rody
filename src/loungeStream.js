import {LECTURER} from '../multiplayer/lounge-rules.mjs'
// A user-selected screen track is sent directly to seated peers via WebRTC.
// No recording, upload, server video processing or microphone capture.
export function createLoungeStream({send,self,peers,chair,connected,onStream,notice}){
 let host=null,local=null,remote=null,pending=false,generation=0
 const links=new Map(),offerQueue=new Set();let offerTimer=null
 const canTeach=()=>chair()===LECTURER&&connected()
 const mayWatch=()=>!!chair()&&chair()!==LECTURER&&connected()
 function closeLink(id){const p=links.get(id);if(!p)return;links.delete(id);try{p.pc.close()}catch{}}
 function closeLinks(){clearTimeout(offerTimer);offerTimer=null;offerQueue.clear();for(const id of [...links.keys()])closeLink(id)}
 function clearRemote(){if(remote){remote=null;onStream(null)}}
 function stop(notify=true){
  ++generation;pending=false;const had=!!local
  if(local){for(const t of local.getTracks()){t.onended=null;t.stop()}local=null;onStream(null)}
  closeLinks();clearRemote();if(notify&&had)send({type:'lecture-stream',enabled:false})
  if(host===self())host=null
 }
 function reset(){stop(false);host=null}
 function link(id){
  if(links.has(id))return links.get(id)
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  const p={pc,pending:[]};links.set(id,p)
  pc.onicecandidate=e=>{if(e.candidate&&links.get(id)===p)send({type:'lecture-signal',to:id,data:{kind:'ice',candidate:e.candidate.toJSON?.()??e.candidate}})}
  pc.ontrack=e=>{if(links.get(id)!==p||!mayWatch()||id!==host)return;if(!remote)remote=new MediaStream();const tracks=e.track?[e.track]:(e.streams?.[0]?.getTracks()||[]);for(const track of tracks)if(!remote.getTracks().includes(track))remote.addTrack(track);onStream(remote,false)}
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState)){closeLink(id);if(id===host&&host!==self())clearRemote();if(pc.connectionState==='failed')notice('اتصال العرض المباشر تعذّر عند أحد الطلاب.')}}
  return p
 }
 async function offer(id){
  try{
   if(!local||host!==self()||links.has(id))return
   const p=link(id)
   for(const track of local.getTracks())if(track.kind==='video'||track.kind==='audio')p.pc.addTrack(track,local)
   const offer=await p.pc.createOffer();if(links.get(id)!==p)return
   await p.pc.setLocalDescription(offer)
   send({type:'lecture-signal',to:id,data:{kind:'offer',sdp:p.pc.localDescription.sdp}})
  }catch{closeLink(id);notice('تعذّر اتصال العرض المباشر مع طالب.')}
 }
 function queueOffer(id){
  if(links.has(id)||offerQueue.has(id))return
  offerQueue.add(id)
  if(offerTimer===null)drainOffers()
 }
 function drainOffers(){
  offerTimer=null
  const id=offerQueue.values().next().value
  if(id===undefined)return
  offerQueue.delete(id)
  if(local&&host===self()&&peers().some(p=>p.id===id&&p.chair&&p.chair!==LECTURER))offer(id)
  offerTimer=setTimeout(drainOffers,160)
 }
 function reconcile(){
  if(local&&!canTeach()){stop();return}
  if(host===self()&&local){
   const audience=new Set(peers().filter(p=>p.chair&&p.chair!==LECTURER).map(p=>p.id))
   for(const id of [...links.keys()])if(!audience.has(id))closeLink(id)
   for(const id of audience)queueOffer(id)
  }else if(!mayWatch()||!host){
   closeLinks();clearRemote()
  }else for(const id of [...links.keys()])if(id!==host)closeLink(id)
 }
 async function receive(m){
  if(m.type==='lecture-stream'){
   const next=m.host||null;if(next!==host){closeLinks();clearRemote();if(local&&next!==self())stop(false)}
   host=next;reconcile();return
  }
  if(m.type!=='lecture-signal'||!m.from||!m.data)return
  const id=m.from,d=m.data
  const viewer=mayWatch()&&id===host,lecturer=canTeach()&&!!local&&host===self()&&peers().some(p=>p.id===id&&p.chair&&p.chair!==LECTURER)
  if(!viewer&&!lecturer)return
  try{
   const p=link(id)
   if(d.kind==='ice'&&d.candidate){if(p.pc.remoteDescription)await p.pc.addIceCandidate(d.candidate);else p.pending.push(d.candidate);return}
   if(d.kind==='offer'&&viewer){
    await p.pc.setRemoteDescription({type:'offer',sdp:d.sdp});for(const candidate of p.pending.splice(0))await p.pc.addIceCandidate(candidate)
    const answer=await p.pc.createAnswer();await p.pc.setLocalDescription(answer)
    send({type:'lecture-signal',to:id,data:{kind:'answer',sdp:p.pc.localDescription.sdp}})
   }else if(d.kind==='answer'&&lecturer){await p.pc.setRemoteDescription({type:'answer',sdp:d.sdp});for(const candidate of p.pending.splice(0))await p.pc.addIceCandidate(candidate);for(const sender of p.pc.getSenders?.()||[]){if(sender.track?.kind==='video'){try{const params=sender.getParameters();params.degradationPreference='maintain-resolution';if(params.encodings?.length)params.encodings[0].maxBitrate=6000000;await sender.setParameters(params)}catch{}}}}
  }catch{closeLink(id);notice('تعذّر إنشاء اتصال مشاركة الشاشة.')}
 }
 async function toggle(){
  if(local){stop();notice('توقفت مشاركة الشاشة');return}
  if(pending||!canTeach()){notice('اجلس بمقعد المحاضر واتصل بالأونلاين');return}
  if(!navigator.mediaDevices?.getDisplayMedia||typeof RTCPeerConnection==='undefined'){notice('مشاركة الشاشة تتطلب متصفح حاسوبي يدعم اختيار الشاشة.');return}
  const seq=++generation;pending=true
  try{
   const captured=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:3840,max:3840},height:{ideal:2160,max:2160},frameRate:{ideal:24,max:30}},audio:true,systemAudio:'include',windowAudio:'window',selfBrowserSurface:'exclude'})
   if(seq!==generation||!canTeach()){captured.getTracks().forEach(t=>t.stop());return}
   if(!captured.getVideoTracks().length){captured.getTracks().forEach(t=>t.stop());return}
   local=captured;onStream(local,true)
   for(const track of local.getVideoTracks()){try{track.contentHint='detail'}catch{}track.onended=()=>{stop();notice('توقفت مشاركة الشاشة')}}
   if(!send({type:'lecture-stream',enabled:true})){stop(false);notice('انقطع اتصال الأونلاين');return}
   notice(captured.getAudioTracks().length?'تمت مشاركة الشاشة وصوت المصدر للطلاب.':'تمت مشاركة الشاشة فقط. اختر مشاركة الصوت من نافذة المتصفح إذا كان متاحاً.')
  }catch(e){if(seq===generation&&e?.name!=='NotAllowedError')notice('تعذّر اختيار الشاشة.')}
  finally{if(seq===generation)pending=false}
 }
 return {toggle,stop,reset,receive,reconcile,get sharing(){return !!local},get sharingAudio(){return !!local?.getAudioTracks().some(t=>t.readyState!=='ended')},get receiving(){return !!remote},get pending(){return pending}}
}
