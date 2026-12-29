import {fileStore,makeEntry} from './phoneStore.js'
const $=id=>document.getElementById(id)
export const pianoTracks=Object.freeze([{id:'garden',name:'حديقة الجامعة',detail:'مقطوعة بيانو أصلية · Rody'},{id:'evening',name:'هدوء المساء',detail:'مقطوعة بيانو أصلية · Rody'}]);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createPianoPlaylist({sound,show,close,onSelected,notice}){
 const db=fileStore(),pane=$('pianoPanel'),list=$('pianoTracks'),status=$('pianoStatus'),file=$('pianoUpload');let files=[],busy=false,current='garden';
 async function refresh(){try{files=(await db.list()).filter(x=>x.kind==='piano-track')}catch{files=[]}list.innerHTML=[...pianoTracks,...files.map(x=>({id:x.id,name:x.name,detail:'ملف صوت محلي · يبقى بجهازك'}))].map(t=>`<button class="piano-track ${current===t.id?'selected':''}" data-track="${escape(t.id)}"><i>♫</i><span><b>${escape(t.name)}</b><small>${escape(t.detail)}</small></span><strong>${current===t.id?'✓':'▶'}</strong></button>`).join('')}
 function open(){status.textContent='اختر مقطوعة ورودي يبدأ يعزفها';show('pianoPanel');refresh()}
 async function select(id){if(busy)return;const track=pianoTracks.find(t=>t.id===id),stored=files.find(x=>x.id===id);if(!track&&!stored)return;busy=true;status.textContent='جاري تجهيز الصوت…';try{sound.resume();const loaded=await sound.setPerformance(track?id:stored.blob);if(!loaded)throw Error('Audio unavailable');current=id;await refresh();close();onSelected(track?.name||stored.name);notice('رودي يعزف: '+(track?.name||stored.name));}catch{status.textContent='ما گدرت أشغّل الملف. جرّب MP3 أو WAV.'}finally{busy=false}}
 list.onclick=e=>{const b=e.target.closest('[data-track]');if(b)select(b.dataset.track)};
 file.onchange=async()=>{status.textContent='جاري إضافة الملفات…';let n=0;try{for(const f of file.files){if(f.size>50*1024*1024)continue;if(!f.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name))continue;await db.put(makeEntry(f,f.name,'piano-track'));n++}file.value='';await refresh();status.textContent=n?'تمت إضافة '+n+' مقطوعة. اختارها حتى تبدأ.':'اختر ملفات صوتية أقل من 50 MB.'}catch{status.textContent='تعذر حفظ الملفات محلياً.'}};
 return {open,refresh,select};
}
