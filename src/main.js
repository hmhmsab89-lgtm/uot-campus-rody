import './style.css'
import {createMultiplayer} from './multiplayer.js'
import {createLivePiano} from './livePiano.js'
import {createFirstPersonGestures} from './socialGestures.js'
import {applyShortcutBadges,clickShortcut,walkShortcutButtons,pianoShortcutButtons,onlineShortcutButtons,instrumentShortcutButtons,footballShortcutButtons} from './keyboardShortcuts.js'
import {createRegistration} from './registration.js'
import {createInterior} from './interior.js'
import {indoorMap} from './indoorMap.js'
import {stairs,levels,rise,surfaceHeight,labels,roomAt,lessons} from './floors.js'
import {mission,visited,checkIn,clearStudy,exitTarget,lesson} from './study.js'
import * as T from 'three'
import {makeMaterials} from './kit.js'
import {college} from './college.js'
import {site} from './site.js'
import {buildStreet} from './street.js'
import {heading,place,map} from './navigation.js'
import {createCampusGuide} from './route.js'
import {createAmbience} from './ambience.js'
import {gate,sideGate,campusBounds,playerRadius,inCafe,onLane,rody} from './layout.js'
import {createClub} from './club.js'
import {createPranks} from './pranks.js'
import {createDucks} from './ducks.js'
import {createFootballDoor,createFootballArena,SPORT_VIEW} from './footballArena.js'
import {FOOTBALL} from '../multiplayer/football-rules.mjs'
import {studentNear} from './secrets.js'
import {campusPrompt,teaObjective,talk} from './campusLife.js'
import {bakeCourtyard,skyDome} from './daylight.js'
import {campusTime,createCampusLighting} from './dayNight.js'
import {createPhone} from './phone.js'
import {createSmartScreen} from './smartScreen.js'
import {createPresentationFullscreen} from './presentationFullscreen.js'
import {createLoungeStream} from './loungeStream.js'
import {LOUNGE_ID,LECTURER,nearestLoungeChair,chairPosition,nearLoungeDoor} from '../multiplayer/lounge-rules.mjs'
import {createLocationMarker,markerData,pickLocation} from './locationMarker.js'
import './locationMarker.css'
import {markerOrbitCamera} from './markerDrone.js'
import {createInspectionFlight} from './markerFlight.js'
import {createLookDrag,pauseAfterUnlock,safeCapture,safeRelease} from './walkInput.js'

const $=id=>document.getElementById(id)
const game=$('game'),clamp=T.MathUtils.clamp,sound=createAmbience()
const mobile=matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches
const player={x:0,z:0,yaw:0,pitch:0,dy:0,jump:0,ground:0,walk:0,sway:0}
const spawnPoints=[
  [0,11.24,0,.058],
  [25.51,gate.z,Math.PI/2,-.048],
  [17.17,22.2,-.965,.172],
  [0,7.87,0,.138],
  [39,gate.z,-Math.PI/2,.086],
  [22.78,-19.44,-Math.PI/2,-.035],
  [1.19,31.79,.989,-.245],
  [26.38,sideGate.z+.43,-1.42,.045],
  [25.72,gate.z,-Math.PI/2,.017],
  [8.75,28.38,0,-.24],
  [.12,14.62,2.02,-.22],
  [12.85,58.11,2.6,-.23],
  [22.03,13.04,-.054,-.017],
  [11.35,28.93,Math.PI,-.12],
  [10.44,39.11,-2.126,-.18],
  [-.84,17.53,-1.41,-.18],
  [11.05,35.96,Math.PI,-.57],
  [21.45,-12.16,-.17,-.05],
  [9.65,39.95,-2.04,-.12]
]
const entryLinks=new Map([['#gate',4],['#cafe',5],['#maintenance',6],['#side-gate',7],['#cs',9],['#fountain',10],['#court',11],['#walkway',12],['#garden',13],['#yousef',14],['#murtadha',15],['#cats',16],['#alley',17],['#rody',18]])
const tasks=[
  {x:0,z:2.9,y:1.12,title:'ادخل كلية علوم الحاسوب'},
  {x:11.67,z:18,y:2.53,title:'اكتشف نافورة الحديقة'},
  {x:25.44,z:gate.z,y:1.67,title:'اعبر البوابة الرئيسية يم الملعب'}
]
let task=0,active=false,dialog=null,ready=false,elapsed=0,noticeTimer
let seatedReturn=null,pianoSeated=false,liveInstrument,firstPersonGestures,lastEmote=-10000
let renderer,scene,camera,building,traffic,animateSite,sun,guide,arcade,phone,locationMarker,markerFlight,multiplayer
let campusLighting,lastLightAt=-1000,smartScreen,loungeStream
let loungeSeatId=null,loungeReturn=null,loungeDoorOpen=true,loungeWatching=null
let doorOpen=0,doorWasOpen=false,muted=false,quality='auto'
let pixelScale=1,verticalFov=65,horizontalGain=1.25,verticalGain=.95,headBob=true
let frames=0,sampleStart=0,slow=0,fast=0,lockPending=false,edgeTurn=0
const lookDrag=createLookDrag();let stickFinger=null,stickX=0,stickZ=0,touchMode=mobile,walkHadLock=false,walkUnlockUntil=0,lockEpoch=0
const key=new Set(),blocks=[],movingDoor=[{},{ }]
const solid=(x,z,w,d)=>blocks.push({x,z,w,d})
const dot=new T.Vector3()
let fallbackTip=false,renderOnce=true,lockedAt=-1000,ignoreDriveUnlockUntil=0
const approach=(a,b,s,dt)=>a+(b-a)*(1-Math.exp(-s*dt))
const advance=(a,b,s)=>a+clamp(b-a,-s,s)
let football,footballDoor,footballReturn=null,footballEntering=false
let onlineDucks,onlineDuckMode=false
let club,pranks,floor=null,inside,materials,view,goal,heldPosition,touring=false,registration
function indoor(){return floor!==null}
function spawn(which){
  if(football?.active)exitFootball(false)
  releasePianoSeat();releaseLoungeChair();club?.stop();pranks?.game.clear()
  floor=null
  const [x,z,yaw,pitch]=spawnPoints[which]
  const portrait=window.innerWidth/window.innerHeight<.65
  Object.assign(player,{x,z:which===0&&portrait?14.5:z,yaw,pitch,jump:0,dy:0,sway:0,ground:0})
  if(camera)eye(0,0)
  nearRoad=false
  if(ready)objective()
}
function warp(f){
  if(football?.active)exitFootball(false)
  releasePianoSeat();releaseLoungeChair();club.stop();pranks?.game.clear()
  setupInside()
  floor=f
  Object.assign(player,{x:0,z:-1.53,yaw:0,pitch:0,jump:0,dy:0,sway:0,ground:f*rise})
  inside.update(f,player,elapsed)
  eye(0,0);objective();checkTask()
  notice('كلية علوم الحاسوب · الطابق '+labels[f])
}
function setupInside(){
  if(!inside)inside=createInterior(materials,view)
  inside.floor(0);inside.setLoungeDoor(loungeDoorOpen)
}
function notice(message){
  clearTimeout(noticeTimer);$('notice').textContent=message
  $('notice').classList.add('on')
  noticeTimer=setTimeout(()=>$('notice').classList.remove('on'),3300)
}
function objective(){
  const target=tasks[task]
  const data=(!indoor()&&teaObjective(registration))||(touring?{
    label:target?'جولة الحرم':'اكتملت الجولة',
    count:'0'+Math.min(task+1,3)+' / 03',title:target?.title||'تجوّل بحرية في الحرم',
    target:target&&indoor()?floor?{x:stairs.down,z:stairs.landing,y:-.95,stairs:-1}:exitTarget:target
  }:mission(registration,floor,tasks[0]))
  goal=data.target
  $('count').textContent=data.count
  $('goal').textContent=data.title
  $('missionLabel').textContent=data.label
  $('beacon').hidden=!goal
  $('switchStory').textContent=touring?'مهمة التسجيل':'جولة الحرم'
  $('startText').textContent='ابدأ في الساحة العامة'
  $('reset').textContent=registration.state==='register'&&!visited.size&&!registration.hasExtras&&!club.extras?'العودة للبداية':'لعبة جديدة'
  routeX=Infinity;lastMap=0;lastYaw=NaN
}
function checkTask(){
  if(!active)return
  const {x,z}=player
  const success=[
    indoor(),
    !indoor()&&Math.hypot(x-11.67,z-18)<3.15,
    !indoor()&&x>gate.x+.46&&Math.abs(z-gate.z)<gate.width/2
  ][task]
  if(touring&&success){
    notice(['وصلت إلى بهو الكلية','اكتشفت نافورة الحديقة','أكملت الجولة · استكشف المكان بحرية'][task++])
    objective()
  }
}
function moveBetweenZones(lastX){
  const {x,z}=player
  if(!indoor()){
    if(z>=.8||Math.abs(x)>2.67)return
    setupInside();floor=0
    if(!touring)notice('بهو الكلية · الطابق الأرضي')
  }else if(floor===0&&z>1.5&&Math.abs(x)<2.65){
    floor=null;doorOpen=1;doorWasOpen=true;door(0)
  }else if(z>stairs.end&&Math.abs(x-stairs.center)<2.2&&(lastX<stairs.center)!==(x<stairs.center)){
    floor=clamp(floor+(lastX<stairs.center?1:-1),0,levels.length-1)
    inside.floor(floor)
    notice('الطابق '+labels[floor])
  }else return
  club.stop();pranks.game.clear()
  objective()
}
const presentationFullscreen=createPresentationFullscreen(document,()=>{if(loungeWatching==='full')setLoungeWatch(false)})
function canFullWatch(){return !dialog&&(!!loungeSeatId||!!(smartClass()&&smartScreen?.hasPresentation))}
function setLoungeWatch(mode){
 const next=!dialog&&(mode==='seat'&&loungeSeatId||mode==='full'&&canFullWatch())?mode:null
 if(next===loungeWatching)return
 loungeWatching=next;document.body.classList.toggle('lounge-watch',!!next);document.body.classList.toggle('lounge-full',next==='full');clearKeys()
 smartScreen?.setViewer(next)
 if(next)releaseWalkLock()
 if(next==='full')presentationFullscreen.enter();else presentationFullscreen.exit()
 renderOnce=true
}
function setLoungeChair(id){
 if(id===loungeSeatId)return
 if(!id){
  setLoungeWatch(false);smartScreen?.releaseLectureAudio();if(loungeSeatId===LECTURER)loungeStream?.stop()
  loungeSeatId=null
  if(loungeReturn&&indoor()&&floor===loungeReturn.floor)Object.assign(player,loungeReturn.pose)
  loungeReturn=null;clearKeys();if(camera)eye(0,0);loungeStream?.reconcile();return
 }
 const p=chairPosition(id);if(!p||!indoor()||floor!==p.zone)return
 loungeReturn={pose:{...player},floor};loungeSeatId=id
 Object.assign(player,{x:p.x,z:p.z,yaw:p.yaw,pitch:-.06,ground:p.y,jump:0,dy:0,sway:0})
 clearKeys();eye(0,0);loungeStream?.reconcile()
 notice(id===LECTURER?'مقعد المحاضر · 8 لمشاركة الشاشة':'جلست على الكرسي · E للنهوض')
}
function releaseLoungeChair(){
 if(!loungeSeatId)return
 if(multiplayer?.connected)multiplayer.sendLounge({type:'lounge-chair',chair:null})
 setLoungeChair(null)
}
function requestLoungeChair(id){
 if(id&&id!==LECTURER)smartScreen?.primeLectureAudio()
 if(multiplayer?.connected){if(!multiplayer.sendLounge({type:'lounge-chair',chair:id}))notice('تعذّر حجز الكرسي')}
 else setLoungeChair(id)
}
function toggleLoungeDoor(){
 const next=!loungeDoorOpen
 if(multiplayer?.connected){multiplayer.sendLounge({type:'lounge-door',open:next})}
 else {loungeDoorOpen=next;inside?.setLoungeDoor(next)}
}
async function toggleLectureShare(){await loungeStream?.toggle();if(loungeStream?.sharing&&dialog==='menu')closePanel(false);renderOnce=true}
function receiveLounge(m){
 if(m.type==='lounge-reset'){loungeStream?.reset();setLoungeChair(null);loungeDoorOpen=true;inside?.setLoungeDoor(true);return}
 if(m.type==='lounge-door'){loungeDoorOpen=m.open===true;inside?.setLoungeDoor(loungeDoorOpen);return}
 if(m.type==='lounge-denied'){notice(m.message);if(loungeStream?.sharing)loungeStream.reset();return}
 if(m.type==='lounge-chair'){if(m.id===multiplayer?.selfId)setLoungeChair(m.chair);loungeStream?.reconcile();return}
 if(m.type==='lounge-peers'){loungeStream?.reconcile();return}
 loungeStream?.receive(m)
}
function interaction(){
  if(!active||football?.active)return
  if(!indoor()&&footballDoor?.near(player))return {kind:'football',label:'⚽ افتح باب الملعب'}
  if(!indoor())return campusPrompt(player,registration)||studentNear(player)||club.nearby()
  if(loungeSeatId)return {kind:'lounge-stand',label:'انهض من الكرسي'}
  const virtualPos={...player,zone:floor}
  if(nearLoungeDoor(virtualPos))return {kind:'lounge-door',label:loungeDoorOpen?'إغلاق باب القاعة':'فتح باب القاعة'}
  const r=roomAt(player,floor)
  if(!r)return
  if(r.id===LOUNGE_ID){
    const occupied=new Set(multiplayer?.loungePeers?.map(p=>p.chair).filter(Boolean)||[])
    const chair=nearestLoungeChair(virtualPos,occupied)
    if(chair)return {kind:'lounge-chair',chair:chair.id,label:chair.id===LECTURER?'اجلس بمقعد المحاضر':'اجلس على الكرسي'}
    return
  }
  if(r.office){
    if(Math.abs(player.x-r.x)<1.75&&player.z>r.z-.12&&player.z<r.z+2.4)
      return {r,label:r.type==='registration'?'تحدّث مع موظفة التسجيل':'تحدّث مع موظف المالية'}
  }else if(player.z<r.z+4.22)return {r,label:(visited.has(r.id)?'مراجعة الدرس':'اجلس للمحاضرة')+' · '+r.id}
}
function currentSmartClass(){
  if(!active||!indoor()||football?.active)return null
  const r=roomAt(player,floor);if(!r||r.office)return null
  return inside.floor(floor).units.find(u=>u.r===r&&u.board)||null
}
function smartClass(){return dialog?null:currentSmartClass()}
function openSmartScreen(){
 const u=smartClass();if(!u||!smartScreen)return
 showPanel('smartScreen');smartScreen.open(u.board,u.r.name,u.r.id);renderOnce=true
}
function use(){
  if(dialog||pranks.game.ending)return
  const action=interaction()
  if(!action)return
  if(action.kind==='football')return enterFootball()
  if(action.kind==='lounge-door')return toggleLoungeDoor()
  if(action.kind==='lounge-chair')return requestLoungeChair(action.chair)
  if(action.kind==='lounge-stand')return requestLoungeChair(null)
  if(['cat','guitar','deskTech','pianist'].includes(action.kind))return club.use(action)
  if(action.student)return pranks.chat(action.student)
  if(action.kind){
    showPanel('campusTalk')
    talk(action.kind,registration,()=>closePanel(),notice)
    return
  }
  const {r}=action
  if(r.office)return openDesk(r.type)
  heldPosition={...player}
  const {seat,yaw}=inside.floor(floor).units.find(u=>u.r===r).seat
  if(r.id!==LOUNGE_ID){Object.assign(player,{x:r.x+seat[0],z:r.z+seat[1],yaw,pitch:.06});camera.position.set(player.x,floor*rise+1.15,player.z);camera.rotation.set(player.pitch,-yaw,0,'YXZ')}
  inside.update(floor,player,elapsed)
  showPanel('lesson');renderOnce=true
  lesson(r,()=>{
    if(registration.done&&registration.course.room===r.id){
      checkIn(r.id)
      $('stand').textContent='أكملت يومك الأول · استكشف الكلية'
      notice('مبروك! تمّ التسجيل وحضور المحاضرة')
    }
    objective()
  })
}
function openDesk(kind){
  if(dialog)closePanel(false)
  clearKeys();dialog='desk';sound.mute(true);sampleStart=frames=0
  releaseWalkLock()
  registration.open(kind)
}
function routeTo(target){
  return (indoor()?inside.floor(floor).guide:guide)(player,target)
}
function drawMap(large,path){
  if(indoor())indoorMap(player,floor,goal,large,path,visited)
  else map(player,goal,large,path,club.dots)
}
function locationLabel(){
  if(!indoor())return place(player)
  const r=roomAt(player,floor)
  if(r)return r.office?r.name:r.name+' · '+r.id
  return 'الطابق '+labels[floor]
}
function resolution(){
  let width=window.innerWidth,height=window.innerHeight
  const cap=quality==='high'?3320000:quality==='normal'?1330000:quality==='low'?680000:mobile?1250000:2460000
  const ratio=Math.min(devicePixelRatio,Math.sqrt(cap/(width*height)),quality==='high'?2:1.5)*pixelScale
  renderer.setPixelRatio(ratio)
  renderer.setSize(width,height,false)
  camera.aspect=width/height
  camera.fov=clamp(verticalFov+Math.max(0,1.35-camera.aspect)*22,52,92)
  camera.updateProjectionMatrix()
  renderOnce=true
}
function setQuality(){
  pixelScale=1;slow=fast=frames=sampleStart=0
  const size=quality==='high'||(quality==='auto'&&!mobile)?4096:quality==='low'?1024:2048
  if(sun.shadow.mapSize.width!==size){
    sun.shadow.mapSize.setScalar(Math.min(size,renderer.capabilities.maxTextureSize))
    sun.shadow.map?.dispose()
    sun.shadow.map=null
  }
  renderer.shadowMap.needsUpdate=true
  resolution()
}
// Require consecutive slow or fast samples before resizing the WebGL buffer.
// The HUD always stays at native display resolution.
function performanceSample(now){
  if(!sampleStart)sampleStart=now
  const interval=now-sampleStart
  if(interval<1000){frames++;return}
  const fps=frames*1000/interval
  sampleStart=now;frames=1
  if(!$('fps').hidden)$('fps').textContent=Math.round(fps)+' FPS'
  if(quality!=='auto'||interval>1800)return
  slow=fps<49?slow+1:0
  fast=fps>57?fast+1:0
  const next=slow>=2?Math.max(.64,pixelScale-.12):fast>=7?Math.min(1,pixelScale+.06):pixelScale
  if(next!==pixelScale){pixelScale=next;slow=fast=0;resolution()}
}
function door(dt){
  const open=Math.abs(player.z-2.9)<2.43&&Math.abs(player.x)<2.3
  if(open!==doorWasOpen && active)sound.door()
  doorWasOpen=open
  doorOpen=advance(doorOpen,+open,dt*1.55)
  for(let i=0;i<2;i++){
    const x=(i===0?-1:1)*(.72+1.44*(doorOpen*doorOpen*(3-2*doorOpen)))
    building.doors[i].position.x=x
    Object.assign(movingDoor[i],{x,z:2.924,w:1.44,d:.117})
  }
}
function resolve(list){
  const radius=playerRadius
  for(const o of list){
    const dx=player.x-o.x,dz=player.z-o.z,ax=o.w*.5,az=o.d*.5
    if(Math.abs(dx)>=ax+radius||Math.abs(dz)>=az+radius)continue
    const sx=dx-clamp(dx,-ax,ax),sz=dz-clamp(dz,-az,az),q=sx*sx+sz*sz
    if(q>radius*radius)continue
    if(q>0){
      const k=radius/Math.sqrt(q)-1;player.x+=sx*k;player.z+=sz*k
    }else if(ax-Math.abs(dx)<az-Math.abs(dz)) player.x=o.x+Math.sign(dx||1)*(ax+radius)
    else player.z=o.z+Math.sign(dz||1)*(az+radius)
  }
}
function groundAt(p){
  const {x,z}=p
  if(indoor())return surfaceHeight(p,floor)
  if(inCafe(p))return .038
  if(x>27&&x<51)return x>38.15&&x<39.85?.03:-.12
  if(Math.abs(x)<3&&z<4.32)return .09
  if(Math.abs(x)<1.28&&z<13.5)return .06
  return 0
}
function eye(dt,move){
  const p=player,{x,z}=p,height=groundAt(p)
  const crouch=key.has('KeyC')&&active
  p.ground=approach(p.ground,height-(crouch?.51:0),13,dt)
  p.walk+=move*3.78
  p.sway=approach(p.sway,headBob&&move>.002&&p.jump===0?1:0,13,dt)
  const offset=Math.cos(p.walk)*.011*p.sway
  camera.position.set(x+Math.cos(p.yaw)*offset,(pianoSeated||loungeSeatId?1.14:1.635)+p.ground+p.jump+.016*p.sway*Math.sin(p.walk*2),z+Math.sin(p.yaw)*offset)
  camera.rotation.set(p.pitch,-p.yaw,0,'YXZ')
  camera.updateMatrixWorld()
}
let returnPoint=8
function roadAccident(cause='traffic'){
  if(dialog||!active)return
  const crash=cause==='traffic'
  if(crash)sound.impact()
  returnPoint=crash?8:0
  $('roadDeath').classList.toggle('gag',!crash)
  $('deathTitle').textContent=crash?'توفّيت بحادث سير':cause==='bomb'?'طرت ويّا القصاصات!':'الطلقة رجعت عليك!'
  $('roadDeath').querySelector('p').textContent=crash?'تقدّمك محفوظ. انتبه للسيارات بالاتجاهين.':'انتهت الجولة · تقدّمك وحقيبتك محفوظين.'
  $('respawn').firstChild.textContent=crash?'ارجع للرصيف ':'ارجع للساحة '
  $('notice').classList.remove('on')
  showPanel('roadDeath')
  $('respawn').focus({preventScroll:true})
}
function respawn(){
  if(dialog!=='roadDeath')return
  pranks.game.equip(null)
  spawn(returnPoint)
  play()
  notice(returnPoint?'رجعت للرصيف يم البوابة الرئيسية':'رجعت للساحة · أغراضك بالحقيبة')
}
let nearRoad=false
function walk(dt){
  const k=s=>Number(key.has(s)), p=player
  if(pianoSeated||loungeSeatId){p.jump=p.dy=0;p.yaw+=((k('ArrowRight')-k('ArrowLeft'))*2.25+edgeTurn*horizontalGain)*dt;p.pitch=clamp(p.pitch+(k('PageUp')-k('PageDown'))*dt*1.3,-1.46,1.46);eye(dt,0);return}
  if(!active||pranks?.game.ending){eye(dt,0);return}
  const x=k('KeyD')-k('KeyA')+stickX
  const z=Math.max(k('KeyW'),k('ArrowUp'))-Math.max(k('KeyS'),k('ArrowDown'))-stickZ
  p.yaw+=((k('ArrowRight')-k('ArrowLeft'))*2.25+edgeTurn*horizontalGain)*dt
  p.pitch=clamp(p.pitch+(k('PageUp')-k('PageDown'))*dt*1.3,-1.46,1.46)
  const speed=k('KeyC')?1.5:k('ShiftLeft')||k('ShiftRight')?5.75:3.16
  const step=dt*speed/Math.max(1,Math.hypot(x,z))
  const lastX=p.x,lastZ=p.z
  if(indoor()&&!loungeDoorOpen&&Math.hypot(x,z)>.1&&nearLoungeDoor({...p,zone:floor})){
    loungeDoorOpen=true;inside?.setLoungeDoor(true)
    if(multiplayer?.connected)multiplayer.sendLounge({type:'lounge-door',open:true})
  }
  p.x+=step*(x*Math.cos(p.yaw)+z*Math.sin(p.yaw))
  p.z+=step*(x*Math.sin(p.yaw)-z*Math.cos(p.yaw))
  p.dy-=dt*14.62;p.jump=Math.max(0,p.jump+p.dy*dt)
  if(!p.jump)p.dy=0
  if(indoor()){
    resolve(inside.floor(floor).obstacles)
  }else{
    resolve(blocks);resolve(movingDoor);
    if(traffic.impact(p))return roadAccident()
    resolve(traffic.cars)
    const [west,north,east,south]=campusBounds
    p.x=clamp(p.x,west,east);p.z=clamp(p.z,north,south)
    const hazard=onLane(p)
    if(hazard&&!nearRoad)notice('انتبه للسيارات · الشارع باتجاهين')
    nearRoad=hazard
  }
  moveBetweenZones(lastX)
  const metres=Math.hypot(p.x-lastX,p.z-lastZ)
  eye(dt,metres)
  if(!muted)sound.update(dt,p,indoor()?[]:traffic.cars,p.jump===0?metres:0,indoor())
  checkTask()
}
let lastHead=NaN,lastMap=0,lastYaw=NaN,routeX=Infinity,routeZ=Infinity,routeGoal,route=[],metresText=''
function socialContext(){
 if(!active||football?.active||dialog||pianoSeated||pranks?.game.ending)return {artist:false,peer:null}
 return {artist:!indoor()&&club.nearMusician(),peer:multiplayer?.nearbyPeer()||null}
}
function onlineDuckAction(){
 // Only the local rubber-duck collectibles change color, never other avatars.
 if(!onlineDuckMode||!multiplayer?.connected||!active||dialog||indoor()||pianoSeated)return
 if(onlineDucks.count===onlineDucks.total){onlineDucks.reset();notice('جولة جديدة · لوّن البطّات');return}
 if(!onlineDucks.paintNearby(player)){notice('اقترب من بطّة حتى تلوّنها');return}
 sound.effect('duck');notice(onlineDucks.count===onlineDucks.total?'لوّنت كل البطّات!':'لوّنت بطّة · '+onlineDucks.count+' / '+onlineDucks.total)
}
function updateOnlineDuckActions(){
 if(!multiplayer?.connected)onlineDuckMode=false
 const enabled=onlineDuckMode&&active&&!dialog&&!indoor()&&!pianoSeated
 const b=$('onlineDuckPaint');b.hidden=!enabled||!(onlineDucks?.canPaint(player)||onlineDucks?.count===onlineDucks?.total)
 if(!b.hidden)b.textContent=onlineDucks.count===onlineDucks.total?'🦆 جولة جديدة':'🎨 لوّن البطّة · '+onlineDucks.count+'/'+onlineDucks.total
}
function updateSocialActions(){
 const {artist,peer}=socialContext();$('socialActions').hidden=!artist&&!peer
 $('socialClap').hidden=!artist;$('socialWave').hidden=!artist&&!peer
}
function socialGesture(kind){
 const {artist,peer}=socialContext(),now=performance.now()
 if(now-lastEmote<2400)return
 if(kind==='clap'&&!artist||kind==='wave'&&!artist&&!peer)return
 const target=kind==='clap'||!peer?'musician':peer.id
 if(multiplayer?.connected&&!multiplayer.sendGesture(kind,target))return notice('تعذّر إرسال الحركة')
 lastEmote=now;firstPersonGestures?.play(kind)
 if(kind==='clap'){sound.clap();notice('صفّقت للعازف')}else notice( target==='musician'?'حيّيت العازف':'حيّيت '+peer.name)
}
function hud(){
  const p=player,target=goal
  if(multiplayer?.connected){$('kitBar').hidden=false;$('held').textContent='الحقيبة';$('gear').setAttribute('aria-label','حقيبة الطالب')}
  else $('kitBar').hidden=!registration.gearCount
  if(p.yaw!==lastHead){
    heading(p.yaw);lastHead=p.yaw
  }
  if(elapsed-lastMap>.033||lastMap===0||target!==routeGoal){
    const moved=Math.abs(p.x-routeX)+Math.abs(p.z-routeZ)>.092||target!==routeGoal
    if(moved){
      routeX=p.x;routeZ=p.z;routeGoal=target
      route=routeTo(target)
      const loc=$('location').lastElementChild,label=locationLabel()
      if(loc.textContent!==label)loc.textContent=label
    }
    if(moved||lastYaw!==p.yaw||club.radarActive){
      drawMap(false,route)
      lastYaw=p.yaw
    }
    lastMap=elapsed
    const nameplate=$('rodyLabel'),marker=active&&!indoor()?club.aimRody(camera):null;nameplate.hidden=!marker;if(marker){nameplate.textContent=club.pianistName;nameplate.style.left=`${marker.x*100}%`;nameplate.style.top=`${marker.y*100}%`}
    updateSocialActions();updateOnlineDuckActions()
    const action=interaction()
    const button=$('use')
    const classroom=smartClass();smartScreen?.updateClass(classroom);$('smartOpen').hidden=!classroom
    $('smartOpenLabel').textContent=smartScreen?.hasShared?'🖥 مشاهدة العرض المشترك':'🖥 شاشة ذكية'
    $('loungeWatch').hidden=!loungeSeatId;$('loungeFullWatch').hidden=!canFullWatch();
    if(loungeWatching==='full'&&!canFullWatch())setLoungeWatch(false);
    $('loungeWatchLabel').textContent=loungeSeatId===LECTURER?'إخفاء الأزرار':'مشاهدة من المقعد';
    $('loungeShare').hidden=loungeSeatId!==LECTURER||!multiplayer?.connected;$('loungeShareLabel').textContent=loungeStream?.sharing?(loungeStream.sharingAudio?'إيقاف العرض · 🔊':'إيقاف العرض · بدون صوت'):'مشاركة شاشة المحاضر'
    if(button.hidden===!!action)button.hidden=!action
    if(action&&button.lastElementChild.textContent!==action.label)button.lastElementChild.textContent=action.label
    if(active&&!touchMode){
      const hint=$('dragTip')
      hint.classList.toggle('on',fallbackTip&&!action)
      if(fallbackTip&&!hint.textContent)hint.textContent='انقر داخل المشهد لتثبيت الماوس'
    }
  }
  if(!target)return
  // Guide players through the actual opening when the fence or door is
  // between them and the destination, even if the destination is closer.
  let marker=target
  if(indoor()){
    // Mark the first visible bend on the walkable route, not a point behind a wall.
    const turn=route.find(([x,z])=>Math.hypot(x-p.x,z-p.z)>1.46)
    if(turn)marker={x:turn[0],z:turn[1],y:Math.abs(turn[0]-target.x)<.05&&Math.abs(turn[1]-target.z)<.05?target.y:1.18}
    if(target.stairs&&p.z>.8&&Math.abs(p.x-target.x)<1.28)
      marker={x:target.stairs===1?stairs.down:stairs.up,z:stairs.landing,y:target.y}
    else if(p.z>stairs.base&&Math.abs(p.x-stairs.center)<2.2&&Math.abs(marker.z-p.z)>2)
      marker={x:p.x<stairs.center?stairs.up:stairs.down,z:-3.46,y:1.16}
  }else if(route.length>2&&(p.z>25||p.z<2||target===tasks[2]||p.x>=23.5||registration.tea==='ordered'||registration.tea==='carrying')){
    const bend=route.find(([x,z])=>Math.hypot(x-p.x,z-p.z)>1.82)
    if(bend)marker={x:bend[0],z:bend[1],y:1.18}
  }
  const dx=marker.x-p.x,dz=marker.z-p.z
  const dist=Math.hypot(dx,dz),front=dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw)
  dot.set(marker.x,marker.y+(floor||0)*rise,marker.z).project(camera)
  const node=$('beacon')
  const hidden=dist<(indoor()?1.25:1.8) || (target===tasks[0]&&p.z<4.55&&p.z> -8.32&&Math.abs(p.x)<1.46)
  if(node.hidden!==hidden)node.hidden=hidden
  if(hidden)return
  const left=front>0?(dot.x+1)*.5:dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw)>0?.95:.05
  const bx=clamp(left,.062,.938)*innerWidth,by=(front<=0?.48:clamp(.5-dot.y*.5,.23,.73))*innerHeight
  node.style.transform='translate3d('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px,0) translate(-50%,-50%)'
  const value=Math.round(dist)+' م'
  if(value!==metresText){node.lastElementChild.textContent=value;metresText=value}
}
function wakeAudio(){
  if(!muted)sound.resume()
  sound.mute(muted||!!dialog)
}
function releaseWalkLock(){walkUnlockUntil=performance.now()+850;lockEpoch++;lockPending=false;walkHadLock=false;try{if(document.pointerLockElement===game)document.exitPointerLock()}catch{}}
function notePointer(e){
 if(e.pointerType==='touch'||e.pointerType==='pen'){touchMode=true;document.body.classList.add('touch-walking');edgeTurn=0;if(!arcade?.active&&(document.pointerLockElement===game||lockPending))releaseWalkLock()}
 else if(e.pointerType==='mouse'&&!e.sourceCapabilities?.firesTouchEvents&&!matchMedia('(pointer:coarse)').matches){touchMode=false;document.body.classList.remove('touch-walking')}
}
async function lockMouse(){
  if(touchMode||document.pointerLockElement===game||lockPending||dialog||arcade?.active)return
  if(typeof game.requestPointerLock!=='function'){fallbackTip=true;return}
  const epoch=++lockEpoch;lockPending=true
  try{
    try{await game.requestPointerLock({unadjustedMovement:true})}catch{if(epoch===lockEpoch&&!touchMode&&!dialog&&active&&!arcade?.active)await game.requestPointerLock()}
  }catch{if(epoch===lockEpoch)fallbackTip=true}
  finally{if(epoch===lockEpoch){lockPending=false;if(document.pointerLockElement!==game)fallbackTip=true}}
  if(epoch!==lockEpoch||touchMode||dialog){if(!arcade?.active&&document.pointerLockElement===game)releaseWalkLock()}
}
function enterFootball(){
  if(football?.active||footballEntering||!footballDoor?.near(player)||indoor()||dialog)return
  if(!multiplayer?.connected){notice('اتصل بالأونلاين حتى تدخل الملعب');return}
  footballEntering=true;footballDoor.open();notice('⚽ تفضّل إلى ملعب الأونلاين')
  const save={...player}
  setTimeout(()=>{
    footballEntering=false;footballDoor.close()
    if(!active||dialog||!multiplayer?.connected||!footballDoor.near(player))return
    releasePianoSeat();club.stop();pranks.game.clear();pranks.game.equip(null);onlineDuckMode=false
    footballReturn=save;clearKeys();football.enter();smartScreen?.hideWorld();$('use').hidden=true;$('smartOpen').hidden=true;$('socialActions').hidden=true;$('onlineDuckPaint').hidden=true
    football.walk(0,key,0,0,0,horizontalGain);renderOnce=true
  },390)
}
function exitFootball(relock=true){
 if(!football?.active)return
 football.leave();clearKeys();if(footballReturn)Object.assign(player,footballReturn);footballReturn=null
 if(camera)eye(0,0);renderOnce=true
 if(relock)notice('رجعت إلى ساحة الجامعة')
}
function setPianoSeat(holder,self){
  club.setSeat(holder,self)
  if(self&&!pianoSeated){
    seatedReturn={x:player.x,z:player.z,yaw:player.yaw,pitch:player.pitch,ground:player.ground};pianoSeated=true
    player.x=rody.x;player.z=rody.z;player.yaw=Math.PI-rody.yaw;player.pitch=-.25;player.jump=player.dy=0;clearKeys();eye(0,0);notice('رودي سلّمك البيانو · اعزف بنفسك');openLiveInstrument()
  }else if(!self&&pianoSeated){
    liveInstrument?.releaseAll();if(dialog==='livePianoPanel')closePanel(false);pianoSeated=false;if(seatedReturn)Object.assign(player,seatedReturn);seatedReturn=null;clearKeys();eye(0,0)
  }
}
function openLiveInstrument(){if(!pianoSeated)return;showPanel('livePianoPanel');sound.resume();sound.mute(muted)}
function releasePianoSeat(){if(pianoSeated){liveInstrument?.releaseAll();multiplayer?.requestSeat(false);setPianoSeat(null,false)}}
function play(lock=!touchMode,joinPublic=true){
  const first=!active;closePanel(false);active=true;$('launch').hidden=true
  document.body.classList.add('playing')
  if(lock&&!touchMode)lockMouse()
  wakeAudio()
  if(first&&joinPublic)multiplayer?.autoPublic()
}
function clearKeys(){
  key.clear();const aim=lookDrag.clear(),stick=stickFinger;stickFinger=null;stickX=stickZ=edgeTurn=0;
  safeRelease(game,aim);safeRelease($('stick'),stick);$('stick').firstElementChild.style.transform=''
}
function showPanel(id){
  setLoungeWatch(false);smartScreen?.hideWorld()
  if(dialog==='smartScreen'&&id!=='smartScreen')smartScreen?.close()
  $('smartOpen').hidden=true;$('loungeShare').hidden=true
  if(football?.active&&!['menu','onlinePanel'].includes(id)){exitFootball(false)}
  clearKeys();firstPersonGestures?.clear();$('socialActions').hidden=true;$('onlineDuckPaint').hidden=true;if(dialog)$(dialog).hidden=true
  dialog=id;$(id).hidden=false;sound.mute(true);sampleStart=frames=0
  releaseWalkLock()
  if(id==='mapScreen'){
    drawMap(true,routeTo(goal))
    $('progress').textContent='الحضور  '+visited.size+' من '+lessons.length+'   ·   '+$('goal').textContent
    for(const el of $('floors').children)el.classList.toggle('here',floor===Number(el.dataset.floor))
  }
}
function closePanel(relock=true){
  if(!dialog)return
  if(dialog==='smartScreen')smartScreen?.close()
  if(dialog==='desk')return registration.close()
  if(dialog==='locationMarker')locationMarker?.cancel()
  if(dialog==='livePianoPanel')liveInstrument?.releaseAll()
  if(dialog==='lesson'){
    Object.assign(player,heldPosition);heldPosition=null;eye(0,0)
  }
  $(dialog).hidden=true;dialog=null
  if(active&&relock)play()
}
function toggleMute(){
  muted=!muted;$('soundSetting').checked=!muted
  $('volume').classList.toggle('muted',muted)
  if(!muted&&!dialog)wakeAudio()
  sound.mute(muted||!!dialog)
  saveOptions()
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{notice('وضع ملء الشاشة غير متاح في هذا المتصفح')}
}
function look(dx,dy,touch=false){
 if(arcade?.active)return
  // Relative mouse motion is already a distance, independent of frame rate.
  const scale=touch?.00455:.00215
  player.yaw+=dx*scale*horizontalGain
  player.pitch=clamp(player.pitch-dy*scale*verticalGain,-1.46,1.46)
}
const optionsKey='uot.campus.controls.v2'
function saveOptions(){
  try{
    localStorage.setItem(optionsKey,JSON.stringify({quality,muted,headBob,showFPS:!$('fps').hidden,
      sense:$('sense').value,vertical:$('vertical').value,fov:$('fov').value}))
  }catch{}
}
function readOptions(){
  let options={}
  try{options=JSON.parse(localStorage.getItem(optionsKey))||{}}catch{}
  if(['auto','low','normal','high'].includes(options.quality))quality=options.quality
  muted=!!options.muted;headBob=options.headBob!==false
  $('volume').classList.toggle('muted',muted)
  $('soundSetting').checked=!muted;$('bob').checked=headBob
  $('showFPS').checked=!!options.showFPS;$('fps').hidden=!options.showFPS
  const read=()=>{
    horizontalGain=Number($('sense').value)/100;verticalGain=Number($('vertical').value)/100
    verticalFov=Number($('fov').value)
    for(const id of ['sense','vertical','fov'])$(id).nextElementSibling.value=$(id).value+(id==='fov'?'°':'%')
  }
  for(const id of ['sense','vertical','fov']){
    if(options[id]!=null)$(id).value=options[id]
    $(id).oninput=()=>{
      read();saveOptions()
      if(id==='fov'){
        camera.fov=clamp(verticalFov+Math.max(0,1.35-camera.aspect)*22,52,92)
        camera.updateProjectionMatrix();renderOnce=true
      }
    }
  }
  read()
}
function openLocationMarker(){if(!ready||dialog||arcade?.active||pranks.game.ending)return;if(!active)play(false);locationMarker?.open()}
function inputs(){
  applyShortcutBadges(document)
  $('socialWave').onclick=()=>socialGesture('wave');$('socialClap').onclick=()=>socialGesture('clap')
  if(mobile)$('showWallet').textContent='محفظة الطالب'
  $('play').onclick=e=>{notePointer(e);play(!touchMode)}
  $('offlineLaunch').onclick=e=>{notePointer(e);multiplayer?.leave();play(!touchMode,false)}
  $('use').onclick=use
  $('smartOpen').onclick=openSmartScreen
  $('loungeWatch').onclick=()=>setLoungeWatch('seat')
  $('loungeFullWatch').onclick=()=>setLoungeWatch('full')
  $('lectureViewerBack').onclick=()=>{setLoungeWatch(false);if(!touchMode)lockMouse()}
  $('lectureViewerRotate').onclick=()=>smartScreen?.rotateViewer()
  $('lectureViewerSound').onclick=()=>smartScreen?.toggleWorldSound()
  $('loungeShare').onclick=toggleLectureShare
  $('smartWorldSound').onclick=()=>{if(!smartScreen?.toggleWorldSound())openSmartScreen()}
  $('respawn').onclick=respawn
  $('showWallet').onclick=$('wallet').onclick=()=>openDesk('wallet')
  $('switchStory').onclick=()=>{
    touring=!touring;task=0;objective();play();checkTask()
  }
  labels.forEach((label,i)=>{
    const button=document.createElement('button')
    button.textContent=label;button.dataset.floor=i
    button.onclick=()=>{warp(i);play();checkTask()}
    $('floors').append(button)
  })
  $('volume').onclick=toggleMute
  $('soundSetting').onchange=toggleMute
  $('pause').onclick=()=>showPanel('menu')
  $('fullscreen').onclick=fullscreen
  $('viewMap').onclick=$('mapButton').onclick=()=>showPanel('mapScreen')
  $('resume').onclick=()=>play()
  $('reset').onclick=()=>{
    if(registration.state!=='register'||visited.size||registration.hasExtras||club.extras)showPanel('confirmReset')
    else restart()
  }
  $('newGame').onclick=restart
  function restart(){
    multiplayer?.leave();multiplayer?.resetAuto();clearStudy();club.reset();registration.reset();pranks.reset();touring=false
    spawn(0);task=0;objective();clearKeys();closePanel(false)
    doorOpen=0;doorWasOpen=false;active=false
    $('launch').hidden=false;document.body.classList.remove('playing','immersive');sound.mute(true)
    $('notice').classList.remove('on')
    $('dragTip').classList.remove('on')
  }
  $('quality').value=quality
  $('quality').onchange=e=>{quality=e.target.value;setQuality();saveOptions()}
  $('bob').onchange=e=>{headBob=e.target.checked;saveOptions()}
  $('showFPS').onchange=e=>{$('fps').hidden=!e.target.checked;saveOptions()}
  for(const el of document.querySelectorAll('[data-close]'))el.onclick=()=>closePanel()
  for(const el of document.querySelectorAll('[data-spawn]'))el.onclick=()=>{
    spawn(Number(el.dataset.spawn));play()
  }
  for(const el of document.querySelectorAll('.overlay'))el.onclick=e=>{if(e.target===el&&dialog!=='roadDeath')closePanel()}
  window.addEventListener('pointerdown',notePointer,true)
  document.addEventListener('pointerlockchange',()=>{
    if(arcade?.active)return;edgeTurn=0
    if(document.pointerLockElement===game){
      if(touchMode||dialog){releaseWalkLock();return}
      walkHadLock=true;lockedAt=performance.now();lockPending=false;fallbackTip=false;safeRelease(game,lookDrag.clear());return
    }
    const had=walkHadLock;walkHadLock=false;lockPending=false
    if(loungeWatching)return
    if(pauseAfterUnlock({hadLock:had,active,dialog,touch:touchMode,arcade:arcade?.active,now:performance.now(),ignoreUntil:Math.max(walkUnlockUntil,ignoreDriveUnlockUntil)}))showPanel('menu')
    else if(active&&!dialog&&!touchMode)fallbackTip=true
  })
  document.addEventListener('pointerlockerror',()=>{if(document.pointerLockElement!==game&&!touchMode){lockPending=false;fallbackTip=true}})
  document.addEventListener('mousemove',e=>{
    if(!active||dialog||touchMode||arcade?.active||loungeWatching)return
    if(document.pointerLockElement===game){
      if(e.isTrusted&&performance.now()-lockedAt<220&&Math.hypot(e.movementX,e.movementY)>100)return
      look(e.movementX,e.movementY)
    }else if(!lockPending&&fallbackTip){
      edgeTurn=0;if(e.target!==game||e.sourceCapabilities?.firesTouchEvents)return
      look(e.movementX,e.movementY)
      const margin=Math.min(innerWidth*.06,65)
      edgeTurn=clamp((e.clientX-innerWidth+margin)/margin,0,1)*2-clamp((margin-e.clientX)/margin,0,1)*2
    }
  })
  game.onpointerleave=()=>{edgeTurn=0};game.oncontextmenu=e=>e.preventDefault()
  game.addEventListener('pointerdown',e=>{
    if(arcade?.active||dialog||!ready)return
    if(loungeWatching){if(e.pointerType==='touch'||e.pointerType==='pen'){e.preventDefault();setLoungeWatch(false)}return}
    if(e.pointerType==='touch'||e.pointerType==='pen'){
      e.preventDefault();notePointer(e);if(!active)play(false);
      if(lookDrag.begin(e.pointerId,e.clientX,e.clientY,{replace:e.isPrimary===true}))safeCapture(game,e.pointerId);return
    }
    if(e.pointerType==='mouse'&&e.button===0&&document.pointerLockElement===game&&active){if(football?.active)return;if(!multiplayer?.connected)pranks.game.fire();return}
    if(!active||!document.pointerLockElement)play(!touchMode)
  },{passive:false})
  // Listen at window level too: Android can lose capture when another finger lands
  // on a HUD button, or when a touch stream is cancelled by the OS.
  window.addEventListener('pointermove',e=>{
    if(arcade?.active||dialog||!active||!touchMode||!['touch','pen'].includes(e.pointerType))return
    if(lookDrag.id===null&&e.target===game&&e.buttons>0&&e.pointerId!==stickFinger){lookDrag.begin(e.pointerId,e.clientX,e.clientY);return}
    const delta=lookDrag.move(e.pointerId,e.clientX,e.clientY);if(!delta)return
    if(e.cancelable)e.preventDefault();look(delta.dx,delta.dy,true)
  },{passive:false,capture:true})
  const endLook=e=>{if(lookDrag.end(e.pointerId))safeRelease(game,e.pointerId)}
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,endLook,true)
  game.addEventListener('lostpointercapture',e=>lookDrag.end(e.pointerId))
  window.addEventListener('keydown',e=>{
    if(arcade?.active||e.altKey||e.ctrlKey||e.metaKey||!ready)return
    if(!active&&e.target?.closest?.('#launch select,#launch button'))return
    const c=e.code,editable=!!e.target?.closest?.('input,textarea,select,[contenteditable=true]')
    if(editable&&c!=='Escape')return
    if(loungeWatching){
      if(!e.repeat&&(c==='KeyH'||c==='Escape')){e.preventDefault();setLoungeWatch(false);if(c==='KeyH'&&!touchMode)lockMouse()}
      else if(!e.repeat&&(c==='Digit9'||c==='Numpad9')){e.preventDefault();setLoungeWatch(loungeWatching==='full'?(loungeSeatId?'seat':false):'full')}
      else if(!e.repeat&&c==='KeyR'&&loungeWatching==='full'){e.preventDefault();smartScreen?.rotateViewer()}
      else if(!e.repeat&&c==='Digit7'){e.preventDefault();smartScreen?.toggleWorldSound()}
      else if(!e.repeat&&(c==='Digit8'||c==='Numpad8')&&loungeSeatId===LECTURER&&loungeStream?.sharing){e.preventDefault();toggleLectureShare()}
      return
    }
    if(!dialog&&active&&!e.repeat&&loungeSeatId&&c==='KeyH'){e.preventDefault();setLoungeWatch('seat');return}
    if(!dialog&&active&&!e.repeat&&(c==='Digit9'||c==='Numpad9')&&canFullWatch()){e.preventDefault();setLoungeWatch('full');return}
    const trigger=id=>{e.preventDefault();return clickShortcut(document,id)}
    if(!dialog&&active&&football?.active){
      const footballButton=footballShortcutButtons[c]
      if(footballButton){e.preventDefault();if(!e.repeat)clickShortcut(document,footballButton);return}
      if(c==='KeyT'||c==='KeyC'||c==='KeyQ'){e.preventDefault();return}if(['KeyN','KeyL','KeyB','KeyM','KeyK','KeyY','KeyX','KeyZ'].includes(c))return}
    if(dialog==='droneFlight'){if(c==='Escape'){e.preventDefault();markerFlight?.close()}return}
    if(dialog==='livePianoPanel'){if(c==='Escape'){e.preventDefault();closePanel(false)}else if(!e.repeat&&instrumentShortcutButtons[c])trigger(instrumentShortcutButtons[c]);return}
    if(dialog==='onlinePanel'){
      if(c==='Escape'||c==='KeyO'){e.preventDefault();closePanel(false)}
      else if(!e.repeat&&onlineShortcutButtons[c])trigger(onlineShortcutButtons[c])
      return
    }
    if(dialog==='pianoPanel'){
      if(c==='Escape'){e.preventDefault();closePanel()}
      else if(!e.repeat&&pianoShortcutButtons[c])trigger(pianoShortcutButtons[c])
      else if(!e.repeat&&/^Digit[1-3]$/.test(c)){e.preventDefault();document.querySelectorAll('#pianoTracks .piano-track')[Number(c.slice(-1))-1]?.click()}
      return
    }
    if(dialog==='smartScreen'){if(c==='Escape'){e.preventDefault();closePanel(false)}return}
    if(!dialog&&active&&!e.repeat&&(c==='Digit8'||c==='Numpad8')&&loungeSeatId===LECTURER){e.preventDefault();toggleLectureShare();return}
    if(!dialog&&active&&!e.repeat&&(c==='Digit7'||c==='Numpad7')&&smartClass()&&!$('smartWorldSound').hidden){e.preventDefault();if(!smartScreen?.toggleWorldSound())openSmartScreen();return}
    if(!dialog&&active&&!e.repeat&&(c==='Digit6'||c==='Numpad6')&&smartClass()){e.preventDefault();openSmartScreen();return}
    if(dialog==='locationMarker'){if(c==='Escape'){e.preventDefault();closePanel()}return}
    if(e.repeat)return
    if(dialog==='roadDeath'){
      if(c==='KeyR'||c==='Enter'||c==='Space'){e.preventDefault();respawn()}
      return
    }
    if(dialog==='studentBag'){if(c==='Escape'||c==='KeyQ'){e.preventDefault();closePanel()}return}
    if(dialog==='whisper'||dialog==='satchel'){
      if(c==='Escape'||(dialog==='satchel'&&c==='KeyQ')){e.preventDefault();closePanel()}
      return
    }
    if(dialog==='desk'||pranks.game.ending)return
    if(!dialog&&!e.repeat){
      if(active&&multiplayer?.connected&&c==='KeyQ'){e.preventDefault();showPanel('studentBag');return}
      if(!active&&c==='Enter'){e.preventDefault();play(true);return}
      if(!active&&c==='KeyI'){e.preventDefault();multiplayer?.leave();play(true,false);return}
      if(walkShortcutButtons[c]){trigger(walkShortcutButtons[c]);return}
      if(c==='KeyJ'){e.preventDefault();if(multiplayer?.connected)clickShortcut(document,'onlineListenHud');else multiplayer?.open();return}
      if(c==='KeyV'){e.preventDefault();if(multiplayer?.connected)clickShortcut(document,'onlineVoiceHud');else multiplayer?.open();return}
      if(c==='KeyK'){e.preventDefault();if(pianoSeated)openLiveInstrument();else {const a=club.nearby();if(a?.kind==='pianist')club.use(a);else notice('اقترب من البيانو حتى تعزف')}return}
    }
    if(dialog==='menu'&&c==='KeyB'){e.preventDefault();openDesk('wallet');return}
    if(c==='Escape'||c==='KeyP'){
      if(dialog)closePanel()
      else showPanel('menu')
      return
    }
    if(dialog==='lesson'||dialog==='confirmReset'||dialog==='terminal'||dialog==='campusTalk')return
    if(!dialog&&active&&multiplayer?.connected&&c==='KeyT'&&onlineDuckMode){e.preventDefault();onlineDuckAction();return}
    if(!dialog&&active&&!multiplayer?.connected&&c==='KeyT'&&pranks.game.held==='blaster'){pranks.game.fire();return}
    if(!dialog&&active&&!multiplayer?.connected&&/^(KeyQ|KeyT|Digit[0-4])$/.test(c))return pranks.key(c)
    if(c==='KeyE'&&!dialog){e.preventDefault();return use()}
    if(c==='KeyN'&&!dialog){e.preventDefault();return phone?.open()}
    if(c==='KeyL'&&!dialog){e.preventDefault();return openLocationMarker()}
    if(c==='KeyB'&&!dialog)return openDesk('wallet')
    if(c==='KeyM'){
      if(dialog==='mapScreen')closePanel()
      else showPanel('mapScreen')
      return
    }
    if(c==='KeyF')return fullscreen()
    if(dialog)return
    if(c==='KeyH'&&active){document.body.classList.toggle('immersive');return}
    if(['Space','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','KeyC'].includes(c)){
      e.preventDefault();if(!active)play(true)
    }
    if(c==='Space'&&!player.jump)player.dy=4.57
    key.add(c)
  })
  window.addEventListener('keyup',e=>key.delete(e.code))
  window.addEventListener('blur',()=>{clearKeys();if(arcade?.active)return;if(active&&!dialog&&!touchMode&&walkHadLock)showPanel('menu')})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();if(!arcade?.active&&document.pointerLockElement===game)releaseWalkLock()}})
  const stick=$('stick')
  function moveStick(e){if(stickFinger!==e.pointerId)return;if(e.cancelable)e.preventDefault();const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,z=e.clientY-r.y-r.height*.5,l=Math.max(r.width*.34,Math.hypot(x,z));stickX=x/l;stickZ=z/l;stick.firstElementChild.style.transform='translate('+stickX*r.width*.32+'px,'+stickZ*r.width*.32+'px)'}
  function endStick(e){if(stickFinger!==e.pointerId)return;stickFinger=null;stickX=stickZ=0;stick.firstElementChild.style.transform='';safeRelease(stick,e.pointerId)}
  stick.addEventListener('pointerdown',e=>{if(dialog||arcade?.active||stickFinger!==null)return;e.preventDefault();notePointer(e);stickFinger=e.pointerId;safeCapture(stick,e.pointerId);moveStick(e)},{passive:false})
  window.addEventListener('pointermove',moveStick,{passive:false,capture:true})
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,endStick,true);stick.addEventListener('lostpointercapture',endStick)
  $('jump').onpointerdown=e=>{if(active&&!dialog&&!arcade?.active){e.preventDefault();if(!player.jump)player.dy=4.57}}
  let runId=null;$('run').onpointerdown=e=>{if(!active||dialog||arcade?.active)return;e.preventDefault();runId=e.pointerId;key.add('ShiftLeft');safeCapture($('run'),e.pointerId)}
  const endRun=e=>{if(runId!==e.pointerId)return;runId=null;key.delete('ShiftLeft');safeRelease($('run'),e.pointerId)};for(const name of ['pointerup','pointercancel'])window.addEventListener(name,endRun,true);$('run').addEventListener('lostpointercapture',endRun)
  window.addEventListener('resize',resolution)
}
let previous=0
function tick(now){
  const dt=clamp((now-previous)/1000,.001,.085);previous=now
  requestAnimationFrame(tick)
  // Update light and the clock even when movement is paused. No extra animation network traffic.
  if(campusLighting&&now-lastLightAt>250){lastLightAt=now;campusLighting.update()}
  if(arcade?.active){arcade.frame(dt);return}
  if(dialog==='droneFlight'){if(renderOnce){markerFlight?.invalidate();renderOnce=false}markerFlight?.frame(dt);return}
  if(football?.active){
    if(!multiplayer?.connected){exitFootball(false)}
    else{
      football.frame(dt,now)
      if(!dialog)football.walk(dt,key,stickX,stickZ,edgeTurn,horizontalGain)
      if(!dialog||renderOnce){if(camera.parent!==football.scene)football.scene.add(camera);multiplayer.frame(dt,scene,FOOTBALL.zone,football.teams,SPORT_VIEW);renderer.render(football.scene,camera);renderOnce=false}
      return
    }
  }
  if(dialog&&!renderOnce)return
  if(!dialog){
    performanceSample(now)
    elapsed+=dt
    const steps=Math.ceil(dt/.022)
    for(let i=0;i<steps;i++){
      if(!indoor()){
        traffic.update(elapsed,dt/steps,player)
        door(dt/steps)
      }
      walk(dt/steps)
      if(dialog)break
    }
    if(indoor())inside.update(floor,player,elapsed)
    else{
      club.update(elapsed,dt,active,muted)
      animateSite(elapsed,dt,player)
      traffic.prepare(camera)
    }
    hud()
  }
  const world=indoor()?inside.scene:scene
  firstPersonGestures?.frame(now)
  if(camera.parent!==world)world.add(camera)
  if(multiplayer?.connected&&pranks.game.held)pranks.game.equip(null)
  if(!dialog){pranks.game.update(dt,elapsed,world);onlineDucks?.update(elapsed,onlineDuckMode&&!!multiplayer?.connected&&!indoor())}
  football?.frame(dt,now,!!multiplayer?.connected)
  multiplayer?.frame(dt,world,floor??-1,football?.teams,!indoor()?SPORT_VIEW:null,!!loungeWatching)
  renderer.render(world,camera)
  smartScreen?.frame(camera,game.clientWidth,game.clientHeight,!dialog&&indoor())
  renderOnce=false
}
async function init(){
  renderer=new T.WebGLRenderer({canvas:game,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  scene=new T.Scene()
  scene.fog=new T.FogExp2(0xecdac1,.009)
  camera=new T.PerspectiveCamera(62,1,.042,275)
  const startPoint=entryLinks.get(location.hash)??0
  spawn(startPoint);const sky=skyDome(scene)
  const ambient=new T.HemisphereLight(0xdfefff,0xdac6b1,1.72);scene.add(ambient)
  sun=new T.DirectionalLight(0xfff5e9,3.22)
  sun.position.set(42,54,46);sun.target.position.set(10,0,11)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:52,bottom:-62,near:.3,far:145})
  sun.shadow.normalBias=.031;sun.shadow.bias=-.000125
  scene.add(sun,sun.target)
  // Soft decorative nighttime fill, without additional shadow maps.
  const nightFill=new T.DirectionalLight(0xffe3bb,0)
  nightFill.position.set(-5,7,12);scene.add(nightFill)
  readOptions()
  setQuality()
  const textures=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
  const m=makeMaterials();materials=m
  building=college(scene,solid,m)
  campusLighting=createCampusLighting({sky,sun,ambient,nightFill,fog:scene.fog,building,materials:m,clock:$('campusTime'),onTime:t=>{inside?.setNight(t.night);phone?.setTime(t.label)}});campusLighting.update()
  club=createClub({scene,blocks,solid,sound,player,notice,show:showPanel,close:()=>closePanel(),refresh:objective,multiplayer:()=>multiplayer,canHear:()=>!indoor(),openInstrument:openLiveInstrument})
  animateSite=site(scene,solid,m)
  footballDoor=createFootballDoor(scene)
  bakeCourtyard(scene,blocks)
  traffic=buildStreet(scene,solid)
  club.load()
  guide=createCampusGuide(blocks,tasks[0],tasks[2])
  await Promise.all([textures,document.fonts.ready])
  registration=createRegistration({
    onChange:objective,
    onClose:()=>{dialog=null;if(active)play()}
  })
  pranks=createPranks({
    scene,camera,player,sound,notice,mobile,groundAt,student:registration,
    canEquip:()=>!multiplayer?.connected,
    canPlay:()=>active&&!dialog&&!multiplayer?.connected&&!pranks.game.ending,
    obstacles:()=>indoor()?inside.floor(floor).obstacles:[...blocks,...movingDoor,...traffic.cars],
    show:showPanel,close:closePanel,onOut:roadAccident
  })
  const originalBag=$('gear').onclick
  $('gear').onclick=()=>{if(active&&!dialog&&multiplayer?.connected&&!football?.active)showPanel('studentBag');else originalBag?.()}
  $('studentBagPhone').onclick=()=>{closePanel(false);phone?.open()}
  $('studentBagWallet').onclick=()=>{closePanel(false);openDesk('wallet')}
  $('studentBagMap').onclick=()=>{closePanel(false);showPanel('mapScreen')}
  onlineDucks=createDucks(scene,{painting:true})
  $('onlineDuckPaint').onclick=onlineDuckAction
  $('colorPrank').onclick=()=>{
    if(!ready||arcade?.active||dialog)return
    if(multiplayer?.connected){
      pranks.game.equip(null);onlineDuckMode=!onlineDuckMode
      if(onlineDuckMode){onlineDucks.reset();notice('🎨 تحدي الألوان · اقترب من بطّة واضغط لوّن البطّة أو T')}
      else notice('تم إيقاف تحدي الألوان')
      updateOnlineDuckActions();return
    }
    if(!active)play(false,false)
    pranks.game.equip(pranks.game.held==='blaster'?null:'blaster');notice(pranks.game.held?'مسدس ألوان للمقالب · الأهداف بطّات فقط':'تم إخفاء الألوان')
  };
  const markerWorld=()=>indoor()?inside.scene:scene;
  const renderInspection=c=>{const world=markerWorld();if(!indoor())traffic.prepare(c);renderer.render(world,c)};
  markerFlight=createInspectionFlight({root:$('droneFlight'),source:()=>camera,world:markerWorld,outdoors:()=>!indoor(),render:renderInspection,show:showPanel,back(){locationMarker.returnFlight();renderInspection(camera)},onShot(result){locationMarker.acceptFlight(result);renderInspection(camera)},
   capture(c){const world=markerWorld();renderInspection(c);const pick=pickLocation(world,c);if(pick.hit?.distance>7)pick.hit=null;
    const data=markerData({player,floor,area:locationLabel(),...pick}),d=pick.direction;data.yawRadians=Math.atan2(d.x,-d.z);data.pitchRadians=Math.asin(d.y);data.yawDegrees=Math.round(data.yawRadians*180/Math.PI*1000)/1000;data.pitchDegrees=Math.round(data.pitchRadians*180/Math.PI*1000)/1000;data.view={mode:'virtual-inspection',azimuth:data.yawDegrees,elevation:data.pitchDegrees};
    const shot=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(game.width,game.height));shot.width=Math.max(1,Math.round(game.width*scale));shot.height=Math.max(1,Math.round(game.height*scale));shot.getContext('2d').drawImage(game,0,0,shot.width,shot.height);return {data,image:shot.toDataURL('image/jpeg',.90)}
   }});
  locationMarker=createLocationMarker({show:showPanel,close:closePanel,notice,fly:()=>markerFlight.open(),
   capture(settings=null,anchor=null){const world=indoor()?inside.scene:scene;if(camera.parent!==world)world.add(camera);
    world.updateMatrixWorld(true);let preview=camera,orbit=null;
    if(settings&&anchor?.target){const focus=new T.Vector3().copy(anchor.target.position);const base=Math.atan2(anchor.camera.x-focus.x,anchor.camera.z-focus.z);orbit=markerOrbitCamera(camera,world,focus,base,settings);preview=orbit.camera}
    if(!indoor())traffic.prepare(preview);renderer.render(world,preview);
    const pick=pickLocation(world,preview),data=markerData({player,floor,area:locationLabel(),...pick});
    if(orbit){const d=pick.direction;data.yawRadians=Math.atan2(d.x,-d.z);data.pitchRadians=Math.asin(d.y);data.yawDegrees=Math.round(data.yawRadians*180/Math.PI*1000)/1000;data.pitchDegrees=Math.round(data.pitchRadians*180/Math.PI*1000)/1000;data.view=orbit.view;data.focus=orbit.focus;data.target={...anchor.target,distance:orbit.view.distance}}

    const c=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(game.width,game.height));c.width=Math.max(1,Math.round(game.width*scale));c.height=Math.max(1,Math.round(game.height*scale));c.getContext('2d').drawImage(game,0,0,c.width,c.height);
    const image=c.toDataURL('image/jpeg',.90);if(orbit){if(!indoor())traffic.prepare(camera);renderer.render(world,camera)}
    return {data,image}
   }});
  $('locationMarkerOpen').onclick=openLocationMarker;
  loungeStream=createLoungeStream({send:payload=>multiplayer?.sendLounge(payload),self:()=>multiplayer?.selfId,peers:()=>multiplayer?.loungePeers||[],chair:()=>loungeSeatId,connected:()=>!!multiplayer?.connected,onStream:(stream,local)=>smartScreen?.setLectureStream(stream,local),notice})
  smartScreen=createSmartScreen({send:payload=>multiplayer?.sendScreen(payload),self:()=>multiplayer?.selfId,connected:()=>!!multiplayer?.connected,current:currentSmartClass})
  phone=createPhone({
   clock:()=>campusTime().label,
   onOpen(){showPanel('phone');renderOnce=true},
   onClose(){if(dialog==='phone'){dialog=null;clearKeys();wakeAudio();renderOnce=true}},
   onMap(){showPanel('mapScreen')},
   look(dx,dy){look(dx,dy,true);eye(0,0)},
   capture(){const world=indoor()?inside.scene:scene;if(camera.parent!==world)world.add(camera);if(!indoor())traffic.prepare(camera);renderer.render(world,camera);const c=document.createElement('canvas'),w=game.width,h=game.height;const scale=Math.min(1,1200/Math.max(w,h));c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));c.getContext('2d').drawImage(game,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.87)}
  });
  $('phoneOpen').onclick=()=>{if(ready&&!arcade?.active&&!dialog&&!pranks.game.ending)phone.open()};
  football=createFootballArena({world:scene,player,camera,send:payload=>multiplayer?.sendFootball(payload),notice,onExit:()=>exitFootball(),selfId:()=>multiplayer?.selfId,playSound:(...args)=>sound.sportEffect(...args),audible:()=>active&&!dialog&&!indoor()&&!muted,footstepMotion:(...args)=>sound.footstepMotion(...args)})
  multiplayer=createMultiplayer({
    show:showPanel,close:closePanel,notice,onLounge:receiveLounge,onScreen:m=>smartScreen?.receive(m),onFootball:m=>football.receive(m),onPiano:(enabled,state,serverNow)=>club.setShared(enabled,state,serverNow),onSeat:setPianoSeat,onPianoNote:(note,on,velocity)=>club.hearNote(note,on,velocity),onGesture:(kind,name,toMe)=>{if(kind==='clap')sound.clap();else if(toMe)notice(name+' يحيّيك 👋')},
    getState(){if(!ready||!active||arcade?.active)return null;return {x:player.x,y:player.ground+player.jump,z:player.z,yaw:player.yaw,zone:football?.active?FOOTBALL.zone:floor??-1,phone:dialog==='phone'&&phone?.active===true}},
    onJoin(slot){onlineDuckMode=false;onlineDucks.reset();pranks.game.clear();pranks.game.equip(null);warp(0);const angle=slot*2.399963;const distance=slot?Math.min(.72,.16*Math.sqrt(slot)):0;player.x+=Math.cos(angle)*distance;player.z+=Math.sin(angle)*distance;eye(0,0);if(!active)play(false,false);notice('أنت متصل بالحرم الافتراضي · افتح أونلاين للشات')}
  })
  firstPersonGestures=createFirstPersonGestures(camera)
  liveInstrument=createLivePiano({root:$('livePianoPanel'),isActive:()=>pianoSeated,close:()=>closePanel(),send(note,on,velocity){
    if(!multiplayer?.sendNote(note,on,velocity))return false
    if(on){sound.resume();sound.mute(muted)}
    club.hearNote(note,on,velocity);return true
  }})
  $('livePianoFinish').onclick=()=>{liveInstrument.releaseAll();multiplayer?.requestSeat(false)}
  inputs()
  club.update(0,0,false,muted)
  animateSite(0,0,player)
  // Capture static campus reflections once, before fitting the entrance glass.
  if(quality!=='low'){
    const environment=new T.WebGLCubeRenderTarget(quality==='high'||(quality==='auto'&&!mobile)?512:256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    const eye=new T.CubeCamera(.4,150,environment)
    eye.position.set(0,1.49,3.3)
    const students=scene.children.filter(o=>o.isSkinnedMesh)
    for(const student of students)student.visible=false
    eye.update(renderer,scene)
    for(const student of students)student.visible=true
    building.glass.envMap=environment.texture
    building.glass.combine=T.MixOperation
    building.glass.reflectivity=.22
    building.glass.needsUpdate=true
  }
  // One render for the courtyard behind the inside door, reused across frames.
  const outlook=new T.PerspectiveCamera(67,2,.08,160)
  outlook.rotation.y=Math.PI;outlook.position.set(0,1.45,3.32)
  const exterior=new T.WebGLRenderTarget(mobile?768:1280,mobile?384:640)
  renderer.setRenderTarget(exterior);renderer.render(scene,outlook);renderer.setRenderTarget(null)
  view=new T.MeshBasicMaterial({map:exterior.texture,color:0xfff7ed})
  objective()
  ready=true
  if(startPoint)$('startText').textContent='ابدأ في الساحة العامة'
  window.addEventListener('hashchange',()=>{
    const entry=entryLinks.get(location.hash)
    if(entry===undefined||dialog||pranks.game.ending)return
    clearKeys();spawn(entry)
    if(!active)$('startText').textContent='ابدأ في الساحة العامة'
  })
  const warmLobby=()=>{if(!active)setupInside()}
  if(window.requestIdleCallback)requestIdleCallback(warmLobby,{timeout:2300})
  else setTimeout(warmLobby,750)
  tick(performance.now())
  $('loading').hidden=true
}
init().catch(e=>{
  console.error(e)
  $('loading').innerHTML='<p>تعذّر تشغيل المشهد ثلاثي الأبعاد. تأكد من تفعيل WebGL 2 في المتصفح.</p>'
})
