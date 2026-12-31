import {rody,yousef} from '../src/layout.js'
// All positions are virtual game coordinates, never GPS.
export const SOCIAL_RANGE=4.2
export const EMOTE_DURATION=2400
export function nearVirtual(a,b,range=SOCIAL_RANGE){
 if(!a||!b||a.zone!==b.zone)return false
 return ['x','y','z'].every(k=>Number.isFinite(a[k])&&Number.isFinite(b[k]))&&Math.abs(a.y-b.y)<=1.8&&Math.hypot(a.x-b.x,a.z-b.z)<=range
}
export function validEmote(kind){return kind==='wave'||kind==='clap'}

export function nearVirtualMusician(pos){return !!pos&&pos.zone===-1&&[rody,yousef].some(p=>nearVirtual(pos,{x:p.x,y:0,z:p.z,zone:-1}))}
