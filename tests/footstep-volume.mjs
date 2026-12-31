import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
assert.match(html,/id="footstepVolume" type="range" min="0" max="100" value="25"/)
const code=main.slice(main.indexOf("const optionsKey="),main.indexOf("function openLocationMarker"))
const nodes=new Map(),volumes=[],memory=new Map()
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{value:id==='footstepVolume'?'25':'100',checked:false,hidden:false,nextElementSibling:{value:''},classList:{toggle(){}}});return nodes.get(id)}}
const $=id=>document.getElementById(id)
const saved=Function('$','sound','localStorage','clamp',`let quality='auto',muted=false,headBob=true,horizontalGain=1,verticalGain=1,verticalFov=65; ${code};return {readOptions,saveOptions,get muted(){return muted}}`)($,{setFootstepVolume(v){volumes.push(v)}},{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},(n,a,b)=>Math.max(a,Math.min(b,n)))
saved.readOptions();assert.equal(volumes.at(-1),.25);assert.equal(saved.muted,false)
$('footstepVolume').value='0';$('footstepVolume').oninput();assert.equal(volumes.at(-1),0);assert.equal($('footstepVolume').nextElementSibling.value,'0%');assert.equal(saved.muted,false)
$('footstepVolume').value='25';saved.readOptions();assert.equal(volumes.at(-1),0);assert.equal($('footstepVolume').value,0);assert.equal(saved.muted,false)
$('footstepVolume').value='55';$('footstepVolume').oninput();assert.equal(volumes.at(-1),.55)
console.log('PASS: footstep slider default 25%, adjustable, persistent, zero does not mute environment')
