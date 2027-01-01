import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const nodes=new Map(),events=new Map(),calls=[],canvasContext={fillRect(){},drawImage(){},fillText(){}}
function element(){return {hidden:false,disabled:false,children:[],style:{},classList:{values:new Set(),toggle(k,v){if(v)this.values.add(k);else this.values.delete(k)},remove(k){this.values.delete(k)},contains(k){return this.values.has(k)}},value:'',textContent:'',isConnected:true,width:100,height:100,setAttribute(){},append(v){this.children.push(v)},replaceChildren(){this.children=[]},getContext(){return canvasContext},toDataURL(type){return 'data:'+type+';base64,iVBORw0KGgoAAA=='}}}
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element,addEventListener(k,f){events.set(k,f)}}
globalThis.location={href:'https://example.test/game/',origin:'https://example.test'}
class MockImage {constructor(){this.width=200;this.height=100}set src(v){this.value=v;this.onload?.()}}
globalThis.Image=MockImage
class MockYT{static instances=[];constructor(frame,o){this.frame=frame;this.events=o.events;this.t=15;this.state=1;MockYT.instances.push(this)}destroy(){this.dead=true}getCurrentTime(){return this.t}getPlayerState(){return this.state}seekTo(t){this.t=t}playVideo(){this.state=1}pauseVideo(){this.state=2}mute(){this.muted=true}unMute(){this.muted=false}}
globalThis.window={YT:{Player:MockYT}}
const src=readFileSync(new URL('../src/smartScreen.js',import.meta.url),'utf8').replace("import './smartScreen.css'","").replace("from './screenProjection.js'","from '"+new URL('../src/screenProjection.js',import.meta.url).href+"'").replace("from './pdfView.js'","from '"+new URL('../src/pdfView.js',import.meta.url).href+"'")
const {createSmartScreen}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const root=document.getElementById('smartScreen'),board={shown:0,show(){this.shown++},reset(){this.shown=0},project(){return [{x:100,y:100},{x:500,y:100},{x:500,y:240},{x:100,y:240}]}},unit={r:{id:'test',name:'Test'},board}
const s=createSmartScreen({send:m=>(calls.push(m),true),self:()=> 'me',connected:()=>true,current:()=>unit})
root.hidden=true;s.updateClass(unit)
s.receive({type:'screen',room:'test',state:{kind:'pdf',owner:'other',room:'test',page:2,total:5,image:'data:image/jpeg;base64,/9j/AAAA'}})
assert(s.hasShared&&s.hasPresentation);assert.equal(board.shown,1)
s.frame({},800,500,true)
assert.equal(document.getElementById('worldVideoLayer').hidden,false)
assert.equal(document.getElementById('worldVideoSurface').children[0].className,'world-pdf')
assert.equal(document.getElementById('smartWorldSound').hidden,true)
s.setViewer(true);board.project=()=>null
s.frame({},800,500,true);assert(document.getElementById('worldVideoLayer').classList.contains('viewer'));assert.equal(document.getElementById('lectureWaiting').hidden,true)
assert(s.rotateViewer());assert(document.getElementById('worldVideoLayer').classList.contains('viewer-rotated'))
s.setViewer(false);assert(!document.getElementById('worldVideoLayer').classList.contains('viewer'));assert(document.getElementById('lectureViewer').hidden)
board.project=()=>[{x:100,y:100},{x:500,y:100},{x:500,y:240},{x:100,y:240}]
s.hideWorld()
root.hidden=false;s.open(board,'Test','test')
assert.equal(document.getElementById('smartPage').textContent,'2 / 5');assert.equal(document.getElementById('smartNext').disabled,true)
s.receive({type:'screen',room:'wrong',state:null});assert(s.hasShared)
s.receive({type:'screen',room:'test',state:{kind:'youtube',videoId:'AbCdEf12345',owner:'other',playing:true,seconds:40,at:Date.now()},serverNow:Date.now()})
assert(document.getElementById('smartVideo').children[0].src.includes('start=40'));assert(s.hasShared);assert.equal(document.getElementById('smartStopShare').hidden,false);assert.equal(document.getElementById('smartVideoForm').hidden,false)
await Promise.resolve();await Promise.resolve()
s.receive({type:'screen',room:'test',state:null});assert.equal(s.hasShared,false);assert.equal(s.hasPresentation,false);assert.equal(document.getElementById('smartVideo').children.length,0)
document.getElementById('smartYoutubeTab').onclick();document.getElementById('smartURL').value='https://youtu.be/AbCdEf12345'
document.getElementById('smartVideoForm').onsubmit({preventDefault(){}})
await Promise.resolve();await Promise.resolve()
assert(calls.some(m=>m.type==='screen-share'&&m.kind==='youtube'&&m.videoId==='AbCdEf12345'&&m.takeover===true),'one-click play must share directly')
s.receive({type:'screen',room:'test',state:{kind:'youtube',videoId:'AbCdEf12345',owner:'me',playing:true,seconds:10,at:Date.now()},serverNow:Date.now()})
const stopped=calls.filter(m=>m.type==='screen-stop').length
s.close();root.hidden=true;assert.equal(calls.filter(m=>m.type==='screen-stop').length,stopped,'X must not stop the room presentation');assert.equal(document.getElementById('smartVideo').children.length,0)
s.frame({},800,500,true);assert.equal(document.getElementById('worldVideoLayer').hidden,false);assert(document.getElementById('worldVideoSurface').children[0].src.includes('youtube-nocookie.com/embed/AbCdEf12345'));assert(document.getElementById('worldVideoSurface').style.transform.includes('matrix3d'));assert(document.getElementById('worldVideoSurface').children[0].src.includes('controls=0&disablekb=1'))
const sameFrame=document.getElementById('worldVideoSurface').children[0]
assert(!document.getElementById('smartBoardFill').hidden)
assert(document.getElementById('worldVideoLayer').classList.contains('board-fill'))
assert(s.toggleBoardFill());assert.deepEqual(calls.at(-1),{type:'screen-fit',fill:false})
s.receive({type:'screen-fit',room:'wrong',fill:false});assert(document.getElementById('worldVideoLayer').classList.contains('board-fill'))
s.receive({type:'screen-fit',room:'test',fill:false});assert(!document.getElementById('worldVideoLayer').classList.contains('board-fill'))
assert(s.toggleBoardFill());assert.deepEqual(calls.at(-1),{type:'screen-fit',fill:true})
s.receive({type:'screen-fit',room:'test',fill:true});assert(document.getElementById('worldVideoLayer').classList.contains('board-fill'))
assert.equal(document.getElementById('worldVideoSurface').children[0],sameFrame,'board fit does not restart shared playback')

assert(sameFrame.src.includes('&mute=0&'),'new shared video requests audible autoplay')
await Promise.resolve();await Promise.resolve()
const world=MockYT.instances.at(-1);world.events.onReady();assert.equal(world.muted,false)
world.events.onAutoplayBlocked();assert.equal(world.muted,true,'autoplay blocked falls back to muted')
events.get('pointerup')({isTrusted:true});assert.equal(world.muted,false,'real interaction retries audible playback')
assert(s.toggleWorldSound());assert.equal(world.muted,true,'manual mute stays muted')
events.get('keydown')({isTrusted:true,code:'KeyW'});assert.equal(world.muted,true,'ordinary input must not undo intentional mute')
assert(s.toggleWorldSound());assert.equal(world.muted,false)

const projection=board.project;board.project=()=>null
s.frame({},800,500,true)
assert.equal(document.getElementById('worldVideoLayer').hidden,false)
assert(document.getElementById('worldVideoLayer').classList.contains('mini'))
assert.equal(document.getElementById('worldVideoSurface').children[0],sameFrame,'look-away must not create a new player')
assert.equal(document.getElementById('smartWorldSound').hidden,false)
board.project=projection;s.frame({},800,500,true)
assert(!document.getElementById('worldVideoLayer').classList.contains('mini'))
assert.equal(document.getElementById('worldVideoSurface').children[0],sameFrame)
s.frame({},800,500,false);assert.equal(document.getElementById('worldVideoLayer').hidden,true)
assert.equal(document.getElementById('worldVideoSurface').children.length,0)
assert.equal(calls.filter(m=>m.type==='screen-stop').length,stopped,'local departure from viewing must not stop everyone')
s.hideWorld();assert.equal(document.getElementById('worldVideoLayer').hidden,true)
document.getElementById('smartStopShare').onclick();assert.equal(calls.filter(m=>m.type==='screen-stop').length,stopped+1)
s.receive({type:'screen',room:'test',state:null})
console.log('PASS: one-click sharing, projected video stays on after X and looking away, explicit stop, PDF visible to viewers')

// Synthetic classroom media: verify same captured stream stays in place while rotating / returning.
unit.r.id='G02';s.updateClass(unit)
const fakeStream={getAudioTracks:()=>[{kind:'audio'}]}
s.setLectureStream(fakeStream,false);s.setViewer(true);s.frame({},800,500,true)
const lecture=document.getElementById('worldVideoSurface').children[0]
assert.equal(lecture.srcObject,fakeStream);assert.equal(lecture.muted,false)
assert.equal(document.getElementById('lectureViewerSound').hidden,false)
s.rotateViewer();s.frame({},500,800,true);assert.equal(document.getElementById('worldVideoSurface').children[0],lecture)
s.toggleWorldSound();assert.equal(lecture.muted,true)
s.setViewer('seat');s.frame({},800,500,true);assert.equal(document.getElementById('worldVideoSurface').children[0],lecture)
assert(!document.getElementById('worldVideoLayer').classList.contains('viewer'))
assert(document.getElementById('lectureViewer').classList.contains('seat-view'))
assert(document.getElementById('worldVideoSurface').style.transform.includes('matrix3d'))
s.setViewer(false);s.frame({},800,500,true);assert.equal(document.getElementById('worldVideoSurface').children[0],lecture)
s.setLectureStream(fakeStream,true);s.frame({},800,500,true);assert.equal(document.getElementById('worldVideoSurface').children[0].muted,true)
s.setLectureStream(null);s.setViewer(true);s.frame({},800,500,true);assert.equal(document.getElementById('lectureWaiting').hidden,false)
s.setViewer(false);console.log('PASS: full-window viewer, rotation, same media, remote audio mute, local preview muted, waiting state')

// A trusted seat click primes the Web Audio context before incoming media exists.
let audioNode, gainNode, contextClosed=false
globalThis.AudioContext=class{
 constructor(){this.state='suspended';this.destination={}}
 async resume(){this.state='running'}
 createMediaStreamSource(stream){audioNode={stream,connect(){},disconnect(){this.disconnected=true}};return audioNode}
 createGain(){gainNode={gain:{value:0},connect(){},disconnect(){this.disconnected=true}};return gainNode}
 async close(){contextClosed=true;this.state='closed'}
}
s.primeLectureAudio();await Promise.resolve()
s.setLectureStream(fakeStream,false);s.frame({},800,500,true)
assert.equal(audioNode.stream,fakeStream);assert.equal(gainNode.gain.value,1)
assert.equal(document.getElementById('worldVideoSurface').children[0].muted,true,'no duplicate audio')
s.setViewer('seat');s.frame({},800,500,true)
assert.equal(document.getElementById('lectureViewerSound').hidden,true)
s.toggleWorldSound();assert.equal(gainNode.gain.value,0)
s.toggleWorldSound();assert.equal(gainNode.gain.value,1)
s.releaseLectureAudio();assert(contextClosed);assert(audioNode.disconnected&&gainNode.disconnected)
console.log('PASS: separate clean-seat/full-window modes, pre-unlocked automatic lecture audio and mute/cleanup')

// User-chosen raster image: local preview, explicit share, zoom, late join and invalid file.
s.setLectureStream(null);s.setViewer(false);root.hidden=false;s.open(board,'Test','G02')
const png=new Blob([Uint8Array.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0])],{type:'image/png'});png.name='slide.png'
const beforeImage=calls.filter(m=>m.type==='screen-share').length
document.getElementById('smartImageChoose').onchange({target:{files:[png],value:'slide.png'}})
await new Promise(r=>setTimeout(r,20))
assert.equal(document.getElementById('smartPage').textContent,'صورة')
assert.equal(document.getElementById('smartPdfCanvas').hidden,false)
assert(!document.getElementById('smartShare').hidden)
assert.equal(calls.filter(m=>m.type==='screen-share').length,beforeImage,'no photo leaves device until explicit share')
document.getElementById('smartShare').onclick()
await new Promise(r=>setTimeout(r,550))
assert(calls.some(m=>m.type==='screen-share'&&m.kind==='pdf'&&m.page===1&&m.total===1&&m.image.startsWith('data:image/png')))
document.getElementById('smartZoomIn').onclick();await new Promise(r=>setTimeout(r,550))
assert.equal(document.getElementById('smartZoomValue').textContent,'115%')
root.hidden=true;s.close();s.frame({},800,500,true)
assert.equal(document.getElementById('worldVideoSurface').children[0].className,'world-pdf')
root.hidden=false;document.getElementById('smartStopShare').onclick();s.receive({type:'screen',room:'G02',state:null})
const bad=new Blob(['not an image'],{type:'image/png'});bad.name='invalid.png'
document.getElementById('smartImageChoose').onchange({target:{files:[bad],value:'invalid.png'}})
await new Promise(r=>setTimeout(r,20))
assert(document.getElementById('smartStatus').textContent.includes('ليس صورة مدعومة'))
console.log('PASS: local raster image preview, private until share, viewport zoom, board display, invalid-image rejection')
