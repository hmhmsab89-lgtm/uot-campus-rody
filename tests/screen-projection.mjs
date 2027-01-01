import assert from 'node:assert/strict'
import {screenMatrix} from '../src/screenProjection.js'
for(const corners of [[{x:100,y:100},{x:500,y:100},{x:500,y:240},{x:100,y:240}],[{x:120,y:150},{x:610,y:100},{x:560,y:330},{x:170,y:290}]]){
 const m=screenMatrix(corners);assert(m?.length===16)
 const p=(x,y)=>{const z=m[3]*x+m[7]*y+m[15];return {x:(m[0]*x+m[4]*y+m[12])/z,y:(m[1]*x+m[5]*y+m[13])/z}}
 for(const [i,[x,y]] of [[0,[0,0]],[1,[960,0]],[2,[960,339]],[3,[0,339]]]){const a=p(x,y);assert(Math.hypot(a.x-corners[i].x,a.y-corners[i].y)<1e-6)}
}
assert.equal(screenMatrix(Array.from({length:4},()=>({x:0,y:0}))),null)
console.log('PASS: exact four-corner perspective mapping for virtual screen and degenerate guard')
import * as T from 'three'
import {projectClippedScreen} from '../src/screenProjection.js'
const W=800,H=500,canvasW=960,canvasH=339
const camera=new T.PerspectiveCamera(62,W/H,.04,220)
function testView(x,z,lookX){
 camera.position.set(x,0,z);camera.lookAt(lookX,0,0);camera.updateMatrixWorld(true)
 const mat=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const verts=[[-2.65,.935],[2.65,.935],[2.65,-.935],[-2.65,-.935]].map(([x,y])=>new T.Vector4(x,y,0,1).applyMatrix4(mat))
 return {verts,result:projectClippedScreen(verts,W,H)}
}
function checkProjection(v,result){
 const [ox,oy]=result.origin,m=result.matrix
 // Apply CSS transform-origin translations and compare each valid sample to the exact camera projection.
 for(const [u,t] of [[.2,.2],[.5,.5],[.7,.8]]){
  const q=v[0].clone().addScaledVector(v[1].clone().sub(v[0]),u).addScaledVector(v[3].clone().sub(v[0]),t)
  if(q.w<=.01)continue
  const x=u*canvasW-ox,y=t*canvasH-oy,denom=m[3]*x+m[7]*y+m[15]
  const px=(m[0]*x+m[4]*y+m[12])/denom+ox,py=(m[1]*x+m[5]*y+m[13])/denom+oy
  assert(Math.abs(px-(q.x/q.w+1)*W/2)<1e-6&&Math.abs(py-(1-q.y/q.w)*H/2)<1e-6)
 }
 assert(result.clip.startsWith('polygon(')&&result.surfaceClip.startsWith('polygon('))
 assert(result.points.every(p=>p.x>=-.001&&p.x<=W+.001&&p.y>=-.001&&p.y<=H+.001))
}
let front=testView(0,5,0);assert(front.result);checkProjection(front.verts,front.result)
let found=false
for(const x of [1,2,3,4])for(const z of [.3,.5,1])for(const direction of [-1,0,1,2]){
 const view=testView(x,z,direction)
 if(view.verts.some(v=>v.w<0)&&view.result){found=true;checkProjection(view.verts,view.result)}
}
assert(found,'partly visible screen with a corner behind camera must stay projected')
const away=testView(0,4,100);assert.equal(away.result,null)
console.log('PASS: partially visible angled screen clipped to board, including behind-camera corner; offscreen fallback')
