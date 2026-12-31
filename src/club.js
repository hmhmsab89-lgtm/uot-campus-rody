import {createPeople} from './people.js'
import {createCats} from './cats.js'
import {createYousef} from './yousef.js'
import {createRody} from './rodyAvatar.js'
import {createMurtadha} from './murtadha.js'
import {yousef,murtadha,rody} from './layout.js'
import {createPianoPlaylist} from './pianoPlaylist.js'
import {createTerminal} from './terminal.js'
import {nearVirtualMusician} from '../multiplayer/social-rules.mjs'

const $=id=>document.getElementById(id)
const stamp=n=>Math.floor(Math.max(0,n)/60)+':'+String(Math.floor(Math.max(0,n)%60)).padStart(2,'0')
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const facing=(p,s)=>((s.x-p.x)*Math.sin(p.yaw)-(s.z-p.z)*Math.cos(p.yaw))/Math.max(distance(p,s),.01)

// Start on separate paths, walk to the lawn, turn towards the musician,
// then leave again without crowding the spot directly in front of him.
function audience(scene){
  const people=createPeople(scene)
  let dt=0,listen=false,clock=0
  for(const [style,x,z,X,Z,delay] of [
    [11,4.41,39.1,5.35,40.75,.12],
    [4,8.86,44.84,8.27,42.58,.5],
    [3,15.03,38.53,8.62,38.59,.66],
    [0,11.09,44.34,9.58,41.24,.81]
  ]){
    const towards=Math.atan2(X-x,Z-z)
    const L=Math.hypot(X-x,Z-z)
    let travel=0
    people.guided(x,z,towards,style,mesh=>{
      const goal=listen&&clock>delay?L:0
      const left=goal-travel
      const dir=Math.abs(left)<.25?Math.atan2(yousef.x-mesh.position.x,yousef.z-mesh.position.z):towards+(left<0?Math.PI:0)
      const angle=dir-mesh.rotation.y
      const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
      mesh.rotation.y+=clamp(turn,-dt*4,dt*4)
      const speed=clamp(Math.abs(left)*4)*clamp(1-Math.abs(turn)*.7)
      travel+=Math.sign(left)*Math.min(Math.abs(left),speed*dt*1.03)
      mesh.position.set(x+(X-x)*travel/L,0,z+(Z-z)*travel/L)
      return speed
    })
  }
  return (t,delta,playing,beat)=>{
    dt=delta;listen=playing;clock=beat
    people.update(t)
  }
}
const record='uot.campus.break.v1'
export function createClub({scene,blocks,solid,sound,player,notice,show,close,refresh,multiplayer=()=>null,canHear=()=>true,openInstrument=()=>{}}){
  const guitar=createYousef(scene,yousef)
  const pianist=createRody(scene,solid)
  solid(yousef.x+.06,yousef.z-.04,.7,.67)
  const desk=createMurtadha(scene,murtadha,solid)
  const crowd=audience(scene)
  let holder=null,selfSeated=false,liveUntil=0,livePulse=0,livePhase=0;let cats,position=null,arrived=false,clock=-1,performanceRequest=0,shared=false,sharedState=null,sharedReady=false,sharedEpoch=0,receivedAt=0,serverAt=0
  const seen=new Set()
  let access=false,radar=false
  const save=()=>{
    try{localStorage.setItem(record,JSON.stringify({seen:[...seen],access,radar}))}catch{}
    refresh()
  }
  const terminal=createTerminal({
    show,close,notice,get:()=>({access,radar,met:seen.size,count:cats.count}),
    unlock:()=>{access=radar=true;save()},
    toggle:()=>{radar=!radar;save()}
  })
  function load(){
    cats=createCats(scene,blocks)
    try{
      const state=JSON.parse(localStorage.getItem(record))
      if(Array.isArray(state?.seen))for(const id of state.seen)if(Number.isInteger(id)&&id>=0&&id<cats.count)seen.add(id)
      access=state?.access===true
      radar=access&&state.radar===true
    }catch{}
  }
  const playlist=createPianoPlaylist({sound,show,close,notice,onSelected(name){$('performanceName').textContent='رودي · '+name;start()},onStop(){if(shared){multiplayer()?.playPiano(null);return}stop();arrived=true;notice('تم إيقاف العزف')},isShared:()=>shared,onSharedSelect:id=>multiplayer()?.playPiano(id)})
  function setSeat(person,self){
    if(holder?.id!==person?.id){sound.clearLivePiano();liveUntil=0}
    holder=person||null;selfSeated=!!self;pianist.setHolder(holder,selfSeated)
    const btn=$('pianoSeat');btn.hidden=!shared;btn.disabled=!!holder&&!selfSeated
    btn.textContent=selfSeated?'↗ قم من المقعد':holder?'المقعد مشغول · '+holder.name:'🎹 استأذن رودي واعزف مكانه'
    $('pianoStand').hidden=!selfSeated;$('pianoLiveOpen').hidden=!selfSeated
    $('pianoStand').textContent='↗ إنهاء العزف والقيام'
  }
  $('pianoSeat').onclick=()=>{
    if(!shared)return
    if(!selfSeated&&distance(player,rody)>4){notice('اقترب من رودي أولاً');return}
    if(multiplayer()?.requestSeat(!selfSeated))notice(selfSeated?'جاري إخلاء المقعد':'جاري الاستئذان من رودي…')
  }
  $('pianoStand').onclick=()=>{multiplayer()?.requestSeat(false)}
  $('pianoLiveOpen').onclick=openInstrument
  function hearNote(note,on,velocity){
    if(!on){sound.livePianoNote(note,false,0);return}
    liveUntil=performance.now()+550;livePulse=velocity;livePhase=(note-48)*.73+performance.now()/1000
    if(!canHear()||distance(player,rody)>11.5)return
    const d=distance(player,rody),level=clamp((11.5-d)/8.8),pan=((rody.x-player.x)*Math.cos(player.yaw)+(rody.z-player.z)*Math.sin(player.yaw))/Math.max(d,1)
    sound.livePianoNote(note,true,velocity,level*level,pan*.8)
  }
  function stop(){
    performanceRequest++;sound.silence()
    position=null;arrived=false;clock=-1
    $('musicCard').hidden=true
  }
  function setShared(enabled,state,serverNow){
    shared=enabled;sharedState=state?.track?state:null;sharedReady=false;setSeat(enabled?holder:null,enabled&&selfSeated)
    const epoch=++sharedEpoch;stop()
    receivedAt=performance.now();serverAt=Number.isFinite(serverNow)?serverNow:Date.now()
    if(!enabled||!sharedState)return
    playlist.sharedTrack(sharedState.track,()=>epoch===sharedEpoch).then(name=>{
      if(epoch!==sharedEpoch||!name)return
      sharedReady=true;$('performanceName').textContent='رودي · '+name
    })
  }
  function start(){
    if(shared){playlist.open();return}
    if(!sound.hasPerformance){
      arrived=true;const request=++performanceRequest;playlist.ensureDefault().then(name=>{if(request===performanceRequest&&name&&distance(player,rody)<11.5){$('performanceName').textContent='رودي · '+name;start()}});return
    }
    stop()
    arrived=true;position=0
    $('musicCard').hidden=false
  }
  function update(t,dt,active,muted){
    const p=player,d=distance(p,rody)
    if(shared){
      const offset=sharedState?(serverAt+performance.now()-receivedAt-sharedState.startAt)/1000:-1
      position=sharedReady&&offset>=0&&offset<sound.duration&&offset<sharedState.duration?offset:null
      $('musicCard').hidden=position==null||d>11.5
      if(position==null||d>11.5)sound.silence()
    }else{
      if(active&&Math.min(d,distance(p,yousef))<5.15&&!arrived)start()
      if(d>11.5&&arrived)stop()
    }
    if(position!=null){
      if(!shared)position+=dt
      if(position>=sound.duration){
        stop();arrived=true
      }else{
        const pan=((rody.x-p.x)*Math.cos(p.yaw)+(rody.z-p.z)*Math.sin(p.yaw))/Math.max(d,1)
        const level=clamp((11.5-d)/8.8)
        if(!shared||d<=11.5)sound.concert(position,level*level,pan*.8,shared)
        const next=Math.floor(position)
        if(clock!==next){
          $('songTime').textContent=muted?'الصوت مكتوم':stamp(next)+' / '+stamp(sound.duration)
          clock=next
        }
        $('songLine').style.transform='scaleX('+clamp(position/sound.duration)+')'
      }
    }
    if(d<38){guitar(position??t,position!=null);pianist.update(t,position!=null||performance.now()<liveUntil,position??livePhase,position!=null?sound.performanceMotion(position):performance.now()<liveUntil?livePulse:0)}
    if(distance(p,murtadha)<36)desk(t)
    crowd(t,dt,position!=null,position??0)
    cats.update(t,dt,p)
  }
  function nearby(){
    const p=player
    if(p.x>murtadha.x+.96&&Math.abs(p.z-murtadha.z)<1.43&&distance(p,murtadha)<3.22&&facing(p,murtadha)>.37)
      return {kind:'deskTech',label:'خدمات مرتضى'}
    if(selfSeated)return {kind:'pianist',label:'اختيار مقطوعة · أنت العازف'}
    if(distance(p,rody)<3.6&&facing(p,rody)>.62&&(distance(p,yousef)>3.6||facing(p,rody)>facing(p,yousef)+.04))return {kind:"pianist",label:"اختيار مقطوعة · رودي"}
    const cat=cats.nearest(p)
    if(cat&&(p.pitch<-.34||distance(p,yousef)>3.6))return {kind:'cat',cat,label:'دلّل '+cat.name}
    if(distance(p,yousef)<3.6&&facing(p,yousef)>.42)
      return {kind:'guitar',label:position==null?'اسمع عزف يوسف':'أعد المقطع · يوسف'}
    if(cat)return {kind:'cat',cat,label:'دلّل '+cat.name}
  }
  function use(action){
    if(action.kind==='deskTech')return terminal.open()
    if(action.kind==='guitar')return start()
    if(action.kind==='pianist')return playlist.open()
    const c=action.cat
    const met=seen.has(c.id)
    cats.pet(c);sound.purr(c.id)
    if(!met){seen.add(c.id);save()}
    notice(seen.size===cats.count?'صرت صديق كل قطط الجامعة!':c.name+(met?' عرفك من بعيد!':' صار صديقك')+' · '+seen.size+' من '+cats.count)
  }
  function reset(){
    stop();access=radar=false;seen.clear();terminal.reset()
    try{localStorage.removeItem(record)}catch{}
  }
  return {load,update,nearby,use,stop,reset,setShared,setSeat,hearNote,nearMusician:()=>!selfSeated&&nearVirtualMusician({x:player.x,y:player.ground+player.jump,z:player.z,zone:-1}),get pianistName(){return holder?.name||'Rody | رودي'},aimRody:camera=>pianist.aim(camera),
    get extras(){return access||seen.size>0},
    get radarActive(){return radar},
    get dots(){return radar?cats.cats.filter(c=>!seen.has(c.id)):null},
    get count(){return cats.count},get met(){return seen.size},
    get playing(){return position!=null}
  }
}
