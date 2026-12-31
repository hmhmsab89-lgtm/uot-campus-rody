// Original procedural shoe foley, generated once and reused. No music or
// external audio assets. Heel, sole compression, toe-off, and surface texture.
const SAMPLE_RATE=32000,TAU=2*Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const STEP_SURFACES=Object.freeze(['pavement','tile','grass','carpet','court'])
const profile={
 pavement:{body:.78,click:.56,scuff:.33,lo:75,hi:4800,decay:.035,tail:.05,duration:.25},
 tile:{body:.62,click:.85,scuff:.17,lo:100,hi:7200,decay:.029,tail:.10,duration:.34},
 grass:{body:.67,click:.13,scuff:.72,lo:60,hi:3900,decay:.044,tail:0,duration:.24},
 carpet:{body:.64,click:.045,scuff:.15,lo:48,hi:1600,decay:.034,tail:0,duration:.21},
 court:{body:.77,click:.42,scuff:.48,lo:82,hi:5100,decay:.037,tail:0,duration:.24}
}
function rng(seed){let s=seed>>>0;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
export function renderFootstep(surface='pavement',variation=0,running=false){
 const f=profile[surface]||profile.pavement,random=rng(0x4e2625d+((variation%8+8)%8)*827+STEP_SURFACES.indexOf(surface)*1223+(running?545:0))
 const n=Math.ceil(f.duration*SAMPLE_RATE),samples=new Float32Array(n)
 function band(lo,hi){let a=0,b=0;const l=1-Math.exp(-TAU*lo/SAMPLE_RATE),h=1-Math.exp(-TAU*hi/SAMPLE_RATE);return()=>{const w=random()*2-1;a+=l*(w-a);b+=h*(w-b);return b-a}}
 function layer(start,duration,fn){const offset=Math.round(start*SAMPLE_RATE);for(let i=0;i<Math.min(n-offset,duration*SAMPLE_RATE);i++)samples[offset+i]+=fn(i/SAMPLE_RATE)}
 function env(t,a,d){return Math.min(1,t/a)*Math.exp(-t/d)}
 // Broad-band impact, rather than a repeating pitched knock.
 const body=band(f.lo,470+random()*190),sole=band(340,1750),heel=band(1400,f.hi)
 const stretch=.86+random()*.30,first=running?.0025:.004
 layer(0,.16,t=>f.body*(body()*.95+sole()*.36)*env(t,first,f.decay*stretch)+f.click*heel()*env(t,.0016,.009*stretch))
 const toeStart=(running?.044:.076)+random()*.018,pressure=band(f.lo,620),toe=band(400,Math.min(f.hi,2600))
 layer(toeStart,.16,t=>.66*f.body*pressure()*env(t,.007,.035)+.48*f.click*toe()*env(t,.002,.014))
 const rub=band(surface==='grass'?650:440,Math.min(5400,f.hi)),grain=band(900,Math.min(f.hi,3400))
 layer(.021+random()*.014,.15,t=>f.scuff*(.66*rub()+.34*grain()*(.5+.5*Math.sin(TAU*(18+random()*24)*t)))*env(t,.020,.037))
 // A handful of tiny irregular contacts in grass or rough pavement.
 if(surface==='grass'||surface==='pavement'||surface==='court'){
  for(let k=0;k<(surface==='grass'?8:4);k++){const a=.016+random()*.13,crunch=band(730,f.hi);layer(a,.025,t=>f.scuff*(.12+random()*.12)*crunch()*env(t,.001,.005))}
 }
 // Short dilute room reflections on hard indoor floor only, not an echo outdoors.
 if(f.tail){const dry=samples.slice();for(const [delay,gain] of [[.027,.17],[.043,.095],[.071,.065],[.106,.035]]){const offset=Math.round(delay*SAMPLE_RATE);for(let i=offset;i<n;i++)samples[i]+=dry[i-offset]*gain*f.tail/.10}}
 let peak=0;for(let i=0;i<n;i++){samples[i]=Math.tanh(samples[i]*1.3)*Math.min(1,(n-i)/(.018*SAMPLE_RATE));peak=Math.max(peak,Math.abs(samples[i]))}
 const limit=surface==='carpet'?.43:surface==='grass'?.53:.60
 if(peak)for(let i=0;i<n;i++)samples[i]*=limit/peak
 return{sampleRate:SAMPLE_RATE,data:samples}
}
// Cadence reflects speed, not frame rate or key presses. A stationary,
// blocked, seated, airborne, or teleported player cannot emit walking sounds.
export function createFootstepCadence(){
 let phase=0,idle=1,count=0,smoothed=0
 return{
  reset(){phase=0;idle=1;smoothed=0},
  advance(dt,distance){
   if(!Number.isFinite(dt)||!Number.isFinite(distance)||dt<=0||distance<0||dt>.22||distance>dt*8.5+.025){phase=0;idle=1;smoothed=0;return null}
   const speed=distance/dt
   if(speed<.09){idle+=dt;if(idle>.16){phase=0;smoothed=0}return null}
   if(idle>.16){phase=.72;smoothed=speed}idle=0
   smoothed+=(speed-smoothed)*(1-Math.exp(-dt*15))
   const v=Math.max(.12,smoothed),rate=v<.8?clamp(.50+.70*v,.55,1.2):clamp(1.20+.30*v,1.35,3.02)
   phase+=distance/(v/rate)
   if(phase<1)return null
   phase-=1
   const i=count++
   return {variation:i%8,pan:i%2===0?-.095:.095,running:v>4.25,gain:clamp(.40+.13*v,.42,.94),speed:v}
  }
 }
}
export function createFootstepPlayer(ctx,master){
 const cache=new Map()
 return function play(surface,step){
  if(!step||!STEP_SURFACES.includes(surface))return
  const k=surface+':'+step.variation+':'+Number(step.running)
  let buffer=cache.get(k)
  if(!buffer){const sample=renderFootstep(surface,step.variation,step.running);buffer=ctx.createBuffer(1,sample.data.length,sample.sampleRate);buffer.getChannelData(0).set(sample.data);cache.set(k,buffer)}
  const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner()
  source.buffer=buffer;source.playbackRate.value=(step.running?1.07:1)*(.96+step.variation*.012)
  gain.gain.value=step.gain;panner.pan.value=step.pan
  source.connect(gain).connect(panner).connect(master)
  source.onended=()=>{source.disconnect();gain.disconnect();panner.disconnect()}
  source.start()
 }
}
