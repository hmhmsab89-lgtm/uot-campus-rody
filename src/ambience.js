import catFile from './assets/cat.mp3?inline'
import {createPianoVoice} from './livePiano.js'
import {createSportSoundPlayer} from './footballAudio.js'
import {createFootstepCadence,createFootstepPlayer,DEFAULT_FOOTSTEP_VOLUME} from './footsteps.js'

// Original procedural piano vignette and game cat effect. Decode once using
// the same context as the campus soundscape, after the start gesture.
export function createAmbience() {
  let ctx, master, noise, wind, road, tyres, water
  let sportAudio,footstepPlayer,piano,meow,track,volume,pan,cry,performanceRevision=0,trackOrigin=0,liveVoice
  async function decode(file){
    const data=await (await fetch(file)).arrayBuffer()
    return ctx.decodeAudioData(data)
  }
  async function setPerformance(source){
    if(!ctx)resume();if(!ctx)return false;const rev=++performanceRevision;
    try{const b=source instanceof Blob?await ctx.decodeAudioData(await source.arrayBuffer()):null;if(!b||rev!==performanceRevision)return false;silence();piano=b;return true}catch{return false}
  }
  function silence(){
    if(!track)return
    const old=track
    volume.gain.setTargetAtTime(0,ctx.currentTime,.022)
    old.stop(ctx.currentTime+.1);track=null
  }
  function concert(offset,level,direction,sync=false){
    if(!active()||!piano||offset==null||offset>=piano.duration){silence();return}
    if(sync&&track&&Math.abs(ctx.currentTime-trackOrigin-offset)>.45)silence()
    if(!track){
      track=ctx.createBufferSource();track.buffer=piano
      pan=ctx.createStereoPanner();volume=ctx.createGain()
      volume.gain.value=0
      track.connect(volume).connect(pan).connect(master)
      trackOrigin=ctx.currentTime-offset;track.start(0,offset)
    }
    volume.gain.setTargetAtTime(level*.9,ctx.currentTime,.068)
    pan.pan.setTargetAtTime(direction,ctx.currentTime,.06)
  }
  // Measure only overall energy/transients of the selected recording. No melody or notes are reconstructed.
  function performanceMotion(offset){
    if(!piano||!Number.isFinite(offset))return 0;
    const data=piano.getChannelData(0),sr=piano.sampleRate,center=Math.floor(offset*sr),span=Math.floor(sr*.045),stride=Math.max(1,Math.floor(span/48));
    function rms(start,end){let sum=0,n=0;for(let i=Math.max(0,start);i<Math.min(end,data.length);i+=stride){sum+=data[i]*data[i];n++}return n?Math.sqrt(sum/n):0}
    const now=rms(center-span,center+span),prev=rms(center-span*3,center-span);return Math.min(1,Math.max(0,now*3.4+Math.max(0,now-prev)*6.5));
  }
  function livePianoNote(note,on,velocity,level=1,direction=0){
    if(!on){liveVoice?.release(note);return}
    if(!ctx||!active())return
    if(!liveVoice)liveVoice=createPianoVoice(ctx,master)
    liveVoice.play(note,velocity,level,direction)
  }
  function clearLivePiano(){liveVoice?.clear()}
  function purr(id){
    if(!active()||!meow)return
    if(cry&&ctx.currentTime-cry<.62)return
    cry=ctx.currentTime
    const source=ctx.createBufferSource()
    source.buffer=meow;source.playbackRate.value=.86+(id*17%11)*.029
    source.connect(master);source.start()
  }
  const cadence=createFootstepCadence()
  let footstepVolume=DEFAULT_FOOTSTEP_VOLUME
  let muted = false, bird = 5, refresh = 0
  const rand = Math.random
  const near = n => Math.max(0, Math.min(1, n))
  const active = () => !muted && ctx?.state === 'running'

  function filtered(type, hz) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
    source.buffer = noise
    source.loop = true
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = .8
    source.connect(filter)
    return {source,filter}
  }
  function bed(type,hz) {
    const {source,filter} = filtered(type,hz)
    const gain = ctx.createGain()
    gain.gain.value = 0
    filter.connect(gain).connect(master)
    source.start(0,rand()*2)
    return (level,pitch=hz) => {
      gain.gain.setTargetAtTime(level,ctx.currentTime,.12)
      filter.frequency.setTargetAtTime(pitch,ctx.currentTime,.16)
    }
  }
  function mute(value) {
    if(value){silence();cadence.reset()}
    muted = value
    if (master) master.gain.setTargetAtTime(value ? 0 : .8,ctx.currentTime,.024)
  }
  function resume() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Audio) return
    if (!ctx) {
      try {
        ctx = new Audio()
        master = ctx.createGain()
        master.gain.value = 0
        master.connect(ctx.destination)
        decode(catFile).then(b=>{meow=b}).catch(()=>console.warn('Cat sound unavailable'))
        noise = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i=0;i<samples.length;i++) samples[i] = 2*rand()-1
        wind = bed('bandpass',360)
        road = bed('lowpass',180)
        tyres = bed('bandpass',900)
        water = bed('bandpass',3400)
      } catch {
        ctx?.close().catch(()=>{})
        ctx = master = null
        return
      }
    }
    ctx.resume().catch(()=>{})
    mute(false)
  }

  // A fast attack and softer tail keep one-shot sounds free of clicks.
  function envelope(input,t,volume,attack,duration,pan) {
    const amp = ctx.createGain(), panner = ctx.createStereoPanner()
    panner.pan.value = pan
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(volume,t+attack)
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    input.connect(amp).connect(panner).connect(master)
  }
  function burst(hz,end,level,attack,length,delay=0,pan=0) {
    const {source,filter} = filtered('lowpass',hz)
    const t = ctx.currentTime+delay
    filter.frequency.setValueAtTime(hz,t)
    filter.frequency.exponentialRampToValueAtTime(end,t+length)
    envelope(filter,t,level,attack,length,pan)
    source.start(t,rand()*2)
    source.stop(t+length)
  }
  function clap(){
    if(!active()||!noise)return
    for(let i=0;i<5;i++){burst(2400,440,.21,.003,.095,i*.28);burst(5500,1200,.075,.002,.045,i*.28+.012)}
  }
  function door() {
    if (!active()) return
    burst(380,150,.23,.008,.12)
    burst(1550,520,.12,.31,.85)
    burst(620,120,.17,.006,.16,.64)
  }
  function chirp() {
    const pan = rand()*1.4-.7, f = 2150+900*rand()
    const count = rand()>.45 ? 2 : 1
    for (let i=0;i<count;i++) {
      const o = ctx.createOscillator(), t = ctx.currentTime+i*.19
      o.frequency.setValueAtTime(f,t)
      o.frequency.linearRampToValueAtTime(f*(1.16+.19*rand()),t+.055)
      o.frequency.exponentialRampToValueAtTime(f*.83,t+.14)
      envelope(o,t,.009,.024,.17,pan)
      o.start(t)
      o.stop(t+.17)
    }
  }
  function setFootstepVolume(value){if(Number.isFinite(value))footstepVolume=Math.max(0,Math.min(1,value));cadence.reset()}
  function footstepMotion(dt,distance,surface){
    if(!active()||footstepVolume<=0){cadence.reset();return}
    const step=cadence.advance(dt,distance)
    if(!step)return
    if(!footstepPlayer)footstepPlayer=createFootstepPlayer(ctx,master)
    footstepPlayer(surface,step,footstepVolume)
  }
  function update(dt,{x,z},cars=[],distance=0,indoors=false) {
    if (!active() || dt<=0) return
    const inside = indoors || Math.abs(x)<3 && z<3 && z> -8.32
    const grass = x>3 && x<20 && z>11 && z<25
    const carpet = !indoors && Math.abs(x)<1.2 && z>=3 && z<13
    footstepMotion(dt,distance,indoors?'tile':carpet?'carpet':grass?'grass':inside?'tile':'pavement')
    bird -= dt
    if (bird<0) {
      if (!inside && x<24) chirp()
      bird = 7+rand()*13
    }
    refresh -= dt
    if (refresh>0) return
    refresh = .065
    const street = near(1-Math.max(27-x,x-51,0)/28)
    let passing = 0, motion = 0
    for (const car of cars) {
      if (!car.velocity) continue
      const dx = car.x-x, dz = car.z-z, d2 = dx*dx+dz*dz
      if (d2>320) continue
      const volume = near(car.velocity/9)*near(1-d2/320)/(1+d2/30)
      passing += volume
      motion -= volume*dz*(car.direction||1)/Math.sqrt(1+d2)
    }
    const breeze = Math.sin(ctx.currentTime*.83)
    const spray=near(1-Math.hypot(x-11.67,z-18)/8)
    water(.081*spray*spray*(1+.13*Math.sin(ctx.currentTime*5.19)),3590+280*breeze)
    wind(inside ? .012 : .067+.013*breeze,350+75*breeze)
    road(inside ? .032 : .096+.17*street,130+street*176)
    tyres(.18*near(passing),1120+280*Math.max(-1,Math.min(1,motion)))
  }
  function impact(){
    if(!active())return
    burst(420,56,.92,.004,.36)
    burst(2700,330,.23,.002,.23)
  }
  function effect(kind){
    if(!active())return
    if(kind==='bomb'){
      burst(420,55,.85,.007,.6)
      for(let i=0;i<9;i++)burst(3400,620,.11,.002,.15,i*.038,rand()*1.6-.8)
    }else if(kind==='blaster'){
      burst(4400,900,.16,.045,.29)
      burst(1660,710,.12,.015,.19,.071)
    }else{
      burst(2300,220,.32,.004,.15)
      if(kind==='popper')burst(3250,1210,.15,.026,.25,.052)
    }
    const o=ctx.createOscillator(),t=ctx.currentTime
    const start={duck:420,pistol:990,popper:655,bomb:195,blaster:360}[kind]||340
    o.frequency.setValueAtTime(start,t)
    o.frequency.exponentialRampToValueAtTime(kind==='duck'?1370:85,t+.126)
    o.type=kind==='duck'?'square':'triangle'
    envelope(o,t,kind==='duck'?.021:.072,.004,.153,0)
    o.start(t);o.stop(t+.16)
  }
  function sportEffect(kind,level,pan,variation){
    if(!active())return
    if(!sportAudio)sportAudio=createSportSoundPlayer(ctx,master)
    sportAudio(kind,level,pan,variation)
  }
  return {resume,mute,update,door,clap,impact,effect,sportEffect,footstepMotion,setFootstepVolume,concert,purr,silence,setPerformance,performanceMotion,livePianoNote,clearLivePiano,
    get duration(){return piano?.duration??0},
    get hasPerformance(){return !!piano},
    get performing(){return !!track},
    get ready(){return !!(piano&&meow)}
  }
}
