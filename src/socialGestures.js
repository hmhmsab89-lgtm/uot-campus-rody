import * as T from 'three'
import {EMOTE_DURATION} from '../multiplayer/social-rules.mjs'
// Tiny original first-person hand rig. Other players see the full skeletal
// avatar motion; the performer also sees their own hands in first person.
export function createFirstPersonGestures(camera){
 const root=new T.Group(),skin=new T.MeshStandardMaterial({color:0xc59672,roughness:.83,depthTest:false}),sleeve=new T.MeshStandardMaterial({color:0x36535d,roughness:.9,depthTest:false})
 camera.add(root);root.visible=false
 function makeHand(side){
  const g=new T.Group();root.add(g)
  const mesh=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.renderOrder=100;g.add(m);return m}
  const arm=mesh(new T.CapsuleGeometry(.041,.18,3,7),sleeve,0,-.12,0)
  const palm=mesh(new T.SphereGeometry(1,10,7),skin,0,.02,0);palm.scale.set(.045,.06,.022)
  for(let i=0;i<4;i++){const f=mesh(new T.CapsuleGeometry(.010,.043-(i===3?.012:0),2,6),skin,(i-1.5)*.019,.079,0);f.rotation.z=(i-1.5)*-.11}
  const thumb=mesh(new T.CapsuleGeometry(.012,.034,2,6),skin,-side*.045,.021,.006);thumb.rotation.z=side*.65
  return g
 }
 const left=makeHand(-1),right=makeHand(1);let kind='',start=0
 function play(value){kind=value;start=performance.now();root.visible=true}
 function frame(now){
  const t=(now-start)/EMOTE_DURATION
  if(!kind||t>=1){root.visible=false;kind='';return}
  const blend=Math.min(1,t*6,(1-t)*6)
  const bottom=-.62+.31*blend
  if(kind==='wave'){
   left.visible=false;right.visible=true
   right.position.set(.18+.045*Math.sin(t*Math.PI*8),bottom,-.64)
   right.rotation.set(.18,.05,.23*Math.sin(t*Math.PI*10)*blend)
  }else{
   left.visible=right.visible=true
   const gap=.045+.13*(.5+.5*Math.cos(t*Math.PI*14))
   left.position.set(-gap,bottom-.035,-.65);right.position.set(gap,bottom-.035,-.65)
   left.rotation.set(.35,Math.PI/2,-.13);right.rotation.set(.35,-Math.PI/2,.13)
  }
 }
 return {play,frame,clear(){kind='';root.visible=false}}
}
