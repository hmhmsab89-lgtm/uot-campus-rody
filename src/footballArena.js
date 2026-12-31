import * as T from 'three'
import {FOOTBALL,freshFootball,advanceFootball,footballSpawn} from '../multiplayer/football-rules.mjs'
import './footballArena.css'
import {sportSoundSpatial} from './footballAudio.js'
// Render sport-only objects on the existing virtual court; the campus collision
// mesh stays untouched. Network positions remain in a separate sport zone.
export const SPORT_VIEW=Object.freeze({x:3.72,z:78.2})
const $=id=>document.getElementById(id)
const mat=(c,rough=.8)=>new T.MeshStandardMaterial({color:c,roughness:rough})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const mesh=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o}
function box(g,x,y,z,w,h,d,m){const o=mesh(new T.BoxGeometry(w,h,d),m,x,y,z);g.add(o);return o}
function tube(g,a,b,r,m){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=mesh(new T.CylinderGeometry(r,r,v.length(),6),m,0,0,0);o.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(o);return o}
// Game-only doorway placed viewer-right at the simulated sports court. It is
// a virtual sport mode entrance, not an opening in real-world boundaries.
export function createFootballDoor(world){
 const root=new T.Group();root.position.set(-10.4,0,66.55);world.add(root)
 const dark=mat(0x16403b),steel=mat(0x75bcb2),light=new T.MeshBasicMaterial({color:0x79d9c6})
 for(const x of [-1.01,1.01])box(root,x,1.2,0,.115,2.4,.145,dark)
 box(root,0,2.43,0,2.13,.15,.18,dark);box(root,0,.065,0,2.13,.13,.23,dark)
 const leaf=new T.Group();leaf.position.set(-.93,.11,-.04);root.add(leaf)
 box(leaf,.93,1.12,0,1.86,2.18,.08,steel)
 for(let i=0;i<7;i++){box(leaf,.15+i*.26,1.12,-.048,.035,2.04,.025,dark)}
 for(let i=0;i<5;i++)box(leaf,.93,.21+i*.45,-.05,1.80,.035,.024,dark)
 box(leaf,1.72,1.04,-.09,.11,.035,.10,dark)
 box(root,0,2.78,-.02,2.43,.57,.115,dark)
 const c=document.createElement('canvas');c.width=600;c.height=150;const g=c.getContext('2d');g.fillStyle='#12463f';g.fillRect(0,0,600,150);g.strokeStyle='#9ef8da';g.lineWidth=8;g.strokeRect(4,4,592,142);g.fillStyle='#eafffa';g.font='bold 55px Vazirmatn,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('⚽ ملعب الأونلاين',300,75)
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const sign=mesh(new T.PlaneGeometry(2.4,.55),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}),0,2.78,-.086);sign.rotation.y=Math.PI;root.add(sign)
 const glow=mesh(new T.BoxGeometry(1.9,.035,.10),light,0,.14,-.09);root.add(glow)
 return {near:p=>Math.hypot(p.x-root.position.x,p.z-root.position.z)<3.15,open(){leaf.rotation.y=-Math.PI*.53},close(){leaf.rotation.y=0},root}
}
function buildArena(world){
 const field=new T.Group();field.visible=false;field.position.set(SPORT_VIEW.x,0,SPORT_VIEW.z);world.add(field)
 const white=mat(0xf1f5e6),net=mat(0xd5eadf)
 // Sport-only goal decorations on the existing virtual playing surface.
 for(const side of [-1,1]){
  const xx=side*FOOTBALL.halfLength,xBack=xx+side*.8
  for(const z of [-2.15,2.15]){tube(field,[xx,.04,z],[xx,1.65,z],.055,white);tube(field,[xx,1.65,z],[xBack,1.28,z],.035,white);tube(field,[xBack,.03,z],[xBack,1.28,z],.032,white)}
  tube(field,[xx,1.65,-2.15],[xx,1.65,2.15],.055,white)
  for(let i=0;i<=14;i++){let z=-2.15+i*4.3/14;tube(field,[xBack,.03,z],[xBack,1.28,z],.009,net);tube(field,[xx,1.65,z],[xBack,1.28,z],.009,net)}
  for(let y=.12;y<1.3;y+=.20)tube(field,[xBack,y,-2.15],[xBack,y,2.15],.009,net)
 }
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#f5f5ed';g.fillRect(0,0,256,128);g.strokeStyle='#c4c9bc';g.lineWidth=1.5
 const spots=[[22,24],[82,32],[143,20],[205,31],[51,91],[114,85],[178,95],[240,88]];g.fillStyle='#202b2e';for(const [x,y] of spots){g.beginPath();for(let i=0;i<5;i++){let a=-Math.PI/2+i*Math.PI*2/5;g.lineTo(x+Math.cos(a)*13,y+Math.sin(a)*13)}g.closePath();g.fill()}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const ball=mesh(new T.SphereGeometry(.24,24,18),new T.MeshStandardMaterial({map:tex,roughness:.60}),0,.26,0);field.add(ball)
 const shadow=mesh(new T.CircleGeometry(.30,22),new T.MeshBasicMaterial({color:0x193e2e,transparent:true,opacity:.35}),0,.038,0);shadow.rotation.x=-Math.PI/2;field.add(shadow)
 return {scene:world,field,ball,shadow}
}
export function createFootballArena({world,player,camera,send,notice,onExit,selfId,playSound=()=>{},audible=()=>true}){
 let built=buildArena(world),active=false,team=null,state=freshFootball(),members=[],timeDelta=0,lastPoll=0,hadState=false,displayX=0,displayZ=0,lastScore='',vx=0,vz=0,lastCountdown=-1,lastSoundEvent='',soundKickoff=0,soundCount=-1,stepDistance=0,stepNumber=0
 const root=$('footballHud')
 function emit(kind,x=0,z=0,strength=1,variation=0){
  if(!audible())return
  const radius=kind==='goal'?58:['kickoff','finish','tick'].includes(kind)?43:kind==='step'?9:32
  const spatial=sportSoundSpatial(camera,x+SPORT_VIEW.x,z+SPORT_VIEW.z,radius)
  if(spatial.gain<=.003)return
  const base=kind==='touch'||kind==='bounce'?.25+.65*clamp(strength/10,0,1):kind==='goal'?.95:kind==='tick'?.38:kind==='step'?.55:.82
  playSound(kind,base*spatial.gain,spatial.pan,variation)
 }

 function changeTeam(t){if(active&&!send({type:'football-team',team:t}))notice('تعذّر الاتصال بالملعب')}
 $('footballBlue').onclick=()=>changeTeam('blue');$('footballRed').onclick=()=>changeTeam('red');$('footballSpectate').onclick=()=>changeTeam(null)
 $('footballExit').onclick=onExit
 $('footballRestart').onclick=()=>send({type:'football-restart'})
 function setPlayer(t){
  const spawn=footballSpawn(t,members,selfId())
  Object.assign(player,{x:spawn.x,z:spawn.z,yaw:spawn.yaw,pitch:t?-.16:0,ground:0,jump:0,dy:0});vx=vz=0;stepDistance=0

 }
 function enter(){
  active=true;team=null;lastPoll=0;lastScore=''
  setPlayer(null);root.hidden=false;document.body.classList.add('football')
  send({type:'football-watch',enabled:true});refresh()
 }
 function leave(){
  if(!active)return;send({type:'football-watch',enabled:false});active=false;root.hidden=true;document.body.classList.remove('football');team=null
 }
 function receive(m){
  if(!m?.state||!Array.isArray(m.members))return
  if(!Number.isFinite(m.state.at)||!m.state.ball)return
  const oldKickoff=state.kickoffId,oldPhase=state.phase,wasReady=hadState;state=m.state;members=m.members;timeDelta=m.serverNow-Date.now();hadState=true
  const next=members.find(v=>v.id===selfId())?.team||null
  if(active&&next!==team){team=next;setPlayer(team);notice(team==='blue'?'انضمّيت للأزرق':team==='red'?'انضمّيت للأحمر':'أنت متفرّج')}
  if(active&&team&&state.kickoffId&&state.kickoffId!==oldKickoff){setPlayer(team);displayX=state.ball.x;displayZ=state.ball.z}
  const event=state.event
  if(event&&['touch','bounce','goal'].includes(event.kind)&&Number.isFinite(event.at)&&Number.isFinite(event.x)&&Number.isFinite(event.z)){
   const key=event.id+':'+event.at+':'+event.kind
   if(key!==lastSoundEvent){lastSoundEvent=key;if(m.serverNow-event.at<=1400&&m.serverNow-event.at>=-250)emit(event.kind,event.kind==='goal'?0:event.x,event.kind==='goal'?0:event.z,event.strength,event.id)}
  }
  if(wasReady&&oldPhase==='playing'&&state.phase==='finished')emit('finish')
  const score=state.blue+':'+state.red
  if(lastScore&&score!==lastScore){if(active&&(state.blue+state.red)>0)notice('هدف! ⚽');displayX=state.ball.x;displayZ=state.ball.z}
  lastScore=score;refresh()
 }
 function countdown(){return Math.max(0,Math.ceil((state.kickoffUntil-Date.now()-timeDelta)/1000))}
 function refresh(){
  if(!active)return
  const bc=members.filter(v=>v.team==='blue').length,rc=members.filter(v=>v.team==='red').length
  $('footballScore').textContent=state.blue+'  —  '+state.red
  $('footballBlue').textContent='الأزرق '+bc+'/2';$('footballRed').textContent='الأحمر '+rc+'/2'
  $('footballBlue').disabled=bc>=2&&team!=='blue';$('footballRed').disabled=rc>=2&&team!=='red'
  for(const [id,t] of [['footballBlue','blue'],['footballRed','red'],['footballSpectate',null]])$(id).classList.toggle('selected',team===t)
  $('footballRestart').hidden=state.phase!=='finished'||!team
  const count=countdown();lastCountdown=count
  $('footballPhase').textContent=count&&['playing','practice'].includes(state.phase)?'⚽ بداية اللعب بعد '+count:!hadState?'جارٍ الاتصال بالملعب…':state.phase==='playing'?'المس الكرة برجلك لدفعها':state.phase==='practice'?'تدريب · المس الكرة لدفعها':state.phase==='finished'?'انتهت المباراة':'اختار فريقك'
  const sec=state.phase==='playing'?Math.max(0,Math.ceil((state.endsAt-Date.now()-timeDelta)/1000)):state.phase==='finished'?0:300
  $('footballTimer').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
 }
 function frame(dt,now,connected=true){
  built.field.visible=connected
  if(!connected){hadState=false;state=freshFootball();members=[];displayX=displayZ=0;lastSoundEvent='';soundKickoff=0;soundCount=-1;return}
  if(active&&now-lastPoll>850){lastPoll=now;send({type:'football-poll'});refresh()}
  const count=countdown()
  if(state.kickoffId&&count>0){
   if(soundKickoff!==state.kickoffId){soundKickoff=state.kickoffId;soundCount=-1}
   if(count!==soundCount){soundCount=count;emit('tick',0,0,1,count)}
  }else if(soundKickoff&&soundKickoff===state.kickoffId&&soundCount>0){
   soundCount=0;if(Date.now()+timeDelta-state.kickoffUntil<1100)emit('kickoff')
  }
  if(active&&count!==lastCountdown)refresh()
  const predicted=advanceFootball(state,Math.max(state.at,Date.now()+timeDelta)),target=predicted?.ball||state.ball
  const dx=target.x-displayX,dz=target.z-displayZ
  const dist=Math.hypot(dx,dz),lerp=dist>5?1:1-Math.exp(-12*dt),oldX=displayX,oldZ=displayZ
  displayX+=dx*lerp;displayZ+=dz*lerp
  const moveX=displayX-oldX,moveZ=displayZ-oldZ,distance=Math.hypot(moveX,moveZ)
  if(distance>.0001&&distance<2){const axis=new T.Vector3(moveZ,0,-moveX).normalize();built.ball.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,distance/.24))}
  built.ball.position.set(displayX,.26,displayZ);built.shadow.position.set(displayX,.038,displayZ)
 }
 function walk(dt,keys,stickX,stickZ,edgeTurn,lookGain){
  const k=s=>Number(keys.has(s)),x=k('KeyD')-k('KeyA')+stickX,z=Math.max(k('KeyW'),k('ArrowUp'))-Math.max(k('KeyS'),k('ArrowDown'))-stickZ
  player.yaw+=((k('ArrowRight')-k('ArrowLeft'))*2.25+edgeTurn*lookGain)*dt
  player.pitch=clamp(player.pitch+(k('PageUp')-k('PageDown'))*dt,-1.2,1.2)
  const fromX=player.x,fromZ=player.z,locked=team&&countdown()>0,speed=k('ShiftLeft')||k('ShiftRight')?5.4:3.4
  const norm=Math.max(1,Math.hypot(x,z)),targetX=locked?0:speed*(x*Math.cos(player.yaw)+z*Math.sin(player.yaw))/norm,targetZ=locked?0:speed*(x*Math.sin(player.yaw)-z*Math.cos(player.yaw))/norm
  if(locked){vx=vz=0}else{const blend=1-Math.exp(-dt*(Math.hypot(x,z)>.03?12:19));vx+=(targetX-vx)*blend;vz+=(targetZ-vz)*blend;player.x+=vx*dt;player.z+=vz*dt}
  if(team){player.x=clamp(player.x,-FOOTBALL.halfLength+.15,FOOTBALL.halfLength-.15);player.z=clamp(player.z,-FOOTBALL.halfWidth+.15,FOOTBALL.halfWidth-.15)}
  else{player.x=clamp(player.x,-15.8,15.8);player.z=clamp(player.z,8.15,10.1)}
  player.ground=0;player.jump=0;player.dy=0;camera.position.set(player.x+SPORT_VIEW.x,1.635,player.z+SPORT_VIEW.z);camera.rotation.set(player.pitch,-player.yaw,0,'YXZ');camera.updateMatrixWorld()
  stepDistance+=Math.hypot(player.x-fromX,player.z-fromZ)
  if(stepDistance>(speed>4?.91:.68)){stepDistance=0;emit('step',player.x,player.z,1,++stepNumber)}
 }
 return {enter,leave,receive,frame,walk,get active(){return active},get scene(){return built?.scene},get team(){return team},get teams(){return new Map(members.map(p=>[p.id,p.team]))}}
}
