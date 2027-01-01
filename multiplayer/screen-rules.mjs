import {roomAt,levels} from '../src/floors.js'
// These are virtual classroom identifiers, not GPS or physical access data.
export const MAX_SCREEN_PACKET=380000
export function classroomKey(pos){
 if(!pos||!Number.isInteger(pos.zone)||pos.zone<0||pos.zone>=levels.length)return null
 const r=roomAt(pos,pos.zone)
 return r&&!r.office&&Math.abs(pos.z-r.z)<=5.1?String(r.id):null
}
export function screenPayload(m){
 if(m.kind==='youtube'&&typeof m.videoId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(m.videoId)&&Number.isFinite(m.seconds)&&m.seconds>=0&&m.seconds<=86400&&typeof m.playing==='boolean')
  return {kind:'youtube',videoId:m.videoId,seconds:Math.round(m.seconds*100)/100,playing:m.playing}
 if(m.kind==='pdf'&&Number.isInteger(m.page)&&Number.isInteger(m.total)&&m.page>=1&&m.total>=m.page&&m.total<=10000&&typeof m.image==='string'&&m.image.length<=360000&&/^(?:data:image\/jpeg;base64,\/9j\/|data:image\/png;base64,iVBORw0KGgo|data:image\/webp;base64,UklGR)[A-Za-z0-9+/]+={0,2}$/.test(m.image))
  return {kind:'pdf',page:m.page,total:m.total,image:m.image}
 return null
}
export function videoSeconds(state,now=Date.now()){return Math.max(0,(state?.seconds||0)+(state?.playing?Math.max(0,now-(state.at||now))/1000:0))}
