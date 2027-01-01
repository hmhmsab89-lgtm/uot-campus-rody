import './smartScreen.css'
import {screenMatrix} from './screenProjection.js'
import {defaultPdfView,pdfRect,panPdfView,zoomPdfView,drawPdfViewport,renderSharpPdf,encodePdfViewport,PDF_STAGE} from './pdfView.js'
const $=id=>document.getElementById(id)
const ID=/^[A-Za-z0-9_-]{11}$/
export function youtubeId(value){
 const v=String(value||'').trim()
 if(ID.test(v))return v
 try{
  const u=new URL(v)
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port)return null
  const host=u.hostname.toLowerCase(),parts=u.pathname.split('/').filter(Boolean)
  let id=null
  if(host==='youtu.be')id=parts[0]
  else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
   if(u.pathname==='/watch')id=u.searchParams.get('v')
   else if(['shorts','embed','live','v'].includes(parts[0]))id=parts[1]
  }
  return ID.test(id||'')?id:null
 }catch{return null}
}
export const youtubeEmbed=id=>ID.test(id)?'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0':null
let pdfModule=null
async function loadPDF(){
 if(!pdfModule){
  const url=new URL('./smart-screen/pdf.min.mjs',location.href)
  pdfModule=import(/* @vite-ignore */ url.href).then(lib=>{
   lib.GlobalWorkerOptions.workerSrc=new URL('./smart-screen/pdf.worker.min.mjs',location.href).href
   return lib
  }).catch(e=>{pdfModule=null;throw e})
 }
 return pdfModule
}
let youtubeAPI=null
function loadYouTubeAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!youtubeAPI)youtubeAPI=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{youtubeAPI=null;reject(Error('YouTube API timeout'))},12000)
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT)}
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true
  script.onerror=()=>{clearTimeout(timer);youtubeAPI=null;reject(Error('YouTube API unavailable'))};document.head.append(script)
 })
 return youtubeAPI
}
export function createSmartScreen({send=()=>false,self=()=>null,connected=()=>false,current=()=>null}={}){
 const root=$('smartScreen'),canvas=$('smartPdfCanvas'),frameArea=$('smartVideo'),status=$('smartStatus')
 let board=null,room=null,doc=null,task=null,render=null,page=1,token=0,mode='pdf',objectURL=''
 let activeClass=null,shared=null,sharedBoard=null,sharedImage=null,sharing=false,lastPage=null,queued=null,sendTimer=null,lastSend=0
 let player=null,videoId=null,videoGen=0,serverDelta=0,videoTimer=null
 let pdfView=defaultPdfView(),viewRect=null,viewTimer=null,sharpTimer=null,sharpTask=null,sharpRev=0;const pdfFingers=new Map()
 const worldLayer=$('worldVideoLayer'),worldSurface=$('worldVideoSurface'),soundButton=$('smartWorldSound'),fillButton=$('smartBoardFill')
 let boardFill=true,worldPlayer=null,worldId=null,worldGen=0,worldVisible=false,worldMuted=false,worldNeedsTap=false,worldAudioRetryAt=0,worldSyncAt=0,worldFailedId=null,worldPdf=null,worldPdfSource=null,worldPdfVersion=-1,lectureStream=null,lectureVideo=null,lectureLocal=false,lectureMuted=true,lectureNeedsTap=false,viewer=false,cleanSeat=false,viewerRotated=false,lectureContext=null,lectureSource=null,lectureGain=null,lectureGraphStream=null
 const info=text=>status.textContent=text
 const isRemote=()=>!!shared&&shared.owner!==self()
 const sharedTime=s=>Math.max(0,(s.seconds||0)+(s.playing?Math.max(0,Date.now()+serverDelta-s.at)/1000:0))
 function videoStop(){
  ++videoGen;clearInterval(videoTimer);videoTimer=null
  try{player?.destroy()}catch{}player=null;videoId=null;frameArea.replaceChildren();$('smartYoutubeLink').hidden=true;$('smartSyncAudio').hidden=true
 }
 function buttons(){
  const remote=isRemote(),hasMedia=mode==='pdf'?!!lastPage:!!videoId
  $('smartPrev').disabled=remote||!doc||page<=1;$('smartNext').disabled=remote||!doc||page>=doc.numPages
  const zoomDisabled=remote||!lastPage
  for(const id of ['smartFitPage','smartFitWidth','smartZoomOut','smartZoomIn','smartZoomRange'])$(id).disabled=zoomDisabled
  $('smartFitPage').setAttribute('aria-pressed',String(pdfView.mode==='contain'));$('smartFitWidth').setAttribute('aria-pressed',String(pdfView.mode==='width'))
  $('smartZoomRange').value=String(Math.round(pdfView.zoom*100));$('smartZoomValue').textContent=Math.round(pdfView.zoom*100)+'%'
  $('smartPage').textContent=remote&&shared.kind==='pdf'?shared.page+' / '+shared.total:doc?page+' / '+doc.numPages:lastPage?.imageFile?'صورة':'—'
  $('smartPdfTab').disabled=$('smartRestore').disabled=remote;$('smartYoutubeTab').disabled=false
  $('smartChoose').disabled=$('smartImageChoose').disabled=$('smartHandout').disabled=remote
  $('smartSearchForm').hidden=$('smartVideoForm').hidden=false
  $('smartShare').hidden=mode==='youtube'||remote||sharing||!connected()||!hasMedia
  $('smartStopShare').hidden=!sharing&&!shared
 }
 function setMode(next){
  mode=next;$('smartPdf').hidden=next!=='pdf';$('smartYoutube').hidden=next!=='youtube'
  $('smartPdfTab').setAttribute('aria-pressed',String(next==='pdf'));$('smartYoutubeTab').setAttribute('aria-pressed',String(next==='youtube'))
  if(next!=='youtube')videoStop();buttons()
 }
 function sendMedia(payload){
  if(!sharing)return
  queued=queued?.takeover===true&&queued.kind===payload.kind&&(payload.kind!=='youtube'||queued.videoId===payload.videoId)?{...payload,takeover:true}:payload;clearTimeout(sendTimer)
  const flush=()=>{if(!sharing||!queued)return;const value=queued;queued=null;lastSend=Date.now();if(!send({type:'screen-share',...value})){sharing=false;buttons();info('تعذّرت مشاركة الشاشة. تأكد من الأونلاين.')}}
  const delay=Math.max(0,520-(Date.now()-lastSend));if(delay)sendTimer=setTimeout(flush,delay);else flush()
 }
 function stopShare(){clearTimeout(sendTimer);clearTimeout(viewTimer);queued=null;if(sharing)send({type:'screen-stop'});sharing=false;buttons()}
 function cleanup(){
  clearTimeout(viewTimer);clearTimeout(sharpTimer);sharpRev++;sharpTask?.cancel?.();sharpTask=null;pdfView=defaultPdfView();viewRect=null;pdfFingers.clear();
  ++token;render?.cancel?.();render=null;task?.destroy?.().catch(()=>{});task=null;doc=null;page=1;lastPage=null;canvas.hidden=true
  if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';$('smartNative').hidden=true;buttons()
 }
 function showNative(url){const a=$('smartNative');a.href=url;a.hidden=false}
 function publishPDF(takeover=false){
  if(!lastPage||!sharing)return
  const image=encodePdfViewport(lastPage.canvas)
  if(image)sendMedia({kind:'pdf',page:lastPage.page,total:lastPage.total,image,...(takeover?{takeover:true}:{})})
  else info('الصفحة كبيرة جداً للمشاركة. جرّب صفحة أبسط.')
 }
 function presentPdf(target=board){
  canvas.width=lastPage.canvas.width;canvas.height=lastPage.canvas.height;canvas.getContext('2d').drawImage(lastPage.canvas,0,0);canvas.hidden=false
  lastPage.version=(lastPage.version||0)+1;target?.show(lastPage.canvas);buttons()
 }
 async function sharpenPage(target,revision){
  const active=lastPage
  if(!active||!active.pdfPage||isRemote()||sharpRev!==revision)return
  const sharp=document.createElement('canvas')
  try{
   const r=renderSharpPdf(active.pdfPage,sharp,pdfView);sharpTask=r.task
   await r.promise
   if(lastPage!==active||sharpRev!==revision||isRemote())return
   active.canvas=sharp;presentPdf(target);if(sharing)publishPDF()
  }catch(e){if(lastPage===active&&sharpRev===revision&&e?.name!=='RenderingCancelledException'&&sharing)publishPDF()}
 }
 function renderPdfView(target=board,immediate=false){
  if(!lastPage||isRemote())return
  clearTimeout(sharpTimer);sharpTask?.cancel?.();const rev=++sharpRev
  // Immediate raster preview while dragging; re-render vector text crisply
  // at the chosen zoom when the adjustment settles.
  const preview=document.createElement('canvas')
  viewRect=drawPdfViewport(lastPage.source,preview,pdfView);lastPage.canvas=preview;presentPdf(target)
  if(lastPage.imageFile){
   if(sharing){if(immediate)publishPDF();else sharpTimer=setTimeout(()=>{if(sharpRev===rev&&!isRemote())publishPDF()},160)}
  }else if(immediate)sharpenPage(target,rev)
  else sharpTimer=setTimeout(()=>sharpenPage(target,rev),160)
 }
 function setPdfZoom(z){if(!lastPage||isRemote())return;pdfView=zoomPdfView(pdfView,z);renderPdfView()}
 function fitPdf(mode){if(!lastPage||isRemote())return;pdfView={...defaultPdfView(),mode};renderPdfView()}
 $('smartZoomRange').oninput=e=>setPdfZoom(Number(e.target.value)/100)
 $('smartZoomOut').onclick=()=>setPdfZoom(pdfView.zoom-.15)
 $('smartZoomIn').onclick=()=>setPdfZoom(pdfView.zoom+.15)
 $('smartFitPage').onclick=()=>fitPdf('contain')
 $('smartFitWidth').onclick=()=>fitPdf('width')
 canvas.addEventListener?.('wheel',e=>{if(!lastPage||isRemote())return;e.preventDefault();setPdfZoom(pdfView.zoom*(e.deltaY<0?1.12:.89))},{passive:false})
 canvas.addEventListener?.('pointerdown',e=>{if(!lastPage||isRemote())return;pdfFingers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);e.preventDefault()})
 canvas.addEventListener?.('pointermove',e=>{
  const old=pdfFingers.get(e.pointerId);if(!old||!lastPage||isRemote())return
  const before=[...pdfFingers.values()];pdfFingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pdfFingers.size===2){const after=[...pdfFingers.values()],dist=arr=>Math.hypot(arr[0].x-arr[1].x,arr[0].y-arr[1].y),d=dist(before);if(d>4)setPdfZoom(pdfView.zoom*dist(after)/d)}
  else if(pdfFingers.size===1){const r=canvas.getBoundingClientRect();pdfView=panPdfView(pdfView,viewRect,(e.clientX-old.x)*PDF_STAGE.width/Math.max(1,r.width),(e.clientY-old.y)*PDF_STAGE.height/Math.max(1,r.height));renderPdfView()}
  e.preventDefault()
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener?.(event,e=>pdfFingers.delete(e.pointerId))
 async function drawPage(){
  if(!doc||isRemote())return
  const seq=++token,selected=page,activeDoc=doc,activeBoard=board
  render?.cancel?.();clearTimeout(sharpTimer);sharpRev++;sharpTask?.cancel?.();info('جاري عرض الصفحة…')
  try{
   const p=await activeDoc.getPage(selected)
   if(seq!==token||doc!==activeDoc)return
   const size=p.getViewport({scale:1}),vp=p.getViewport({scale:Math.min(2,1550/Math.max(size.width,size.height))})
   const temp=document.createElement('canvas');temp.width=Math.ceil(vp.width);temp.height=Math.ceil(vp.height)
   const r=p.render({canvasContext:temp.getContext('2d'),viewport:vp,background:'#fff'});render=r;await r.promise
   if(seq!==token||activeDoc!==doc||isRemote())return
   lastPage={pdfPage:p,source:temp,canvas:document.createElement('canvas'),version:0,page:selected,total:activeDoc.numPages}
   pdfView={...pdfView,panX:0,panY:0};renderPdfView(activeBoard,true)
   info('الصفحة '+selected+' من '+activeDoc.numPages+(sharing?' · عرض مشترك':' · معروضة على الشاشة'))
  }catch(e){if(seq===token&&e?.name!=='RenderingCancelledException')info('تعذّر عرض الصفحة. افتح الملف بالعارض الخارجي.')}
 }
 async function openPDF(source,name){
  if(isRemote())return
  stopShare();cleanup();setMode('pdf');info('جاري فتح '+name+'…');const seq=token
  if(source instanceof File){objectURL=URL.createObjectURL(source);showNative(objectURL)}else showNative(source)
  try{
   const lib=await loadPDF();if(seq!==token)return
   const data=source instanceof File?{data:new Uint8Array(await source.arrayBuffer())}:{url:source}
   if(seq!==token)return
   const loading=lib.getDocument({...data,isEvalSupported:false,useSystemFonts:true,disableFontFace:false,enableXfa:false});task=loading
   loading.onPassword=()=>{if(seq===token){info('الملف محمي بكلمة مرور. افتحه بالعارض الخارجي.');loading.destroy().catch(()=>{})}}
   const loaded=await loading.promise
   if(seq!==token){loaded.destroy?.().catch(()=>{});return}doc=loaded;page=1;buttons();await drawPage()
  }catch(e){if(seq===token){doc=null;buttons();info('تعذّر فتح الملف داخل الشاشة، جرّب العارض الخارجي.')}}
 }
 // Local photo decoding and viewport rendering reuse the existing one-page
 // raster sharing protocol. The original photo and its metadata stay local.
 async function openImage(file){
  if(isRemote())return
  if(file.size>32*1024*1024){info('حجم الصورة أكبر من 32 MB');return}
  const name=String(file.name||'')
  if(!/\.(jpe?g|png|webp|gif|avif)$/i.test(name)&&!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)){info('اختر صورة JPG أو PNG أو WebP أو GIF أو AVIF.');return}
  const seqBefore=token
  try{
   const bytes=new Uint8Array(await file.slice(0,32).arrayBuffer())
   if(seqBefore!==token||isRemote())return
   const sig=(...v)=>v.every((x,i)=>bytes[i]===x)
   const ascii=(i,n)=>String.fromCharCode(...bytes.slice(i,i+n))
   if(!(sig(0xff,0xd8,0xff)||sig(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a)||ascii(0,6)==='GIF87a'||ascii(0,6)==='GIF89a'||ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP'||ascii(4,4)==='ftyp'&&['avif','avis'].includes(ascii(8,4)))){info('هذا الملف ليس صورة مدعومة.');return}
  }catch{info('تعذّرت قراءة الصورة.');return}
  stopShare();cleanup();setMode('pdf');const seq=token
  info('جاري فتح الصورة…')
  const url=URL.createObjectURL(file)
  try{
   const img=new Image()
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url})
   if(seq!==token||isRemote())return
   const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
   if(!(w>0&&h>0)||w*h>60000000)throw Error('image dimensions')
   const scale=Math.min(1,4096/Math.max(w,h)),source=document.createElement('canvas')
   source.width=Math.max(1,Math.round(w*scale));source.height=Math.max(1,Math.round(h*scale))
   const g=source.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(img,0,0,source.width,source.height)
   lastPage={imageFile:true,source,canvas:document.createElement('canvas'),version:0,page:1,total:1}
   renderPdfView(board,true);info('الصورة جاهزة · اضغط عرض للجميع لمشاركتها مع الطلاب.')
  }catch{if(seq===token)info('تعذّر فتح الصورة، جرّب JPG أو PNG.')}
  finally{URL.revokeObjectURL(url);buttons()}
 }
 function hostVideoState(){
  if(!sharing||mode!=='youtube'||!videoId||!player)return
  let seconds=0,playing=false
  try{
   const state=player.getPlayerState()
   // Autoplay restrictions, buffering and local pauses must not pause the shared screen.
   if(![0,1].includes(state))return
   if(state===0){stopShare();return}
   seconds=Number(player.getCurrentTime())||0;playing=state===1
  }catch{return}
  sendMedia({kind:'youtube',videoId,seconds,playing})
 }
 function syncPlayer(force=false,allowHost=false){
  if(!shared||(!isRemote()&&!allowHost)||shared.kind!=='youtube'||videoId!==shared.videoId||!player)return
  try{const t=sharedTime(shared);if(force||Math.abs(player.getCurrentTime()-t)>1.7)player.seekTo(t,true)
   if(shared.playing){if(player.getPlayerState()!==1)player.playVideo()}else player.pauseVideo()
  }catch{}
 }
 function startVideo(id,initial=null){
  if(!ID.test(id))return
  videoStop();videoId=id;const gen=videoGen
  const frame=document.createElement('iframe');frame.title='YouTube player';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true
  const start=initial?Math.floor(sharedTime(initial)):0
  frame.src=youtubeEmbed(id)+'&enablejsapi=1&origin='+encodeURIComponent(location.origin)+'&controls=0&disablekb=1&fs=0&start='+start+(initial?.playing?'&autoplay=1':'')
  frameArea.append(frame);const link=$('smartYoutubeLink');link.href='https://www.youtube.com/watch?v='+id;link.hidden=false
  buttons();$('smartSyncAudio').hidden=false
  loadYouTubeAPI().then(YT=>{
   if(gen!==videoGen||!frame.isConnected)return
   player=new YT.Player(frame,{events:{onReady(){if(gen!==videoGen)return;if(shared?.kind==='youtube')syncPlayer(true,true);else if(sharing)hostVideoState()},onStateChange(e){if(gen!==videoGen)return;if(sharing&&[0,1,2].includes(e.data))hostVideoState()},onError(){if(gen!==videoGen)return;info('هذا الفيديو قد لا يسمح بالتشغيل داخل اللعبة. افتحه في YouTube.')}}})
   videoTimer=setInterval(()=>{if(gen!==videoGen)return;if(sharing)hostVideoState();else if(isRemote())syncPlayer()},4000)
  }).catch(()=>{if(gen===videoGen)info('مشغّل الفيديو متاح. إذا تعذّرت المزامنة جرّب زر YouTube الخارجي.')})
 }
 function worldStop(resetAudio=false){
  clearLectureGraph();++worldGen
  try{worldPlayer?.destroy()}catch{}
  worldPlayer=null;worldId=null;lectureVideo=null;worldPdf=null;worldPdfSource=null;worldPdfVersion=-1;worldVisible=false;worldLayer.hidden=true;worldLayer.classList.remove('mini');worldLayer.style.clipPath='none';worldSurface.style.clipPath='none';worldSurface.style.transformOrigin='0 0';soundButton.hidden=true;soundButton.disabled=false;fillButton.hidden=true;worldSurface.replaceChildren()
  worldNeedsTap=false;worldAudioRetryAt=0
  if(resetAudio){worldMuted=false;worldFailedId=null}
 }
 function worldSync(force=false){
  if(!worldVisible||!worldPlayer||shared?.kind!=='youtube')return
  try{
   const t=sharedTime(shared)
   if(force||Math.abs(worldPlayer.getCurrentTime()-t)>2)worldPlayer.seekTo(t,true)
   if(shared.playing){if(worldPlayer.getPlayerState()!==1)worldPlayer.playVideo()}else worldPlayer.pauseVideo()
  }catch{}
 }
 function startWorldVideo(state){
  worldStop();worldId=state.videoId;worldVisible=true;const gen=worldGen
  const frame=document.createElement('iframe');frame.title='الفيديو المعروض على شاشة القاعة';frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.allow='autoplay; encrypted-media; picture-in-picture';frame.tabIndex=-1
  // Request audible playback by default. Fall back to muted playback if the browser blocks autoplay.
  frame.src=youtubeEmbed(state.videoId)+'&enablejsapi=1&origin='+encodeURIComponent(location.origin)+'&controls=0&disablekb=1&fs=0&mute='+(worldMuted?'1':'0')+'&start='+Math.floor(sharedTime(state))+(state.playing?'&autoplay=1':'')
  worldSurface.append(frame)
  loadYouTubeAPI().then(YT=>{
   if(gen!==worldGen||!frame.isConnected)return
   worldPlayer=new YT.Player(frame,{events:{onReady(){
    if(gen!==worldGen)return
    try{if(worldMuted||worldNeedsTap)worldPlayer.mute();else worldPlayer.unMute()}catch{}
    if(worldVisible)worldSync(true);else try{worldPlayer.pauseVideo()}catch{}
   },onAutoplayBlocked(){
     if(gen!==worldGen||worldMuted||worldNeedsTap||!worldPlayer)return
     worldNeedsTap=true;try{worldPlayer.mute();if(shared?.playing)worldPlayer.playVideo()}catch{}
     worldAudioStatus()
    },onStateChange(e){if(gen!==worldGen||e.data!==0||shared?.kind!=='youtube')return
     try{const d=worldPlayer.getDuration();if(d>0&&sharedTime(shared)>=d-1)send({type:'screen-stop'})}catch{}
    },onError(){if(gen===worldGen){worldFailedId=worldId;worldStop()}}}})
  }).catch(()=>{})
 }
 function clearLectureGraph(){
  try{lectureSource?.disconnect();lectureGain?.disconnect()}catch{}
  lectureSource=null;lectureGain=null;lectureGraphStream=null
 }
 function hasLectureAudio(){return !lectureLocal&&!!lectureStream?.getAudioTracks?.().some(t=>t.readyState!=='ended')}
 function primeLectureAudio(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context)return
  try{
   if(!lectureContext||lectureContext.state==='closed')lectureContext=new Context()
   const ctx=lectureContext
   ctx.resume().then(()=>{if(ctx!==lectureContext)return;if(lectureVideo)configureLectureSound(true)}).catch(()=>{})
  }catch{}
 }
 function releaseLectureAudio(){
  clearLectureGraph();const ctx=lectureContext;lectureContext=null;ctx?.close?.().catch(()=>{})
 }
 function configureLectureSound(retry=false){
  const v=lectureVideo
  if(!v)return
  if(!hasLectureAudio()){v.muted=true;clearLectureGraph();return}
  if(lectureContext?.state==='running'){
   try{
    if(lectureGraphStream!==lectureStream){
     clearLectureGraph();lectureSource=lectureContext.createMediaStreamSource(lectureStream);lectureGain=lectureContext.createGain()
     lectureSource.connect(lectureGain);lectureGain.connect(lectureContext.destination);lectureGraphStream=lectureStream
    }
    lectureGain.gain.value=lectureMuted?0:1;v.muted=true;lectureNeedsTap=false;return
   }catch{clearLectureGraph()}
  }else clearLectureGraph()
  if(lectureMuted){v.muted=true;return}
  if(lectureNeedsTap&&!retry)return
  if(v.muted||retry){
   v.muted=false;lectureNeedsTap=false
   v.play?.().catch(()=>{if(v!==lectureVideo||lectureGraphStream||lectureMuted)return;lectureNeedsTap=true;v.muted=true;v.play?.().catch(()=>{})})
  }
 }
 function setViewer(mode){
  viewer=mode===true||mode==='full';cleanSeat=mode==='seat';viewerRotated=false
  $('lectureViewer').hidden=!viewer&&!cleanSeat;$('lectureViewer').classList.toggle('seat-view',cleanSeat)
  worldLayer.classList.toggle('viewer',viewer);worldLayer.classList.toggle('viewer-rotated',false)
  $('lectureWaiting').hidden=false;$('lectureViewerSound').hidden=true
  if(viewer||cleanSeat){primeLectureAudio();if(lectureNeedsTap)configureLectureSound(true)}
 }
 function rotateViewer(){if(!viewer)return;viewerRotated=!viewerRotated;worldLayer.classList.toggle('viewer-rotated',viewerRotated);return viewerRotated}
 function viewerSound(available,muted){
  $('lectureViewerSound').hidden=!available||(!viewer&&!(cleanSeat&&muted))
  $('lectureViewerSound').textContent=muted?'🔊':'🔇'
  $('lectureViewerSound').classList.toggle('needs-tap',muted)
 }
 function boardFillStatus(available){
  fillButton.hidden=!available
  fillButton.setAttribute('aria-pressed',String(boardFill))
  $('smartBoardFillLabel').textContent=boardFill?'▣ الحجم الأصلي':'⛶ ملء شاشة العرض'
  worldLayer.classList.toggle('board-fill',available&&boardFill)
 }
 function toggleBoardFill(){
  if(fillButton.hidden)return false
  if(connected()){return send({type:'screen-fit',fill:!boardFill})}
  boardFill=!boardFill;boardFillStatus(true);return true
 }
 function applyProjection(projection,matrix){
  if(viewer){
   worldLayer.hidden=false;worldLayer.classList.toggle('mini',false)
   worldLayer.style.clipPath='none';worldSurface.style.clipPath='none';worldSurface.style.transformOrigin='center';worldSurface.style.transform='none'
   $('lectureWaiting').hidden=true;return
  }
  worldLayer.hidden=false;worldLayer.classList.toggle('mini',!matrix)
  worldLayer.style.clipPath=matrix&&projection.clip?projection.clip:'none'
  worldSurface.style.clipPath=matrix&&projection.surfaceClip?projection.surfaceClip:'none'
  worldSurface.style.transformOrigin=matrix&&projection.origin?projection.origin.map(n=>n+'px').join(' '):'0 0'
  worldSurface.style.transform=matrix?'matrix3d('+matrix.join(',')+')':'none'
 }
 function setLectureStream(stream,local=false){
  if(stream===lectureStream&&lectureLocal===!!local)return
  worldStop();lectureStream=stream||null;lectureLocal=!!local;lectureMuted=!!local;lectureNeedsTap=false
 }
 function frame(camera,w,h,visible){
  const u=current(),id=u?String(u.r.id):null,inRoom=visible&&root.hidden&&!document.hidden&&u
  if(!inRoom){if(worldId||worldPdf||lectureVideo)worldStop();return}
  if(viewer||cleanSeat){$('lectureWaiting').hidden=false;viewerSound(false,true)}
  if(lectureStream&&id==='G02'){
   const projection=u.board?.project?.(camera,w,h),matrix=Array.isArray(projection)?screenMatrix(projection):projection?.matrix
   if(!lectureVideo){
    worldStop();lectureVideo=document.createElement('video');lectureVideo.className='lecture-video';lectureVideo.muted=true;lectureVideo.autoplay=true;lectureVideo.playsInline=true;lectureVideo.srcObject=lectureStream;worldSurface.append(lectureVideo)
    lectureVideo.play?.().catch(()=>{})
   }
   applyProjection(projection,matrix)
   const audio=hasLectureAudio();configureLectureSound()
   boardFillStatus(true);soundButton.hidden=lectureLocal;soundButton.disabled=!audio
   $('smartWorldSoundLabel').textContent=audio?(lectureMuted||lectureNeedsTap?'🔊 صوت المحاضر':'🔇 كتم المحاضر'):'المحاضر لم يشارك صوتاً'
   viewerSound(audio,lectureMuted||lectureNeedsTap);return
  }
  const hereShared=shared&&id===String(shared.room??id)?shared:null
  const localPDF=room===id&&!hereShared?lastPage:null
  const pdfSource=hereShared?.kind==='pdf'?(sharing?lastPage?.canvas:sharedImage):localPDF?localPDF.canvas:null
  if(pdfSource){
   const projection=u.board?.project?.(camera,w,h),matrix=Array.isArray(projection)?screenMatrix(projection):projection?.matrix
   if(!matrix&&!viewer){if(worldPdf){worldLayer.hidden=true}return}
   if(worldId)worldStop()
   if(!worldPdf){worldPdf=document.createElement('canvas');worldPdf.className='world-pdf';worldSurface.replaceChildren();worldSurface.append(worldPdf)}
   const version=pdfSource===lastPage?.canvas?lastPage.version:0
   if(worldPdfSource!==pdfSource||worldPdfVersion!==version){
    worldPdf.width=pdfSource.width;worldPdf.height=pdfSource.height;worldPdf.getContext('2d').drawImage(pdfSource,0,0);worldPdfSource=pdfSource;worldPdfVersion=version
   }
   applyProjection(projection,matrix);boardFillStatus(false);soundButton.hidden=true;return
  }
  const video=hereShared?.kind==='youtube'&&hereShared.videoId!==worldFailedId
  if(!video){if(worldId||worldPdf)worldStop();return}
  const projection=u.board?.project?.(camera,w,h),matrix=Array.isArray(projection)?screenMatrix(projection):projection?.matrix
  if(worldId!==hereShared.videoId)startWorldVideo(hereShared)
  const returning=!worldVisible
  worldVisible=true;applyProjection(projection,matrix)
  boardFillStatus(true);soundButton.hidden=false;worldAudioStatus()
  if(returning||Date.now()-worldSyncAt>1400){worldSyncAt=Date.now();worldSync(returning)}
 }
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden&&(worldId||worldPdf||lectureVideo))worldStop()})
 function worldAudioStatus(){
  const muted=worldMuted||worldNeedsTap
  viewerSound(true,muted)
  $('smartWorldSoundLabel').textContent=muted?'🔊 صوت الشاشة':'🔇 كتم الشاشة'
 }
 function retryWorldAudio(){
  if(!worldVisible||!worldPlayer||!worldNeedsTap||worldMuted||document.hidden||!root.hidden)return
  worldNeedsTap=false
  try{worldPlayer.unMute();worldSync(true);if(shared?.playing)worldPlayer.playVideo()}catch{worldNeedsTap=true}
  worldAudioStatus()
 }
 // Respect browser autoplay rules: retry only on a real interaction in this game.
 function unlockWorldAudio(e){
  if(!e.isTrusted||e.repeat||e.code==='Digit7'||e.code==='Numpad7'||e.target?.closest?.('#smartWorldSound,#lectureViewerSound,input,textarea,select,[contenteditable=true]'))return
  if(worldNeedsTap&&Date.now()-worldAudioRetryAt>1000){worldAudioRetryAt=Date.now();retryWorldAudio()}
 }
 document.addEventListener?.('pointerup',unlockWorldAudio)
 document.addEventListener?.('keydown',unlockWorldAudio)
 function toggleWorldSound(){
  if(lectureVideo&&hasLectureAudio()){
   lectureMuted=!(lectureMuted||lectureNeedsTap);lectureNeedsTap=false
   if(!lectureMuted)primeLectureAudio()
   configureLectureSound(true);viewerSound(true,lectureMuted||lectureNeedsTap);return true
  }
  if(!worldVisible||!worldPlayer)return false
  try{worldMuted=!(worldMuted||worldNeedsTap);worldNeedsTap=false;if(worldMuted)worldPlayer.mute();else{worldPlayer.unMute();worldSync(true);if(shared?.playing)worldPlayer.playVideo()}worldAudioStatus();return true}catch{return false}
 }
 function showRemotePDF(){
  if(!sharedImage||!shared||shared.kind!=='pdf')return
  const img=sharedImage;canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0);canvas.hidden=false;buttons()
 }
 function videoBoard(u){
  const c=document.createElement('canvas');c.width=1000;c.height=360
  const g=c.getContext('2d');g.fillStyle='#10212d';g.fillRect(0,0,1000,360);g.fillStyle='#e64b50';g.fillRect(440,52,120,78)
  g.fillStyle='white';g.font='bold 55px system-ui';g.textAlign='center';g.fillText('▶',500,110)
  g.font='bold 42px system-ui';g.fillText('عرض YouTube مشترك',500,208);g.font='30px system-ui';g.fillStyle='#b9e8e8';g.fillText('اضغط 6 للمشاهدة والاستماع',500,276)
  u?.board?.show(c)
 }
 function clearShared(){
  worldStop(true);boardFill=true;if(sharedBoard)sharedBoard.reset();sharedBoard=null;shared=null;sharedImage=null;sharing=false;clearTimeout(sendTimer);queued=null
  if(!root.hidden&&mode==='youtube')videoStop();buttons()
 }
 function updateClass(u){
  const id=u?String(u.r.id):null
  if(id!==activeClass){clearShared();activeClass=id;if(id&&connected())send({type:'screen-request'})}
 }
 function receive(m){
  if(m.type==='screen-reset'){clearShared();return}
  if(m.type==='screen-denied'){sharing=false;buttons();info(m.message);return}
  const u=current(),id=u?String(u.r.id):null
  if(!u||String(m.room)!==id)return
  if(activeClass!==id){clearShared();activeClass=id}
  if(m.type==='screen-fit'){if(typeof m.fill==='boolean'){boardFill=m.fill;if(!fillButton.hidden)boardFillStatus(true)}return}
  if(m.type==='screen-resend'){if(sharing&&lastPage)publishPDF();return}
  if(m.type!=='screen')return
  if(!m.state){clearShared();if(!root.hidden)info('انتهى العرض المشترك.');return}
  const changedVideo=shared?.videoId!==m.state.videoId||shared?.kind!==m.state.kind
  if(shared?.owner!==m.state.owner||shared?.kind!==m.state.kind)sharedImage=null
  if(m.state.kind!=='youtube')worldStop(true)
  const previousOwner=shared?.owner;shared=m.state;sharedBoard=u.board;serverDelta=(m.serverNow||Date.now())-Date.now()
  sharing=shared.owner===self()
  if(!sharing&&previousOwner===self()){clearTimeout(sendTimer);queued=null}
  if(shared.kind==='pdf'&&shared.image){
   if(!sharing){const state=shared,img=new Image();img.onload=()=>{if(shared!==state||String(current()?.r.id)!==id)return;sharedImage=img;u.board.show(img);if(!root.hidden&&mode==='pdf'){showRemotePDF();info('عرض مباشر من لاعب آخر · الصفحة '+shared.page)}};img.src=shared.image}
  }else if(shared.kind==='youtube'){
   boardFill=shared.fill!==false;if(!fillButton.hidden)boardFillStatus(true)
   if(changedVideo)videoBoard(u)
   if(!sharing&&!root.hidden){if(mode!=='youtube')setMode('youtube');if(videoId!==shared.videoId)startVideo(shared.videoId,shared);else syncPlayer();info('عرض مشترك · اضغط تشغيل الصوت إذا كان المتصفح كاتمه')}
  }
  buttons()
 }
 $('smartShare').onclick=()=>{
  if(isRemote()||!connected())return
  if(mode==='pdf'&&!lastPage||mode==='youtube'&&!videoId)return
  sharing=true;buttons()
  if(mode==='pdf')publishPDF(true);else{
   let seconds=0;try{seconds=Number(player?.getCurrentTime())||0}catch{}
   const id=videoId
   sendMedia({kind:'youtube',videoId:id,seconds,playing:true})
   if(player){try{player.playVideo()}catch{}}
   else startVideo(id,{seconds,playing:true,at:Date.now()+serverDelta})
  }
  info('أنت تعرض الآن لجميع الموجودين في القاعة.')
 }
 $('smartStopShare').onclick=()=>{if(sharing)stopShare();else if(shared)send({type:'screen-stop'});info('أُطفئت الشاشة للجميع.')}
 $('smartSyncAudio').onclick=()=>{if(isRemote())syncPlayer(true);else{try{player?.playVideo()}catch{}if(sharing)hostVideoState()}}
 $('smartPdfTab').onclick=()=>{stopShare();setMode('pdf')}
 $('smartYoutubeTab').onclick=()=>{stopShare();++token;render?.cancel?.();setMode('youtube');info('الصق رابط فيديو تعليمي من YouTube.')}
 $('smartChoose').onchange=e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){info('اختر ملف PDF فقط');return}if(f.size>50*1024*1024){info('حجم الملف أكبر من 50 MB');return}openPDF(f,f.name)}
 $('smartImageChoose').onchange=e=>{const f=e.target.files?.[0];e.target.value='';if(f)openImage(f)}
 $('smartHandout').onclick=()=>openPDF(new URL('./phone-handouts/data-security-AI.pdf',location.href).href,'ملزمة أمنية البيانات')
 $('smartPrev').onclick=()=>{if(doc&&page>1&&!isRemote()){page--;buttons();drawPage()}}
 $('smartNext').onclick=()=>{if(doc&&page<doc.numPages&&!isRemote()){page++;buttons();drawPage()}}
 $('smartRestore').onclick=()=>{if(isRemote())return;stopShare();cleanup();videoStop();board?.reset();info('رجعت المحاضرة الأصلية.')}
 $('smartVideoForm').onsubmit=e=>{
  e.preventDefault()
  const id=youtubeId($('smartURL').value);if(!id){info('هذا مو رابط فيديو YouTube صالح.');return}
  const start={kind:'youtube',videoId:id,seconds:0,playing:true,at:Date.now()+serverDelta}
  sharing=connected()&&!!current()
  startVideo(id,start)
  if(sharing){sendMedia({kind:'youtube',videoId:id,seconds:0,playing:true,takeover:true});info('الفيديو يظهر للجميع على شاشة القاعة. إغلاق النافذة لا يوقف العرض.')}
  else info('تشغيل فردي. اتصل بالأونلاين للمشاركة.')
  buttons()
 }
 $('smartSearchForm').onsubmit=e=>{e.preventDefault();const q=$('smartSearch').value.trim();if(q)window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(q),'_blank','noopener,noreferrer')}
 function open(nextBoard,name,id){
  id=String(id);if(room!==id){cleanup();videoStop();board=nextBoard;room=id;setMode('pdf');info('اختر صورة أو PDF أو فيديو YouTube.')}
  else board=nextBoard
  if(shared?.kind==='youtube'){setMode('youtube');startVideo(shared.videoId,shared)}
  else if(isRemote()){setMode('pdf');showRemotePDF()}
  else setMode(mode)
  $('smartTitle').textContent='شاشة القاعة · '+name;buttons()
 }
 return {open,close(){if(sharing&&mode==='youtube'&&player)hostVideoState();videoStop()},receive,updateClass,frame,setLectureStream,setViewer,rotateViewer,primeLectureAudio,releaseLectureAudio,hideWorld(){worldStop()},toggleWorldSound,toggleBoardFill,get hasShared(){return !!shared},get hasPresentation(){const u=current(),id=u?String(u.r.id):null;return !!id&&((id==='G02'&&!!lectureStream)||!!(shared&&String(shared.room??id)===id)||!!(room===id&&lastPage?.canvas))},get active(){return !root.hidden}}
}
