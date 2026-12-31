import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {footballShortcutButtons,clickShortcut} from '../src/keyboardShortcuts.js'
import {freshFootball,FOOTBALL} from '../multiplayer/football-rules.mjs'
const nodes=new Map
const element=()=>({hidden:false,disabled:false,textContent:'',click(){this.onclick?.()},classList:{toggle(){},add(){},remove(){}}})
const ctx={fillRect(){},strokeRect(){},fillText(){},beginPath(){},lineTo(){},closePath(){},fill(){}}
globalThis.document={body:element(),getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement(){return {width:0,height:0,getContext(){return ctx}}}}
let src=readFileSync(new URL('../src/footballArena.js',import.meta.url),'utf8').replace("import './footballArena.css'","").replace("from './footballAudio.js'","from '"+new URL('../src/footballAudio.js',import.meta.url).href+"'").replace("from 'three'","from '"+import.meta.resolve('three')+"'").replace("from '../multiplayer/football-rules.mjs'","from '"+new URL('../multiplayer/football-rules.mjs',import.meta.url).href+"'")
const {createFootballDoor,createFootballArena,SPORT_VIEW}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const world=new T.Scene(),door=createFootballDoor(world);assert(world.children.includes(door.root));door.open();door.close()
const player={x:0,z:0,yaw:0,pitch:0},camera=new T.PerspectiveCamera(),log=[],sounds=[]
let arena=createFootballArena({world,player,camera,send:p=>(log.push(p),true),notice(){},onExit(){arena.leave()},selfId:()=> 'self',playSound:(...a)=>sounds.push(a)})
arena.enter();assert(arena.active);assert.equal(player.z,8.8);assert.equal(log.at(-1).type,'football-watch')
assert(clickShortcut(document,footballShortcutButtons.Digit1));assert.equal(log.at(-1).team,'blue');assert(clickShortcut(document,footballShortcutButtons.Numpad2));assert.equal(log.at(-1).team,'red');assert(clickShortcut(document,footballShortcutButtons.Digit3));assert.equal(log.at(-1).team,null);assert(!clickShortcut(document,footballShortcutButtons.Digit5));assert(clickShortcut(document,footballShortcutButtons.Digit1));assert.equal(log.at(-1).team,'blue')
let now=Date.now();arena.receive({state:{...freshFootball(now),phase:'practice'},members:[{id:'self',team:'blue'}],serverNow:now})
assert.equal(arena.team,'blue');assert.equal(player.x,-5)
let old=player.x;arena.walk(.1,new Set(['KeyW']),0,0,0,1.2);assert(player.x>old)
assert.equal(arena.scene,world);assert.equal(camera.position.x,player.x+SPORT_VIEW.x);assert(!log.some(v=>v.type==='football-kick'))
arena.receive({state:{...freshFootball(now),phase:'playing',blue:1,kickoffId:7,kickoffUntil:now+3000,endsAt:now+300000},members:[{id:'self',team:'blue'},{id:'peer',team:'red'}],serverNow:now});assert(nodes.get('footballScore').textContent.includes('1'));assert.equal(arena.teams.get('peer'),'red');assert.equal(player.x,-5);assert(nodes.get('footballPhase').textContent.includes('3'));arena.walk(.1,new Set(['KeyW']),0,0,0,1.2);assert.equal(player.x,-5)
arena.receive({state:{...freshFootball(now),phase:'finished'},members:[{id:'self',team:'blue'}],serverNow:now});assert(clickShortcut(document,footballShortcutButtons.Digit5));assert.equal(log.at(-1).type,'football-restart');assert(clickShortcut(document,footballShortcutButtons.Digit4));assert(!arena.active);assert.equal(log.at(-1).enabled,false)
arena.receive({state:{...freshFootball(now),phase:'practice',ball:{x:3,z:0,vx:0,vz:0}},members:[{id:'peer',team:'red'}],serverNow:now});arena.frame(1,1000,true);assert.equal(arena.teams.get('peer'),'red');assert.equal(world.children.some(g=>g.isGroup&&g.position.x===SPORT_VIEW.x&&g.visible),true)
camera.position.set(SPORT_VIEW.x,1.6,SPORT_VIEW.z)
const event={id:100,kind:'touch',x:1,z:0,at:now,strength:7}
const packet={state:{...freshFootball(now),phase:'practice',event},members:[{id:'peer',team:'red'}],serverNow:now}
arena.receive(packet);arena.receive(packet);assert.equal(sounds.filter(s=>s[0]==='touch').length,1)
camera.position.set(SPORT_VIEW.x+100,1.6,SPORT_VIEW.z);arena.receive({...packet,state:{...packet.state,event:{...event,id:101}}});assert.equal(sounds.filter(s=>s[0]==='touch').length,1)
console.log('PASS: virtual door, shared campus scene, spectator/team controls, walking without kick button, shared score, exit')
