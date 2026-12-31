import * as T from 'three'
import {FOOTBALL,freshFootball,advanceFootball} from '../multiplayer/football-rules.mjs'
import './footballArena.css'
const $=id=>document.getElementById(id)
const mat=(c,rough=.8)=>new T.MeshStandardMaterial({color:c,roughness:rough})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const mesh=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o}
function box(g,x,y,z,w,h,d,m){const o=mesh(new T.BoxGeometry(w,h,d),m,x,y,z);g.add(o);return o}
function tube(g,a,b,r,m){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=mesh(new T.CylinderGeometry(r,r,v.length(),6),m,0,0,0);o.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(o);return o}
// Game-only doorway placed viewer-right at the simulated sports court. It is
// a portal to the abstract match arena, not an opening in the real-world map.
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
function buildArena(){
 const scene=new T.Scene();scene.background=new T.Color(0xb8d9ef);scene.fog=new T.Fog(0xb8d9ef,42,85)
 scene.add(new T.HemisphereLight(0xe4f6ff,0x8b9b81,2.0));const sun=new T.DirectionalLight(0xfff4d7,2.4);sun.position.set(8,17,12);scene.add(sun)
 const field=new T.Group();scene.add(field)
 const red=mat(0xa45b54),grass=mat(0x699a73),stripe=mat(0x78a87d),white=mat(0xf1f5e6),dark=mat(0x284e45),net=mat(0xd5eadf),metal=mat(0x476c68),blue=mat(0x2866bb),redteam=mat(0xbf464b)
 box(field,0,-.11,0,36,.22,23,red)
 for(let i=0;i<10;i++)box(field,-12.6+i*2.8,.007,0,2.8,.022,15,i%2?stripe:grass)
 for(const x of [-14,0,14])box(field,x,.027,0,.075,.014,15,white)
 for(const z of [-7.5,7.5])box(field,0,.027,z,28,.014,.075,white)
 const ring=mesh(new T.TorusGeometry(2.42,.037,6,64),white,0,.031,0);ring.rotation.x=-Math.PI/2;field.add(ring)
 for(const s of [-1,1]){
  const xx=s*14,xBack=xx+s*1.35
  for(const z of [-2.15,2.15]){tube(field,[xx,.04,z],[xx,1.65,z],.055,white);tube(field,[xx,1.65,z],[xBack,1.28,z],.035,white);tube(field,[xx,.03,z],[xBack,.03,z],.035,white);tube(field,[xBack,.03,z],[xBack,1.28,z],.032,white)}
  tube(field,[xx,1.65,-2.15],[xx,1.65,2.15],.055,white);tube(field,[xBack,1.28,-2.15],[xBack,1.28,2.15],.032,white)
  for(let i=0;i<=14;i++){let z=-2.15+i*4.3/14;tube(field,[xBack,.03,z],[xBack,1.28,z],.009,net);tube(field,[xx,1.65,z],[xBack,1.28,z],.009,net)}
  for(let y=.12;y<1.3;y+=.20)tube(field,[xBack,y,-2.15],[xBack,y,2.15],.009,net)
  for(let z of [-3.1,3.1])box(field,s*11.95,.027,z,4.1,.014,.055,white)
  box(field,s*9.9,.027,0,.055,.014,6.2,white)
 }
 // Simple spectator bleachers and low rail around the virtual arena.
 for(const side of [-1,1])for(let i=0;i<3;i++)box(field,0,.19+i*.23,side*(9.3+i*.53),22,.30,1.1,i===0?metal:dark)
 for(const z of [-10.8,10.8]){box(field,0,1.07,z,34,.07,.07,metal);for(let x=-16.5;x<=16.5;x+=3)box(field,x,.62,z,.085,1.24,.085,dark)}
 for(const x of [-16.7,16.7]){for(const z of [-9.1,-3.1,3.1,9.1])box(field,x,.62,z,.085,1.24,.085,dark);box(field,x,1.07,0,.07,.07,20,metal)}
 // Match-only colored team entry boards.
 for(const s of [-1,1])box(field,s*11,.025,-8.35,2.2,.02,1.18,s===-1?blue:redteam)
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#f5f5ed';g.fillRect(0,0,256,128);g.strokeStyle='#c4c9bc';g.lineWidth=1.5
 const spots=[[22,24],[82,32],[143,20],[205,31],[51,91],[114,85],[178,95],[240,88]];g.fillStyle='#202b2e';for(const [x,y] of spots){g.beginPath();for(let i=0;i<5;i++){let a=-Math.PI/2+i*Math.PI*2/5;g.lineTo(x+Math.cos(a)*13,y+Math.sin(a)*13)}g.closePath();g.fill()}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const ball=mesh(new T.SphereGeometry(.165,24,18),new T.MeshStandardMaterial({map:tex,roughness:.60}),0,.18,0);scene.add(ball)
 const shadow=mesh(new T.CircleGeometry(.22,22),new T.MeshBasicMaterial({color:0x193e2e,transparent:true,opacity:.35}),0,.038,0);shadow.rotation.x=-Math.PI/2;scene.add(shadow)
 return {scene,ball,shadow}
}
export function createFootballArena({player,camera,send,notice,onExit,selfId}){
 let built=null,active=false,team=null,state=freshFootball(),members=[],timeDelta=0,lastPoll=0,hadState=false,displayX=0,displayZ=0,lastScore='',lastKick=0
 const root=$('footballHud')
 const controls=['footballBlue','footballRed','footballSpectate','footballPass','footballShoot','footballRestart','footballExit']
 function changeTeam(t){if(active&&!send({type:'football-team',team:t}))notice('تعذّر الاتصال بالملعب')}
 $('footballBlue').onclick=()=>changeTeam('blue');$('footballRed').onclick=()=>changeTeam('red');$('footballSpectate').onclick=()=>changeTeam(null)
 $('footballPass').onclick=()=>kick('pass');$('footballShoot').onclick=()=>kick('shoot');$('footballExit').onclick=onExit
 $('footballRestart').onclick=()=>send({type:'football-restart'})
 function setPlayer(t){
  player.x=t==='blue'?-5:t==='red'?5:0;const idx=t?members.filter(v=>v.team===t).findIndex(v=>v.id===selfId()):0;player.z=t?(idx===1?1.9:-1.0):8.8;player.yaw=t==='blue'?Math.PI/2:t==='red'?-Math.PI/2:0;player.pitch=t?-.10:0;player.ground=player.jump=player.dy=0
 }
 function enter(){
  if(!built)built=buildArena();active=true;team=null;state=freshFootball();members=[];lastPoll=0;hadState=false;lastScore='';displayX=displayZ=0
  setPlayer(null);root.hidden=false;document.body.classList.add('football')
  send({type:'football-watch',enabled:true});refresh()
 }
 function leave(){
  if(!active)return;send({type:'football-watch',enabled:false});active=false;root.hidden=true;document.body.classList.remove('football');team=null;state=freshFootball();members=[]
 }
 function receive(m){
  if(!active||!m?.state||!Array.isArray(m.members))return
  if(!Number.isFinite(m.state.at)||!m.state.ball)return
  state=m.state;members=m.members;timeDelta=m.serverNow-Date.now();hadState=true
  const next=members.find(v=>v.id===selfId())?.team||null
  if(next!==team){team=next;setPlayer(team);notice(team==='blue'?'انضمّيت للأزرق':team==='red'?'انضمّيت للأحمر':'أنت متفرّج')}
  const score=state.blue+':'+state.red
  if(lastScore&&score!==lastScore){if((state.blue+state.red)>0)notice('هدف! ⚽');displayX=state.ball.x;displayZ=state.ball.z}
  lastScore=score;refresh()
 }
 function refresh(){
  if(!active)return
  const bc=members.filter(v=>v.team==='blue').length,rc=members.filter(v=>v.team==='red').length
  $('footballScore').textContent=state.blue+'  —  '+state.red
  $('footballBlue').textContent='الأزرق '+bc+'/2';$('footballRed').textContent='الأحمر '+rc+'/2'
  $('footballBlue').disabled=bc>=2&&team!=='blue';$('footballRed').disabled=rc>=2&&team!=='red'
  for(const [id,t] of [['footballBlue','blue'],['footballRed','red'],['footballSpectate',null]])$(id).classList.toggle('selected',team===t)
  $('footballPass').hidden=$('footballShoot').hidden=!team
  $('footballRestart').hidden=state.phase!=='finished'||!team
  $('footballPhase').textContent=!hadState?'جارٍ الاتصال بالملعب…':state.phase==='playing'?'مباراة 5 دقائق':state.phase==='practice'?'تدريب · بانتظار المنافس':state.phase==='finished'?'انتهت المباراة':'اختار فريقك'
  const sec=state.phase==='playing'?Math.max(0,Math.ceil((state.endsAt-Date.now()-timeDelta)/1000)):state.phase==='finished'?0:300
  $('footballTimer').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
 }
 function kick(kind){
  if(!active||!team||!hadState||performance.now()-lastKick<350)return
  if(Math.hypot(player.x-displayX,player.z-displayZ)>1.7){notice('اقترب من الكرة');return}
  lastKick=performance.now();if(!send({type:'football-kick',kind,yaw:player.yaw}))notice('تعذّر الاتصال بالملعب')
 }
 function frame(dt,now){
  if(!active)return
  if(now-lastPoll>850){lastPoll=now;send({type:'football-poll'});refresh()}
  const predicted=advanceFootball(state,Math.max(state.at,Date.now()+timeDelta)),target=predicted?.ball||state.ball
  const dx=target.x-displayX,dz=target.z-displayZ
  const dist=Math.hypot(dx,dz),lerp=dist>5?1:1-Math.exp(-12*dt),oldX=displayX,oldZ=displayZ
  displayX+=dx*lerp;displayZ+=dz*lerp
  built.ball.rotation.x+=(displayZ-oldZ)*5.8;built.ball.rotation.z-=(displayX-oldX)*5.8
  built.ball.position.set(displayX,.18,displayZ);built.shadow.position.set(displayX,.038,displayZ)
 }
 function walk(dt,keys,stickX,stickZ,edgeTurn,lookGain){
  const k=s=>Number(keys.has(s)),x=k('KeyD')-k('KeyA')+stickX,z=Math.max(k('KeyW'),k('ArrowUp'))-Math.max(k('KeyS'),k('ArrowDown'))-stickZ
  player.yaw+=((k('ArrowRight')-k('ArrowLeft'))*2.25+edgeTurn*lookGain)*dt
  player.pitch=clamp(player.pitch+(k('PageUp')-k('PageDown'))*dt,-1.2,1.2)
  const speed=k('ShiftLeft')||k('ShiftRight')?5.4:3.4,step=dt*speed/Math.max(1,Math.hypot(x,z))
  player.x+=step*(x*Math.cos(player.yaw)+z*Math.sin(player.yaw));player.z+=step*(x*Math.sin(player.yaw)-z*Math.cos(player.yaw))
  if(team){player.x=clamp(player.x,-FOOTBALL.halfLength+.15,FOOTBALL.halfLength-.15);player.z=clamp(player.z,-FOOTBALL.halfWidth+.15,FOOTBALL.halfWidth-.15)}
  else{player.x=clamp(player.x,-15.8,15.8);player.z=clamp(player.z,8.15,10.1)}
  player.ground=0;player.jump=0;player.dy=0;camera.position.set(player.x,1.635,player.z);camera.rotation.set(player.pitch,-player.yaw,0,'YXZ');camera.updateMatrixWorld()
 }
 return {enter,leave,receive,frame,walk,kick,get active(){return active},get scene(){return built?.scene},get team(){return team},get teams(){return new Map(members.map(p=>[p.id,p.team]))}}
}
