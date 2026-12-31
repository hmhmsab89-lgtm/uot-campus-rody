// Playable instrument; notes are generated only in response to player input.
// Standard 12-tone equal temperament, A4 = 440 Hz. No recorded songs.
export const midiFrequency=n=>440*2**((n-69)/12)
export const validMidi=n=>Number.isInteger(n)&&n>=48&&n<=84
export function pianoLayout(scale,width,height){
 const n=Number(scale),percent=Number.isFinite(n)?Math.max(70,Math.min(160,Math.round(n/5)*5)):100
 const viewportWidth=Math.max(150,Number(width)||360),viewportHeight=Math.max(200,Number(height)||720)
 const baseWidth=Math.min(660,viewportWidth-18),baseHeight=Math.min(310,Math.max(200,viewportHeight*.37))
 return {percent,width:Math.round(Math.min(viewportWidth-18,baseWidth*percent/100)),height:Math.round(Math.min(Math.max(115,viewportHeight*.57),baseHeight*percent/100))}
}
const WHITE=[0,2,4,5,7,9,11,12]
const BLACK=[1,3,6,8,10]
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B','C']
const arabic=['دو','دو♯','ري','ري♯','مي','فا','فا♯','صول','صول♯','لا','لا♯','سي','دو']
const keyboard=['KeyA','KeyW','KeyS','KeyE','KeyD','KeyF','KeyT','KeyG','KeyY','KeyH','KeyU','KeyJ','KeyK']
const keyLetters=['A','W','S','E','D','F','T','G','Y','H','U','J','K']
export function createPianoVoice(ctx,destination){
 const voices=new Map()
 function release(note){
  const v=voices.get(note);if(!v)return;voices.delete(note)
  const t=ctx.currentTime
  try{v.gain.gain.cancelAndHoldAtTime(t)}catch{v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(Math.max(.0001,v.gain.gain.value),t)}
  v.gain.gain.setTargetAtTime(.0001,t,.065)
  for(const osc of v.oscs){try{osc.stop(t+.25)}catch{}}
 }
 function play(note,velocity=0.8,level=1,direction=0){
  if(!validMidi(note))return false
  release(note);while(voices.size>=14)release(voices.keys().next().value)
  const t=ctx.currentTime, f=midiFrequency(note),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(Math.max(.0002,Math.min(1,velocity)*Math.min(1,level)*.48),t+.004)
  gain.gain.exponentialRampToValueAtTime(Math.max(.00011,Math.min(1,velocity)*Math.min(1,level)*.12),t+.18)
  gain.gain.exponentialRampToValueAtTime(.0001,t+3.6)
  pan.pan.value=Math.max(-1,Math.min(1,direction));gain.connect(pan).connect(destination)
  const v={gain,oscs:[]};voices.set(note,v)
  for(const [idx,weight,decay] of [[1,.62,3.1],[2,.29,1.8],[3,.14,1.05],[4,.09,.52],[5,.045,.24],[7,.018,.12]]){
   const osc=ctx.createOscillator(),part=ctx.createGain();osc.type='sine';osc.frequency.value=idx===1?f:f*idx*Math.sqrt(1+.00016*idx*idx)
   part.gain.setValueAtTime(weight,t);part.gain.exponentialRampToValueAtTime(.0001,t+decay)
   osc.connect(part).connect(gain);osc.start(t);osc.stop(t+3.7);v.oscs.push(osc)
  }
  v.oscs[0].onended=()=>{if(voices.get(note)===v)voices.delete(note);try{gain.disconnect();pan.disconnect()}catch{}}
  return true
 }
 return {play,release,clear(){for(const note of [...voices.keys()])release(note)}}
}
export function createLivePiano({root,send,isActive=()=>true,close}){
 const keys=root.querySelector('#livePianoKeys'),oct=root.querySelector('#livePianoOctave'),status=root.querySelector('#livePianoStatus')
 let base=60;const held=new Map(),buttons=new Map()
 const scaleInput=root.querySelector('#livePianoScale'),scaleValue=root.querySelector('#livePianoScaleValue')
 const shrink=root.querySelector('#livePianoShrink'),enlarge=root.querySelector('#livePianoEnlarge'),reset=root.querySelector('#livePianoScaleReset')
 let scale=100
 try{const stored=localStorage.getItem('uot.livePianoScale');if(stored!==null)scale=pianoLayout(stored,innerWidth,innerHeight).percent}catch{}
 function applyScale(value,save=true){
  releaseAll()
  const layout=pianoLayout(value,window.innerWidth,window.innerHeight)
  scale=layout.percent;root.style.setProperty('--live-piano-width',layout.width+'px');root.style.setProperty('--live-piano-height',layout.height+'px')
  scaleInput.value=String(scale);scaleValue.textContent=scale+'%';shrink.disabled=scale<=70;enlarge.disabled=scale>=160
  if(save)try{localStorage.setItem('uot.livePianoScale',String(scale))}catch{}
 }
 scaleInput.addEventListener('input',()=>applyScale(scaleInput.value));shrink.onclick=()=>applyScale(scale-10);enlarge.onclick=()=>applyScale(scale+10);reset.onclick=()=>applyScale(100)
 window.addEventListener('resize',()=>applyScale(scale,false))
 window.visualViewport?.addEventListener('resize',()=>applyScale(scale,false))

 function render(){
  keys.replaceChildren();buttons.clear();oct.textContent='C'+(base/12-1)+' – C'+base/12
  const key=(i,black=false)=>{
   const b=document.createElement('button');b.type='button';b.dataset.note=String(i);b.className=black?'piano-black':'piano-white';b.setAttribute('aria-label',names[i]+' '+arabic[i])
   const label=document.createElement('span');label.textContent=names[i];const ar=document.createElement('small');ar.textContent=arabic[i];const letter=document.createElement('kbd');letter.textContent=keyLetters[i];b.append(label,ar,letter);buttons.set(i,b);return b
  }
  for(const i of WHITE)keys.append(key(i))
  for(const [j,i] of BLACK.entries()){const b=key(i,true);b.style.left=( [1,2,4,5,6][j]/8*100)+'%';keys.append(b)}
 }
 function press(source,i,velocity=.8){
  if(root.hidden||!isActive()||held.has(source)||!buttons.has(i))return
  const note=base+i;const other=[...held.values()].some(v=>v.note===note)
  held.set(source,{note,i});buttons.get(i)?.classList.add('down')
  if(!other){if(send(note,true,velocity)===false){release(source);status.textContent='تعذّر الاتصال بالغرفة؛ تأكد أنك على المقعد.';return}status.textContent=names[i]+' · '+arabic[i]}
 }
 function release(source){
  const v=held.get(source);if(!v)return;held.delete(source)
  if(![...held.values()].some(x=>x.note===v.note)){buttons.get(v.i)?.classList.remove('down');send(v.note,false,0)}
 }
 function releaseAll(){for(const source of [...held.keys()])release(source)}
 keys.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-note]');if(!b||!isActive())return;e.preventDefault();e.stopPropagation();try{keys.setPointerCapture(e.pointerId)}catch{};press('p'+e.pointerId,+b.dataset.note,e.pressure>0?Math.max(.4,Math.min(1,e.pressure+.3)):.8)})
 keys.addEventListener('pointermove',e=>{const source='p'+e.pointerId,v=held.get(source);if(!v)return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-note]');if(!b||!keys.contains(b)||v.i===+b.dataset.note)return;release(source);press(source,+b.dataset.note,.8)})
 for(const type of ['pointerup','pointercancel','lostpointercapture'])keys.addEventListener(type,e=>release('p'+e.pointerId))
 window.addEventListener('keydown',e=>{if(root.hidden||!isActive())return;const i=keyboard.indexOf(e.code);if(i<0)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)press('k'+e.code,i,.8)},true)
 window.addEventListener('keyup',e=>{if(keyboard.includes(e.code)){release('k'+e.code);if(!root.hidden)e.stopImmediatePropagation()}},true)
 window.addEventListener('blur',releaseAll)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()})
 root.querySelector('#livePianoLower').onclick=()=>{releaseAll();base=Math.max(48,base-12);render()}
 root.querySelector('#livePianoHigher').onclick=()=>{releaseAll();base=Math.min(72,base+12);render()}
 root.querySelector('#livePianoClose').onclick=()=>{releaseAll();close()}
 render();applyScale(scale,false);return {releaseAll,setScale:applyScale}
}
