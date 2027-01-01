// Only enter native fullscreen from the viewer's explicit button/key gesture.
// Do not exit a fullscreen session that was already active before the viewer.
export function createPresentationFullscreen(doc,onExit=()=>{}){
 let owned=false,generation=0
 doc.addEventListener('fullscreenchange',()=>{
  if(owned&&!doc.fullscreenElement){owned=false;++generation;onExit()}
 })
 async function enter(){
  if(doc.fullscreenElement||!doc.documentElement.requestFullscreen)return
  const attempt=++generation
  try{
   await doc.documentElement.requestFullscreen()
   if(attempt!==generation){if(doc.fullscreenElement===doc.documentElement)await doc.exitFullscreen?.();return}
   owned=doc.fullscreenElement===doc.documentElement
  }catch{/* Full-window CSS viewer remains usable when native fullscreen is blocked. */}
 }
 function exit(){
  ++generation
  if(!owned)return
  owned=false
  if(doc.fullscreenElement===doc.documentElement){try{doc.exitFullscreen?.().catch(()=>{})}catch{}}
 }
 return {enter,exit}
}
