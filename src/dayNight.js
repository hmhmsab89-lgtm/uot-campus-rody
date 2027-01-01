import * as T from 'three'
// Fictional campus clock: a complete in-game day lasts 24 real minutes.
// All clients derive it from the same clock, without sending any location or time data.
export const CAMPUS_DAY_MS=24*60*1000
const clamp=(v)=>Math.min(1,Math.max(0,v))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export function campusTime(now=Date.now()){
 const h=((now%CAMPUS_DAY_MS+CAMPUS_DAY_MS)%CAMPUS_DAY_MS)/CAMPUS_DAY_MS*24
 const minute=Math.min(1439,Math.floor(h*60))
 const day=smooth(5,7.5,h)*(1-smooth(17.5,20,h))
 const twilight=Math.max(0,1-Math.abs(h-6.25)/1.8,1-Math.abs(h-18.75)/1.8)
 return {hours:h,minute,day,night:1-day,twilight,label:String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')}
}
export function createCampusLighting({sky,sun,ambient,nightFill,fog,building,materials,clock,onTime=()=>{}}){
 const daySky=new T.Color(0xdfefff),nightSky=new T.Color(0xa4c2f4),dayGround=new T.Color(0xdac6b1),nightGround=new T.Color(0xb0bdd1)
 const warmSun=new T.Color(0xfff5e9),moonLight=new T.Color(0x9dbbff),duskLight=new T.Color(0xffb27f)
 const fogDay=new T.Color(0xecdac1),fogNight=new T.Color(0x233755),temp=new T.Color()
 let lastMinute=-1
 function update(now=Date.now()){
  const t=campusTime(now),n=t.night
  sky.material.uniforms.night.value=n;sky.material.uniforms.twilight.value=t.twilight
  ambient.intensity=1.40+.32*t.day;ambient.color.copy(nightSky).lerp(daySky,t.day);ambient.groundColor.copy(nightGround).lerp(dayGround,t.day)
  sun.intensity=.68+2.54*t.day;temp.copy(moonLight).lerp(warmSun,t.day).lerp(duskLight,t.twilight*.55);sun.color.copy(temp)
  fog.color.copy(fogNight).lerp(fogDay,t.day);fog.density=.009+.002*n
  if(nightFill)nightFill.intensity=1.18*n
  materials.lit.color.setScalar(.73+.57*n)
  building.setNight(n)
  if(lastMinute!==t.minute){lastMinute=t.minute;if(clock){clock.textContent=(n>.65?'☾ ':'☀ ')+t.label;clock.setAttribute('title','وقت الجامعة الافتراضي · '+(n>.65?'ليل':t.twilight>.5?'شفق':'نهار'))}}
  onTime(t);return t
 }
 return {update}
}
