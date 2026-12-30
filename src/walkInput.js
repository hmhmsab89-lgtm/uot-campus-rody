// Pure walking-input state. A look pointer is independent from the joystick.
export function createLookDrag(){
 let active=null;
 return {get id(){return active?.id??null},begin(id,x,y,{replace=false}={}){if(active&&active.id!==id&&!replace)return false;if(!Number.isFinite(x)||!Number.isFinite(y))return false;active={id,x,y};return true},move(id,x,y){if(active?.id!==id||!Number.isFinite(x)||!Number.isFinite(y))return null;const dx=x-active.x,dy=y-active.y;active.x=x;active.y=y;return {dx,dy}},end(id){if(active?.id===id){active=null;return true}return false},clear(){const id=active?.id??null;active=null;return id}};
}
export function pauseAfterUnlock({hadLock,active,dialog,touch,arcade,now,ignoreUntil}){return !!(hadLock&&active&&!dialog&&!touch&&!arcade&&now>=ignoreUntil)}
export function safeCapture(el,id){try{el.setPointerCapture?.(id);return true}catch{return false}}
export function safeRelease(el,id){if(id==null)return;try{if(el.hasPointerCapture?.(id))el.releasePointerCapture(id)}catch{}}
