// Browser-local game data only. No real social-media account or API is used.
export function loadPhoneState(storage){try{const s=JSON.parse(storage.getItem('uot.phone.v1')||'{}');return {notes:typeof s.notes==='string'?s.notes:'',messages:s.messages||{},posts:Array.isArray(s.posts)?s.posts:[]}}catch{return {notes:'',messages:{},posts:[]}}}
export function savePhoneState(storage,state){try{storage.setItem('uot.phone.v1',JSON.stringify(state));return true}catch{return false}}
export function fileStore(idb=globalThis.indexedDB){
 const mem=new Map();let pending;
 function db(){if(!idb)return Promise.resolve(null);return pending||=(new Promise(resolve=>{try{const req=idb.open('uot-phone-files',1);req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null)}catch{resolve(null)}}))}
 async function run(mode,action){const d=await db();if(!d)return null;return new Promise((resolve,reject)=>{const tx=d.transaction('items',mode);let result;const req=action(tx.objectStore('items'));req.onsuccess=()=>result=req.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
 return {async list(){return (await run('readonly',s=>s.getAll())??[...mem.values()]).sort((a,b)=>b.time-a.time)},async put(entry){if(!await db()){mem.set(entry.id,entry);return false}await run('readwrite',s=>s.put(entry));return true},async remove(id){if(!await db()){mem.delete(id);return}await run('readwrite',s=>s.delete(id))}}
}
export function makeEntry(blob,name,kind='file',now=Date.now()){return {id:globalThis.crypto?.randomUUID?.()||`${now}-${Math.random().toString(36).slice(2)}`,name,kind,time:now,blob}}
export function clampPage(n,total=93){return Math.max(1,Math.min(total,Number.isFinite(+n)?Math.trunc(+n):1))}
