// Original procedural sound effects for the virtual sports game. No music,
// recordings, downloads or speech assets. Cached mono samples, positioned at playback.
const SR=32000, clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const TAU=Math.PI*2
function generator(seed){let x=seed>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
const envelope=(t,a,d)=>t<0?0:Math.min(1,t/a)*Math.exp(-t/d)
export const SPORT_SOUNDS=Object.freeze(['touch','bounce','goal','kickoff','finish','tick','step'])
export function renderSportSound(kind,variation=0){
 const duration={touch:.26,bounce:.23,goal:2.65,kickoff:.58,finish:.94,tick:.115,step:.18}[kind]
 if(!duration)return null
 const n=Math.ceil(SR*duration),data=new Float32Array(n),rand=generator(0x7c3b691+variation*731+SPORT_SOUNDS.indexOf(kind)*631)
 function add(start,len,fn){const off=Math.max(0,Math.round(start*SR)),count=Math.min(Math.round(len*SR),n-off);for(let i=0;i<count;i++)data[off+i]+=fn(i/SR,i)}
 // Two cascaded one-pole filters make distinct low and high noise bands.
 function colored(lo,hi){let slow=0,fast=0;const a=1-Math.exp(-TAU*lo/SR),b=1-Math.exp(-TAU*hi/SR);return()=>{const x=rand()*2-1;slow+=a*(x-slow);fast+=b*(x-fast);return fast-slow}}
 function thump(start,force,frequency,decay=.047){const slap=colored(260,3200),body=colored(40,480),f=frequency*(.95+.10*rand())
  add(start,.23,t=>force*(.68*Math.sin(TAU*(f*t+1.35*(1-Math.exp(-t*24))))*envelope(t,.002,decay)+.23*Math.sin(TAU*f*2.43*t)*envelope(t,.001,.024)+.58*slap()*envelope(t,.0018,.018)+.48*body()*envelope(t,.004,.058)))
 }
 function whistle(start,len,force){const air=colored(1400,6400);let phase=0;const f=2870+rand()*160
  add(start,len,t=>{phase+=TAU*(f+82*Math.sin(TAU*17*t)+33*Math.sin(TAU*47*t))/SR;const env=Math.min(1,t/.027,(len-t)/.055)*(.78+.22*Math.sin(TAU*23*t));return force*env*(.6*Math.sin(phase)+.26*Math.sin(phase*1.148)+.055*Math.sin(phase*2.02)+.48*air())})
 }
 function clap(start,gain){const slap=colored(600,5800),body=colored(100,1250)
  add(start,.12,t=>gain*(slap()*envelope(t,.0013,.021)+.56*body()*envelope(t,.003,.039)))
 }
 if(kind==='touch')thump(0,.88,105)
 if(kind==='bounce'){thump(0,.74,145,.033);const rattle=colored(650,5600);add(.015,.12,t=>.36*rattle()*envelope(t,.004,.026))}
 if(kind==='step'){const grit=colored(500,4200);thump(0,.32,78,.037);add(.018,.13,t=>.42*grit()*envelope(t,.01,.025))}
 if(kind==='kickoff')whistle(.01,.44,.78)
 if(kind==='finish'){whistle(.01,.26,.72);whistle(.37,.46,.75)}
 if(kind==='tick')add(0,.11,t=>.55*Math.sin(TAU*780*t)*envelope(t,.004,.023))
 if(kind==='goal'){
  // Net rustle, referee, multiple original synthetic voices and applause.
  const net=colored(180,5200);add(0,.35,t=>.46*net()*envelope(t,.013,.075))
  whistle(.08,.30,.34)
  const roar=colored(230,2900);add(.07,2.48,t=>.30*roar()*Math.min(1,t/.23)*Math.pow(Math.max(0,1-t/2.48),.65))
  for(let i=0;i<20;i++){
   const begin=.10+rand()*.46,len=.58+rand()*1.25,f=95+rand()*150,phase=rand()*TAU,gain=.031+rand()*.018
   const vowel=colored(250+rand()*250,1900+rand()*900)
   add(begin,len,t=>{const p=TAU*(f*t+3.5*Math.sin(TAU*1.4*t))+phase,env=Math.min(1,t/.12,(len-t)/.24);return gain*env*(Math.sin(p)+.45*Math.sin(p*2)+.22*Math.sin(p*3)+1.25*vowel())})
  }
  for(let i=0;i<46;i++)clap(.19+rand()*2.15,.07+rand()*.11)
 }
 // Short fade at end, limiter and quiet floor; leave headroom for other game audio.
 let peak=0;for(let i=0;i<n;i++){const end=Math.min(1,(n-i)/(.018*SR));data[i]=Math.tanh(data[i]*1.2)*end;peak=Math.max(peak,Math.abs(data[i]))}
 const target={touch:.72,bounce:.62,goal:.68,kickoff:.60,finish:.58,tick:.28,step:.38}[kind]
 if(peak)for(let i=0;i<n;i++)data[i]*=target/peak
 return {sampleRate:SR,data}
}
export function sportSoundSpatial(camera,x,z,radius=31){
 const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(dx,dz),yaw=-camera.rotation.y
 if(d>=radius)return {gain:0,pan:0}
 const fade=clamp(1-d/radius,0,1),gain=fade*fade/(1+d*.055)
 return {gain,pan:clamp((dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(4,d),-.82,.82)}
}
export function createSportSoundPlayer(ctx,master){
 const cache=new Map()
 return function play(kind,level=1,pan=0,variation=0){
  if(!SPORT_SOUNDS.includes(kind)||!Number.isFinite(level)||level<=.003)return
  const k=kind+':'+(Math.abs(variation||0)%3)
  let buffer=cache.get(k)
  if(!buffer){const sample=renderSportSound(kind,Math.abs(variation||0)%3);buffer=ctx.createBuffer(1,sample.data.length,sample.sampleRate);buffer.getChannelData(0).set(sample.data);cache.set(k,buffer)}
  const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner()
  source.buffer=buffer;gain.gain.value=clamp(level,0,1);panner.pan.value=clamp(pan,-1,1)
  source.connect(gain).connect(panner).connect(master)
  source.onended=()=>{source.disconnect();gain.disconnect();panner.disconnect()}
  source.start()
 }
}
