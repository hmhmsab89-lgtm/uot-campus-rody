import './smartScreen.css'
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
export function createSmartScreen(){
 const root=$('smartScreen'),canvas=$('smartPdfCanvas'),frameArea=$('smartVideo'),status=$('smartStatus')
 let board=null,room=null,doc=null,task=null,render=null,page=1,token=0,mode='pdf',nativeURL='',objectURL=''
 const info=text=>status.textContent=text
 function videoStop(){frameArea.replaceChildren();$('smartYoutubeLink').hidden=true}
 function setMode(next){mode=next;$('smartPdf').hidden=next!=='pdf';$('smartYoutube').hidden=next!=='youtube';$('smartPdfTab').setAttribute('aria-pressed',String(next==='pdf'));$('smartYoutubeTab').setAttribute('aria-pressed',String(next==='youtube'));if(next!=='youtube')videoStop()}
 function buttons(){const busy=!doc;$('smartPrev').disabled=busy||page<=1;$('smartNext').disabled=busy||page>=doc.numPages;$('smartPage').textContent=doc?page+' / '+doc.numPages:'—'}
 function cleanup(){
  ++token;render?.cancel?.();render=null;task?.destroy?.().catch(()=>{});task=null;doc=null;page=1;canvas.hidden=true;buttons()
  if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';nativeURL='';$('smartNative').hidden=true
 }
 function showNative(url){nativeURL=url;const a=$('smartNative');a.href=nativeURL;a.hidden=false}
 async function drawPage(){
  if(!doc)return
  const seq=++token,selected=page,activeDoc=doc,activeBoard=board
  render?.cancel?.()
  info('جاري عرض الصفحة…')
  try{
   const p=await activeDoc.getPage(selected)
   if(seq!==token||doc!==activeDoc)return
   const size=p.getViewport({scale:1})
   const vp=p.getViewport({scale:Math.min(2,1300/Math.max(size.width,size.height))})
   // Render off-screen to avoid concurrent PDF render tasks sharing a canvas.
   const temp=document.createElement('canvas');temp.width=Math.ceil(vp.width);temp.height=Math.ceil(vp.height)
   const r=p.render({canvasContext:temp.getContext('2d'),viewport:vp,background:'#fff'});render=r
   await r.promise
   if(seq!==token||activeDoc!==doc)return
   canvas.width=temp.width;canvas.height=temp.height;canvas.getContext('2d').drawImage(temp,0,0);canvas.hidden=false
   activeBoard?.show(temp);buttons();info('الصفحة '+selected+' من '+activeDoc.numPages+' · معروضة على شاشة القاعة')
  }catch(e){if(seq===token&&e?.name!=='RenderingCancelledException')info('تعذّر عرض الصفحة. افتح الملف بالعارض الخارجي.')}
 }
 async function openPDF(source,name){
  cleanup();setMode('pdf');info('جاري فتح '+name+'…');const seq=token
  if(source instanceof File){objectURL=URL.createObjectURL(source);showNative(objectURL)}else showNative(source)
  try{
   const lib=await loadPDF();if(seq!==token)return
   const data=source instanceof File?{data:new Uint8Array(await source.arrayBuffer())}:{url:source}
   if(seq!==token)return
   task=lib.getDocument({...data,isEvalSupported:false,useSystemFonts:true,disableFontFace:false,enableXfa:false})
   task.onPassword=()=>{if(seq===token)info('الملف محمي بكلمة مرور. افتحه بالعارض الخارجي.');task?.destroy?.().catch(()=>{})}
   const loaded=await task.promise
   if(seq!==token){loaded.destroy?.().catch(()=>{});return}
   doc=loaded;page=1;buttons();await drawPage()
  }catch(e){if(seq===token){doc=null;buttons();info('تعذّر فتح الملف داخل الشاشة، جرّب العارض الخارجي.')}}
 }
 $('smartPdfTab').onclick=()=>setMode('pdf')
 $('smartYoutubeTab').onclick=()=>{setMode('youtube');info('الصق رابط فيديو تعليمي من YouTube.')}
 $('smartChoose').onchange=e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){info('اختر ملف PDF فقط');return}if(f.size>50*1024*1024){info('حجم الملف أكبر من 50 MB');return}openPDF(f,f.name)}
 $('smartHandout').onclick=()=>openPDF(new URL('./phone-handouts/data-security-AI.pdf',location.href).href,'ملزمة أمنية البيانات')
 $('smartPrev').onclick=()=>{if(doc&&page>1){page--;buttons();drawPage()}}
 $('smartNext').onclick=()=>{if(doc&&page<doc.numPages){page++;buttons();drawPage()}}
 $('smartRestore').onclick=()=>{cleanup();videoStop();board?.reset();info('رجعت المحاضرة الأصلية.')}
 $('smartVideoForm').onsubmit=e=>{e.preventDefault();const id=youtubeId($('smartURL').value);if(!id){info('هذا مو رابط فيديو YouTube صالح.');return}videoStop()
  const frame=document.createElement('iframe');frame.title='YouTube player';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true
  frame.src=youtubeEmbed(id);frameArea.append(frame)
  const link=$('smartYoutubeLink');link.href='https://www.youtube.com/watch?v='+id;link.hidden=false
  info('شغّل الفيديو من المشغّل. إذا رفض YouTube العرض داخل اللعبة، افتحه بالزر الخارجي.')
 }
 $('smartSearchForm').onsubmit=e=>{e.preventDefault();const q=$('smartSearch').value.trim();if(q)window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(q),'_blank','noopener,noreferrer')}
 function open(nextBoard,name,id){
  if(room!==id){cleanup();videoStop();board=nextBoard;room=id;setMode('pdf');info('اختر ملف PDF أو فيديو YouTube. الملفات تبقى على جهازك.')}
  else{board=nextBoard;setMode(mode)}
  $('smartTitle').textContent='شاشة القاعة · '+name
 }
 return {open,close(){videoStop()},get active(){return !root.hidden}}
}
