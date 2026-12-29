import {fileStore,makeEntry} from './phoneStore.js'
const $=id=>document.getElementById(id)
export const pianoTracks=Object.freeze([{id:'garden',name:'حديقة الجامعة',detail:'مقطوعة بيانو أصلية · Rody',duration:25.668},{id:'evening',name:'هدوء المساء',detail:'مقطوعة بيانو أصلية · Rody',duration:25.668}]);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function clockTime(s){if(!Number.isFinite(s))return '—:—';s=Math.floor(Math.max(0,s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
// A private, same-site manifest may list files supplied by the user. Public deployments ship an empty manifest.
export function cleanTracks(data){return (Array.isArray(data?.tracks)?data.tracks:[]).filter(t=>typeof t.id==='string'&&/^[a-z0-9_-]+$/i.test(t.id)&&typeof t.name==='string'&&typeof t.file==='string'&&/^[a-z0-9_-]+\.(mp3|m4a|wav|ogg)$/i.test(t.file)&&!pianoTracks.some(p=>p.id===t.id)).map(t=>({id:'private-'+t.id,name:t.name.slice(0,90),file:t.file,duration:Number.isFinite(+t.duration)?+t.duration:0,detail:'مقطوعة من ملفاتك'}))}
export function createPianoPlaylist({sound,show,close,onSelected,onStop,notice}){
 const db=fileStore(),list=$('pianoTracks'),status=$('pianoStatus'),file=$('pianoUpload');let files=[],extras=[],busy=false,current='garden',loadedManifest=false;
 async function refresh(){try{files=(await db.list()).filter(x=>x.kind==='piano-track')}catch{files=[]}
  if(!loadedManifest){loadedManifest=true;try{const res=await fetch('./rody-tracks/manifest.json',{cache:'no-store'});if(res.ok)extras=cleanTracks(await res.json())}catch{extras=[]}}
  const tracks=[...extras,...pianoTracks,...files.map(x=>({id:x.id,name:x.name,detail:'ملف صوت محلي · يبقى بجهازك',duration:x.duration}))];list.innerHTML=tracks.map(t=>`<button class="piano-track ${current===t.id?'selected':''}" data-track="${escape(t.id)}"><i>♫</i><span><b>${escape(t.name)}</b><small>${escape(t.detail)}</small></span><span class="piano-tail"><strong>${current===t.id?'✓':'▶'}</strong><small class="duration">${clockTime(t.duration)}</small></span></button>`).join('')}
 function open(){status.textContent='اختر مقطوعة ورودي يبدأ يعزفها';show('pianoPanel');refresh()}
 async function select(id){if(busy)return;const track=pianoTracks.find(t=>t.id===id),extra=extras.find(t=>t.id===id),stored=files.find(x=>x.id===id);if(!track&&!stored&&!extra)return;busy=true;status.textContent='جاري تجهيز الصوت…';try{sound.resume();let source=track?id:stored?.blob;if(extra){const res=await fetch('./rody-tracks/'+extra.file);if(!res.ok)throw Error('Missing recording');source=await res.blob()}const loaded=await sound.setPerformance(source);if(!loaded)throw Error('Audio unavailable');current=id;await refresh();close();const label=track?.name||extra?.name||stored.name;onSelected(label);notice('رودي يعزف: '+label);}catch{status.textContent='ما گدرت أشغّل الملف. جرّب MP3 أو WAV.'}finally{busy=false}}
 list.onclick=e=>{const b=e.target.closest('[data-track]');if(b)select(b.dataset.track)};
 $('pianoStop').onclick=()=>{if(busy)return;close();onStop?.()};
 file.onchange=async()=>{status.textContent='جاري إضافة الملفات…';let n=0;try{for(const f of file.files){if(f.size>50*1024*1024)continue;if(!f.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name))continue;const entry=makeEntry(f,f.name.replace(/\.(mp3|wav|ogg|m4a|aac|flac)$/i,''),'piano-track');await db.put(entry);n++}file.value='';await refresh();status.textContent=n?'تمت إضافة '+n+' مقطوعة. اختارها حتى تبدأ.':'اختر ملفات صوتية أقل من 50 MB.'}catch{status.textContent='تعذر حفظ الملفات محلياً.'}};
 return {open,refresh,select};
}
