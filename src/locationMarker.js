// Coordinates describe this simulation's own Three.js coordinate system only.
import * as T from 'three';
const $=id=>document.getElementById(id);
const num=n=>Number.isFinite(n)?Math.round(n*1000)/1000:null;
const vec=v=>({x:num(v.x),y:num(v.y),z:num(v.z)});
export function markerData({player,camera,direction,floor,area,hit,time=new Date().toISOString()}){
 return {version:1,project:'UOT Campus — Rody',coordinateSystem:'scene metres; x/y/z; not GPS',area:area||'Campus',floor:floor??'outdoor',player:{x:num(player.x),y:num(player.ground),z:num(player.z)},camera:vec(camera),lookDirection:vec(direction),yawRadians:num(player.yaw),pitchRadians:num(player.pitch),yawDegrees:num(player.yaw*180/Math.PI),pitchDegrees:num(player.pitch*180/Math.PI),target:hit?{position:vec(hit.position),distance:num(hit.distance),object:hit.object||null}:null,markedAt:time}
}
export function markerText(data,note=''){
 return ['UOT Campus — Rody | تحديد موقع تعديل','المكان: '+data.area,'الطابق: '+data.floor,'موقع اللاعب: X='+data.player.x+' | Y='+data.player.y+' | Z='+data.player.z,'الكاميرا: '+[data.camera.x,data.camera.y,data.camera.z].join(', '),'الاتجاه: yaw '+data.yawDegrees+'° | pitch '+data.pitchDegrees+'°',data.view?'منظور: درون افتراضي | زاوية '+data.view.azimuth+'° | ارتفاع '+data.view.elevation+'°':'',data.target?'النقطة أمام المؤشر: X='+data.target.position.x+' | Y='+data.target.position.y+' | Z='+data.target.position.z+' | '+data.target.distance+' m':'النقطة أمام المؤشر: غير محددة (صوّب على الأرض أو الجدار وأعد التسجيل)',note.trim()?'الملاحظة: '+note.trim():'','--- تفاصيل تقنية ---',JSON.stringify({...data,note:note.trim()})].filter(Boolean).join('\n')
}
export function pickLocation(scene,camera){
 camera.updateMatrixWorld(true);const pos=camera.getWorldPosition(new T.Vector3()),direction=camera.getWorldDirection(new T.Vector3()),ray=new T.Raycaster(pos,direction,.12,24);
 const candidates=[];scene.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o===camera||o.name.toLowerCase().includes('sky'))return;
  let p=o.parent;while(p&&p!==scene){if(p===camera||p.isCamera||p.isSkinnedMesh)return;p=p.parent}
  const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.every(m=>!m||m.visible===false||m.transparent||m.opacity<.6))return;
  candidates.push(o)
 });
 const result=ray.intersectObjects(candidates,false)[0];let object=null;
 if(result){let o=result.object;while(o&&o!==scene){if(o.name){object=o.name.slice(0,100);break}o=o.parent}}
 return {camera:pos,direction,hit:result?{position:result.point,distance:result.distance,object}:null}
}
export function createLocationMarker({capture,show,close,notice,fly=()=>{}}){
 let data=null,snapshot=null,anchor=null,mode="walk",pending=0;
 const note=$('markerNote'),output=$('markerOutput'),status=$('markerStatus'),preview=$('markerPreview');
 function refresh(){if(data)output.value=markerText(data,note.value)}
 note.addEventListener('input',refresh);
 function apply(result){data=result.data;snapshot=result.image;refresh();preview.src=snapshot||'';preview.hidden=!snapshot;$('markerDownload').disabled=!snapshot}
 const modeButtons=[$('markerWalkMode'),$('markerDroneMode')];
 const controls=$('markerDroneControls'),sliders=['droneAzimuth','droneElevation','droneDistance'].map($);
 function settings(){return {azimuth:Number(sliders[0].value),elevation:Number(sliders[1].value),distance:Number(sliders[2].value)}}
 function updateValues(){sliders.forEach((el,i)=>$(el.id+'Value').textContent=el.value+(i===2?' m':'°'))}
 function renderDrone(){clearTimeout(pending);if(mode!=='drone'||!anchor?.data.target)return;updateValues();status.textContent='جاري تحديث زاوية التصوير…';try{apply(capture(settings(),anchor.data));status.textContent='درون افتراضي · نفس النقطة، زاوية جديدة ✓'}catch{status.textContent='تعذّر تحديث المعاينة؛ جرّب زاوية ثانية.'}}
 function setMode(next){clearTimeout(pending);if(!anchor)return;if(next==='drone'&&!anchor.data.target){mode='drone';controls.hidden=false;modeButtons.forEach((el,i)=>{el.classList.toggle('selected',i===1);el.setAttribute('aria-pressed',String(i===1))});status.textContent='حرّك الدرون وحدد نقطة من زاوية جديدة.';return}mode=next;controls.hidden=mode!=='drone';modeButtons.forEach((el,i)=>{const active=(i===1)===(mode==='drone');el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active))});if(mode==='drone')renderDrone();else{apply(anchor);status.textContent=anchor.data.target?'تم تحديد النقطة أمام المؤشر.':'وجّه المؤشر على الأرض أو الجدار لتحديد نقطة مستهدفة.'}}
 $('markerFly').onclick=()=>{clearTimeout(pending);fly()};
 modeButtons[0].onclick=()=>setMode('walk');modeButtons[1].onclick=()=>setMode('drone');
 sliders.forEach(el=>{el.addEventListener('input',()=>{updateValues();clearTimeout(pending);$('markerDownload').disabled=true;pending=setTimeout(renderDrone,140)});el.addEventListener('change',renderDrone)});
 for(const [id,a,e] of [['droneTop',0,88],['droneLeft',-90,20],['droneRight',90,20],['droneFront',0,20]])$(id).onclick=()=>{sliders[0].value=a;sliders[1].value=e;renderDrone()};
 function open(){
  try{const result=capture();if(!result)return;anchor=result;note.value='';sliders[0].value=0;sliders[1].value=35;sliders[2].value=4;updateValues();setMode('walk');show('locationMarker')}
  catch{notice('تعذر تحديد الموقع، جرّب مرة ثانية')}
 }
 $('markerCopy').onclick=async()=>{if(!data)return;if(mode==='drone'&&$('markerDownload').disabled)renderDrone();refresh();try{await navigator.clipboard.writeText(output.value);status.textContent='تم نسخ الإحداثيات والاتجاه ✓'}catch{output.focus();output.select();status.textContent='النص محدد؛ انسخه من قائمة الهاتف.'}};
 $('markerDownload').onclick=()=>{if(!data||!snapshot)return;const exportData=data,exportNote=note.value.trim();const im=new Image();im.onload=()=>{const data=exportData;
  const c=document.createElement('canvas'),w=im.width,h=im.height,bar=Math.max(94,Math.round(w*.125));c.width=w;c.height=h+bar;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
  // Crosshair is drawn only on the game picture, never on the device screen.
  ctx.strokeStyle='#ffdf63';ctx.lineWidth=Math.max(2,w/350);ctx.beginPath();const r=Math.max(9,w/65);ctx.moveTo(w/2-r,h/2);ctx.lineTo(w/2+r,h/2);ctx.moveTo(w/2,h/2-r);ctx.lineTo(w/2,h/2+r);ctx.stroke();ctx.beginPath();ctx.arc(w/2,h/2,r*.76,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#0e2029';ctx.fillRect(0,h,w,bar);ctx.fillStyle='#ecf7fb';ctx.textAlign='left';ctx.font='bold '+Math.max(13,w/52)+'px Arial';ctx.fillText('UOT Campus — Rody  |  Floor: '+data.floor,12,h+bar*.23);ctx.font=Math.max(12,w/72)+'px monospace';const t=data.target?.position;ctx.fillText((data.view?'Drone camera: '+[data.camera.x,data.camera.y,data.camera.z].join(', '):'Player: '+[data.player.x,data.player.y,data.player.z].join(', '))+' | Yaw: '+data.yawDegrees+'°',12,h+bar*.46,w-24);ctx.fillText(t?'Target: '+[t.x,t.y,t.z].join(', '):'Target: not found',12,h+bar*.69,w-24);ctx.font=Math.max(12,w/76)+'px Arial';ctx.fillText(exportNote.slice(0,140),12,h+bar*.90,w-24);
  const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.91);a.download='UOT-location-'+Date.now()+'.jpg';a.click();status.textContent='تم تجهيز الصورة مع الإحداثيات.'
 };im.src=snapshot};
 $('markerBack').onclick=()=>{clearTimeout(pending);mode='walk';close()};
 return {open,cancel(){clearTimeout(pending);mode='walk'},acceptFlight(result){clearTimeout(pending);mode='flight';controls.hidden=false;apply(result);status.textContent=result.data.target?'تم التقاط لقطة من الدرون مع النقطة الجديدة ✓':'تم التقاط لقطة من الدرون؛ صوّب على سطح قريب لتحديد نقطة.';show('locationMarker')},returnFlight(){show('locationMarker')}};
}
