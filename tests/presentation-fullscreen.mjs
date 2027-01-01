import assert from 'node:assert/strict'
import {createPresentationFullscreen} from '../src/presentationFullscreen.js'
let events={},requests=0,exits=0,closed=0
const doc={fullscreenElement:null,addEventListener(k,f){events[k]=f},documentElement:{async requestFullscreen(){requests++;doc.fullscreenElement=this;events.fullscreenchange()}},async exitFullscreen(){exits++;this.fullscreenElement=null;events.fullscreenchange()}}
const viewer=createPresentationFullscreen(doc,()=>closed++)
await viewer.enter();assert.equal(doc.fullscreenElement,doc.documentElement);assert.equal(requests,1)
viewer.exit();assert.equal(exits,1);assert.equal(closed,0)
await viewer.enter();await doc.exitFullscreen();assert.equal(closed,1,'Esc leaves viewer')
doc.fullscreenElement=doc.documentElement;await viewer.enter();viewer.exit();assert.equal(exits,2,'preserve existing native fullscreen')
doc.fullscreenElement=null;doc.documentElement.requestFullscreen=async()=>{throw Error('not supported')};await viewer.enter();viewer.exit();assert.equal(exits,2)
console.log('PASS: native fullscreen, Escape returns to game, existing fullscreen preserved, unsupported browser fallback')
