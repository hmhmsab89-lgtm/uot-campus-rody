import {lessons,rise} from '../src/floors.js'
import {classroomKey} from './screen-rules.mjs'
// Fictional furniture arrangement for the social classroom. No real-world
// occupancy, lock or security geometry is modeled.
export const LOUNGE_ID='G02'
export const LECTURER='lecturer'
const room=lessons.find(r=>r.id===LOUNGE_ID)
export const loungeChairs=Object.freeze([
 ...[-1.55,.05,1.65].flatMap((z,row)=>[-2.25,-1.1,1.1,2.25].map((x,col)=>Object.freeze({id:'chair-'+(row*4+col),x,z,yaw:0,role:'student'}))),
 Object.freeze({id:LECTURER,x:-3.27,z:-4.20,yaw:Math.PI,role:'lecturer'})
])
export const loungeRoom=room
export function loungeChair(id){return loungeChairs.find(c=>c.id===id)||null}
export function chairPosition(id){const c=loungeChair(id);return c?{x:room.x+c.x,y:room.floor*rise,z:room.z+c.z,yaw:c.yaw,zone:room.floor}:null}
export function nearLoungeChair(pos,id,range=1.75){
 const target=chairPosition(id);return !!target&&classroomKey(pos)===LOUNGE_ID&&Math.hypot(pos.x-target.x,pos.z-target.z)<=range
}
export function nearestLoungeChair(pos,occupied=new Set()){
 let best=null,dist=1.45
 if(classroomKey(pos)!==LOUNGE_ID)return null
 for(const c of loungeChairs){if(occupied.has(c.id))continue;const p=chairPosition(c.id),d=Math.hypot(pos.x-p.x,pos.z-p.z);if(d<dist){dist=d;best=c}}
 return best
}
// This is solely a cosmetic door prop toggle. The passage and its collisions are unchanged.
export function nearLoungeDoor(pos){
 return !!pos&&pos.zone===room.floor&&Math.hypot(pos.x-room.x,pos.z-(room.z+5))<1.8
}
