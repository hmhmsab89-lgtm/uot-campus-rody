import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const elements=new Map(),events=new Map()
const element=()=>({hidden:false,disabled:false,value:'',textContent:'',children:[],classList:{toggle(){}},attrs:{},setAttribute(k,v){this.attrs[k]=v},replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}})
globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},createElement(){return element()},hidden:false,addEventListener(name,handler){events.set(name,handler)}}
globalThis.window={addEventListener(){},RTCPeerConnection:class{}}
globalThis.location={href:'https://example.test/uot-campus/'}
let micRequests=0,stops=0,lastTrack=null
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getUserMedia(){micRequests++;const track={kind:'audio',stop(){stops++},addEventListener(name,cb){this[name]=cb}};lastTrack=track;return {getAudioTracks:()=>[track],getTracks:()=>[track]}}}}})
globalThis.fetch=async()=>({ok:true,json:async()=>({endpoint:'wss://test.example'})})
class WS{
 static OPEN=1
 static instances=[]
 constructor(url){this.url=url;this.readyState=1;this.sent=[];WS.instances.push(this)}
 send(raw){this.sent.push(JSON.parse(raw))}
 close(){this.readyState=3}
 receive(m){this.onmessage({data:JSON.stringify(m)})}
}
globalThis.WebSocket=WS
let source=readFileSync(new URL('../src/multiplayer.js',import.meta.url),'utf8')
source=source.replace("import './multiplayer.css'","").replace("from 'three'", "from '"+import.meta.resolve('three')+"'").replace("from './multiplayerVoice.js'","from '"+new URL('../src/multiplayerVoice.js',import.meta.url).href+"'").replace("from './people.js'","from '"+new URL('../src/people.js',import.meta.url).href+"'")
source=source.replace("from '../multiplayer/social-rules.mjs'","from '"+new URL('../multiplayer/social-rules.mjs',import.meta.url).href+"'")
const {createMultiplayer}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
let phone=false;const piano=[];const client=createMultiplayer({show(){},close(){},notice(){},getState(){return {x:0,y:0,z:0,yaw:0,zone:-1,phone}},onJoin(){},onPiano(...args){piano.push(args)}})
try{
 document.getElementById('launchAvatar').onchange({target:{value:'female'}});assert.equal(WS.instances.length,0,'avatar selection must not connect');client.autoPublic();await new Promise(r=>setTimeout(r,0))
 const ws=WS.instances[0];assert.equal(ws.url,'wss://test.example/room/public')
 ws.receive({type:'hello'});assert.equal(ws.sent[0].type,'join');assert.equal(ws.sent[0].avatar,'female');assert.match(ws.sent[0].name,/^زائر \d{4}$/)
 ws.receive({type:'welcome',id:'test-id',slot:0,peers:[]})
 assert.equal(client.connected,true);assert.equal(micRequests,0);assert.equal(client.sendGesture('wave','musician'),true);assert.deepEqual(ws.sent.at(-1),{type:'gesture',kind:'wave',target:'musician'});assert.equal(client.playPiano('private-floating'),true);assert.deepEqual(ws.sent.at(-1),{type:'piano',track:'private-floating'});ws.receive({type:'piano',state:{track:'private-floating'},serverNow:100});assert.deepEqual(piano.at(-1),[true,{track:'private-floating'},100])
 phone=true;await new Promise(r=>setTimeout(r,250));assert.equal(ws.sent.at(-1).pos.phone,true)
 phone=false;await new Promise(r=>setTimeout(r,250));assert.equal(ws.sent.at(-1).pos.phone,false)
 assert.equal(document.getElementById('onlineCopy').hidden,true)
 const mic=document.getElementById('onlineVoiceHud'),tick=()=>new Promise(r=>setTimeout(r,0))
 assert.equal(micRequests,0)
 await mic.onclick();ws.receive({type:'voice',id:'test-id',enabled:true});assert.equal(mic.attrs['aria-pressed'],'true');assert.equal(micRequests,1)
 document.hidden=true;events.get('visibilitychange')();assert.equal(stops,1);assert.equal(mic.attrs['aria-pressed'],'false');assert.equal(micRequests,1)
 document.hidden=false;events.get('visibilitychange')();await tick();ws.receive({type:'voice',id:'test-id',enabled:true});assert.equal(mic.attrs['aria-pressed'],'true');assert.equal(micRequests,2)
 ws.readyState=3;ws.onclose();assert.equal(stops,2);assert.equal(mic.attrs['aria-pressed'],'false')
 await new Promise(r=>setTimeout(r,1100));const reconnected=WS.instances.at(-1);assert.notEqual(reconnected,ws)
 reconnected.receive({type:'hello'});reconnected.receive({type:'welcome',id:'new-id',slot:0,peers:[]});await tick();reconnected.receive({type:'voice',id:'new-id',enabled:true});assert.equal(mic.attrs['aria-pressed'],'true');assert.equal(micRequests,3)
 await mic.onclick();assert.equal(mic.attrs['aria-pressed'],'false');assert.equal(stops,3)
 document.hidden=true;events.get('visibilitychange')();document.hidden=false;events.get('visibilitychange')();await tick();assert.equal(micRequests,3,'explicit mute must not resume')
 await mic.onclick();reconnected.receive({type:'voice',id:'new-id',enabled:true});assert.equal(mic.attrs['aria-pressed'],'true');lastTrack.ended();assert.equal(mic.attrs['aria-pressed'],'false','device-ended track clears mic indicator')
 document.hidden=true;events.get('visibilitychange')();document.hidden=false;events.get('visibilitychange')();await tick();assert.equal(micRequests,4,'device-ended capture requires explicit restart')
 await mic.onclick();reconnected.receive({type:'voice',id:'new-id',enabled:true});assert.equal(micRequests,5)
 console.log('PASS: foreground resume after temporary background and reconnect, explicit mute and device stop remain off')

 document.getElementById('onlineSwitchPrivate').onclick()
 assert.equal(client.connected,false);assert.equal(mic.attrs['aria-pressed'],'false');assert.equal(stops,5);assert.equal(document.getElementById('onlinePrivateFields').hidden,false)
 assert.equal(document.getElementById('onlineEnterPublic').hidden,true)
 console.log('PASS: automatic public entry, anonymous nickname, mic off, private switch')
}finally{client.destroy()}

const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
assert.ok(main.split('\n').some(line=>line.includes('club=createClub')&&line.includes('multiplayer:()=>multiplayer')))
console.log('PASS: live game club receives the multiplayer piano and seat controller')
