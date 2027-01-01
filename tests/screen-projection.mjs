import assert from 'node:assert/strict'
import {screenMatrix} from '../src/screenProjection.js'
for(const corners of [[{x:100,y:100},{x:500,y:100},{x:500,y:240},{x:100,y:240}],[{x:120,y:150},{x:610,y:100},{x:560,y:330},{x:170,y:290}]]){
 const m=screenMatrix(corners);assert(m?.length===16)
 const p=(x,y)=>{const z=m[3]*x+m[7]*y+m[15];return {x:(m[0]*x+m[4]*y+m[12])/z,y:(m[1]*x+m[5]*y+m[13])/z}}
 for(const [i,[x,y]] of [[0,[0,0]],[1,[960,0]],[2,[960,339]],[3,[0,339]]]){const a=p(x,y);assert(Math.hypot(a.x-corners[i].x,a.y-corners[i].y)<1e-6)}
}
assert.equal(screenMatrix(Array.from({length:4},()=>({x:0,y:0}))),null)
console.log('PASS: exact four-corner perspective mapping for virtual screen and degenerate guard')
