import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const nodes=new Map(),calls=[],canvasContext={fillRect(){},drawImage(){},fillText(){}}
function element(){return {hidden:false,disabled:false,children:[],value:'',textContent:'',isConnected:true,width:100,height:100,setAttribute(){},append(v){this.children.push(v)},replaceChildren(){this.children=[]},getContext(){return canvasContext}}}
globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element}
globalThis.location={href:'https://example.test/game/',origin:'https://example.test'}
class MockImage {constructor(){this.width=200;this.height=100}set src(v){this.value=v;this.onload?.()}}
globalThis.Image=MockImage
class MockYT{constructor(frame,o){this.frame=frame;this.events=o.events;this.t=15;this.state=1}destroy(){this.dead=true}getCurrentTime(){return this.t}getPlayerState(){return this.state}seekTo(t){this.t=t}playVideo(){this.state=1}pauseVideo(){this.state=2}}
globalThis.window={YT:{Player:MockYT}}
const src=readFileSync(new URL('../src/smartScreen.js',import.meta.url),'utf8').replace("import './smartScreen.css'","")
const {createSmartScreen}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const root=document.getElementById('smartScreen'),board={shown:0,show(){this.shown++},reset(){this.shown=0}},unit={r:{id:'test',name:'Test'},board}
const s=createSmartScreen({send:m=>(calls.push(m),true),self:()=> 'me',connected:()=>true,current:()=>unit})
root.hidden=true;s.updateClass(unit)
s.receive({type:'screen',room:'test',state:{kind:'pdf',owner:'other',room:'test',page:2,total:5,image:'data:image/jpeg;base64,/9j/AAAA'}})
assert(s.hasShared);assert.equal(board.shown,1)
root.hidden=false;s.open(board,'Test','test')
assert.equal(document.getElementById('smartPage').textContent,'2 / 5');assert.equal(document.getElementById('smartNext').disabled,true)
s.receive({type:'screen',room:'wrong',state:null});assert(s.hasShared)
s.receive({type:'screen',room:'test',state:{kind:'youtube',videoId:'AbCdEf12345',owner:'other',playing:true,seconds:40,at:Date.now()},serverNow:Date.now()})
assert(document.getElementById('smartVideo').children[0].src.includes('start=40'));assert(s.hasShared)
await Promise.resolve();await Promise.resolve()
s.receive({type:'screen',room:'test',state:null});assert.equal(s.hasShared,false);assert.equal(document.getElementById('smartVideo').children.length,0)
document.getElementById('smartYoutubeTab').onclick();document.getElementById('smartURL').value='https://youtu.be/AbCdEf12345'
document.getElementById('smartVideoForm').onsubmit({preventDefault(){}})
await Promise.resolve();await Promise.resolve()
document.getElementById('smartShare').onclick()
assert(calls.some(m=>m.type==='screen-share'&&m.kind==='youtube'&&m.videoId==='AbCdEf12345'))
s.close();assert(calls.some(m=>m.type==='screen-stop'));assert.equal(document.getElementById('smartVideo').children.length,0)
console.log('PASS: viewers see PDF on board, see current page, shared video starts at synchronized time, host sharing and stop')
