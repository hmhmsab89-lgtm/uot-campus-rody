import {gate,sideGate,fenceSections,technician,inCafe,yousef,murtadha,cafe} from './layout.js'
const byId=id=>document.getElementById(id)
const compass=byId('compass').getContext('2d'),mini=byId('radar').getContext('2d'),big=byId('bigMap').getContext('2d')
const tau=2*Math.PI,gold='#ffce54'

export function heading(yaw){
  const g=compass
  g.clearRect(0,0,928,124)
  const deg=yaw*180/Math.PI
  g.textAlign='center'
  for(let i=Math.round(deg/5)-14;i<=Math.round(deg/5)+14;i++){
    const x=464+(i*5-deg)*7.6
    g.globalAlpha=Math.min(1,Math.max(0,(464-Math.abs(464-x))/122))
    if(i%9===0){
      g.font='700 31px "Barlow Condensed",Arial'
      g.fillStyle=i%72===0?gold:'#fff'
      g.fillText(['N','NE','E','SE','S','SW','W','NW'][(i/9%8+8)%8],x,45)
    }else if(i%3===0){
      g.font='700 20px "Barlow Condensed",Arial';g.fillStyle='#ffffffdb'
      g.fillText((i*5%360+360)%360,x,44)
    }
    g.fillStyle='#fffd'
    g.fillRect(x-1,57,i%9===0?3:2,i%3===0?18:9)
  }
  g.globalAlpha=1
  g.fillStyle=gold;g.beginPath();g.moveTo(464,78);g.lineTo(454,94);g.lineTo(474,94);g.fill()
}
export function place({x,z}){
  if(Math.abs(x-gate.x)<2&&Math.abs(z-gate.z)<2.15)return 'البوابة الرئيسية'
  if(Math.abs(x-sideGate.x)<2.65&&Math.abs(z-sideGate.z)<2)return 'الباب الجانبي'
  if(Math.abs(x-39)<.9&&Math.abs(z-gate.z)<2)return 'ممرّ المشاة'
  if(inCafe({x,z}))return 'كافتريا الكلية'
  if(x>19.35&&x<23.95&&z<4.1)return 'الممر الجانبي'
  if(Math.hypot(x-yousef.x,z-yousef.z)<3.1)return 'عزف يوسف'
  if(Math.hypot(x-murtadha.x,z-murtadha.z)<3.1)return 'مكتب مرتضى'
  if(x>3.86&&x<18.14&&z>31.83&&z<46.15)return 'حديقة الطلبة'
  if(x<24&&z>51)return 'ساحة البوابة'
  if(Math.hypot(x-technician.x,z-technician.z)<2.4)return 'موظف الصيانة'
  if(x>=24)return x>=27?'الشارع الرئيسي':'رصيف الجامعة'
  if(x>3&&x<21&&z>11&&z<25.25)return 'حديقة الكلية'
  if(Math.abs(x)<3&&z<3&&z> -8.32)return 'بهو الكلية'
  if(Math.abs(x)<4.2&&z<5&&z>=3)return 'مدخل الكلية'
  if(x>3&&(Math.abs(z-8.57)<1.7||Math.abs(z-27)<1.7||(x>20.6&&z>9&&z<30)))return 'الممر المسقّف'
  if(x< -4.6&&z<7.4)return 'تحت الجسر'
  return 'ساحة الكلية'
}
export function map(player,target,large=false,route=[],radar=null){
  const g=large?big:mini, w=g.canvas.width,h=g.canvas.height
  const scale=large?7.95:10.8
  g.save();g.clearRect(0,0,w,h)
  g.fillStyle='#303b40';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2)
  if(!large)g.rotate(-player.yaw)
  g.scale(scale,scale);g.translate(large?-16:-player.x,large?-24:-player.z)
  const rect=(x,z,a,b,c)=>{g.fillStyle=c;g.fillRect(x,z,a,b)}
  const circle=(x,z,r,c)=>{g.beginPath();g.arc(x,z,r,0,tau);g.fillStyle=c;g.fill()}
  rect(-29,-24,53,99,'#535957')
  rect(24,-80,31,180,'#b4b1a2');rect(27,-80,24,180,'#353e43')
  rect(38.2,-80,1.6,180,'#71845e')
  for(let i=-26;i<75;i+=3.25)for(let x of [30.7,34.35,43.55,47.35])rect(x,i,.08,1.78,'#939c99')
  for(let i=-26;i<75;i+=4.5)if(Math.abs(i-gate.z)>2.5)circle(39,i,.48,'#364b39')
  rect(-4.65,7.4,7.74,50.2,'#94948b')
  rect(-2.5,3.1,5.07,56.7,'#b5afa1')
  for(const z of [7.1,25.5])rect(1,z,23,3.1,'#a9a797')
  rect(20.75,7.08,2.76,25.1,'#a9a797')
  rect(3,11,17.7,14.33,'#455e49');rect(4,12,15.6,12.25,'#69865a')
  rect(18.82,36.74,4.79,10.42,'#637b53')
  rect(3.71,47.28,12.96,5.44,'#607848')
  rect(-14,53.34,38,8.54,'#94948b')
  rect(-2.45,gate.z-2.36,26.45,4.71,'#b5afa1')
  for(const start of [27.1,40.01])for(let i=0;i<11;i++)rect(start+i*.97,gate.z-1.72,.48,3.44,'#dadbd3')
  rect(4,32,14,14,'#455e49')
  rect(4.45,32.45,13.1,13.1,'#719062')
  rect(10,32,2,14,'#b5afa1');rect(4,38,14,2,'#b5afa1')
  for(const x of [7.15,15.35])for(const z of [35.21,43.2])circle(x,z,1.65,'#3a5d42')
  rect(19.43,-22.7,4.39,29.8,'#aba493')
  circle(technician.x,technician.z,.68,'#1f3539')
  circle(technician.x,technician.z,.47,'#ff9c4d')

  circle(21.7,34.62,1.26,'#3f5742')
  circle(11.67,18,1.1,'#394d41');circle(11.67,18,.78,'#92b9c0')
  for(let [x,z,r] of [[21.8,4,2],[22,16,1.4],[11.8,2.9,1.65],[4.97,5.32,1.22],[-3.4,5.4,1.55],[-2,31,2.35],[10,31,3.12],[16,30,2.79]]){
    circle(x,z,r,'#3e5343');circle(x-.18,z-.18,r*.79,'#5b7950')
  }
  for(let [x,z,w,h] of [[-26,-22.68,45.44,22.68],[-20.85,7.4,16.2,35.64],[-4.08,-.3,8.16,3.3],[-4.86,20.44,2.25,6.35],[55,-21,16,68]]){
    rect(x+.26,z+.46,w,h,'#323939');rect(x,z,w,h,'#b8b9b5');rect(x+.12,z+.12,w-.24,h-.24,'#777f81')
  }
  rect(12.16,-22.58,7.25,6.32,'#327364')
  rect(19.21,-20.37,.5,1.85,'#b7e1c4')
  rect(14.13,-22,.66,5.1,'#ffe1a5')
  circle(22.91,-10.36,1.08,'#3b5843');circle(22.93,-15.42,.8,'#36523a')
  if(!large){
    g.save();g.translate(cafe.x,cafe.z);g.rotate(player.yaw)
    g.fillStyle='#fff9dd';g.font='700 2.7px Vazirmatn,Arial';g.textAlign='center'
    g.fillText('الكافتريا',0,0,10);g.restore()
  }
  rect(-8,0,3.28,7.4,'#7d8486')
  rect(-2.54,-8.18,5.08,11.1,'#565f61')
  rect(17.46,49.26,4.48,2.88,'#5d6467')
  for(const [a,b] of fenceSections){
    rect(gate.x-.25,a,.5,b-a,'#232f34')
  }
  for(const p of [gate,sideGate]){
    for(const side of [-1,1])rect(p.x-1,p.z+side*p.width/2-.35,1.45,.7,'#f1e8d4')
  }
  if(route.length){
    g.save()
    g.beginPath();g.moveTo(...route[0])
    for(const pt of route.slice(1))g.lineTo(...pt)
    g.lineCap=g.lineJoin='round'
    g.strokeStyle='#37291988';g.lineWidth=.72;g.stroke()
    g.strokeStyle=gold;g.lineWidth=.41;g.stroke()
    g.restore()
  }
  if(radar)for(const cat of radar){
    circle(cat.x,cat.z,.47,'#12333a');circle(cat.x,cat.z,.33,'#5affe1')
  }
  for(const [s,c] of [[yousef,'#ffbc76'],[murtadha,'#86dbff']]){
    circle(s.x,s.z,.68,'#172328');circle(s.x,s.z,.43,c)
  }
  if(large){
    g.textAlign='center';g.fillStyle='#fff';g.font='700 2.18px Vazirmatn,Arial'
    for(let [text,x,z] of [['كلية علوم الحاسوب',-4,-11],['الحديقة',14.69,15],['الجناح الغربي',-12.7,20],['المدخل',0,.04],['الشارع الرئيسي',32.5,15],['الباب الجانبي',21.66,29.85],['الكافتريا',15.73,-18.71],['يوسف',6.53,42.07],['مرتضى',-2.92,15.56],['حديقة الطلبة',11,39.74],['الصيانة',2.53,29.34],['البوابة الرئيسية',17.4,56.29],['الملعب',6,67.28]]){
      g.save();g.translate(x,z);if(x>30)g.rotate(-Math.PI/2)
      g.shadowColor='#10151a';g.shadowBlur=4;g.fillText(text,0,0);g.restore()
    }
  }
  g.restore()
  g.save();g.translate(w/2,h/2)
  if(!large)g.rotate(-player.yaw)
  if(large)g.translate((player.x-16)*scale,(player.z-24)*scale)
  if(target){
    const dx=target.x-player.x,dz=target.z-player.z
    const a=Math.atan2(dz,dx),d=Math.min(large?999:187,Math.hypot(dx,dz)*scale)
    g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(Math.PI/4)
    g.fillStyle='#272521';g.fillRect(-15,-15,30,30);g.fillStyle=gold;g.fillRect(-12,-12,24,24)
    g.fillStyle='#76501d';g.fillRect(-5,-5,10,10)
    g.restore()
  }
  g.rotate(player.yaw)
  const cone=g.createRadialGradient(0,0,0,0,0,76)
  cone.addColorStop(0,'#abe5ffb0');cone.addColorStop(1,'#89e2ff00')
  g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,76,-2.24,-.9);g.fill()
  g.beginPath();g.moveTo(0,-25);g.lineTo(18,19);g.lineTo(0,12);g.lineTo(-18,19);g.closePath()
  g.lineJoin='round';g.strokeStyle='#142631';g.lineWidth=6;g.stroke();g.fillStyle='#fff';g.fill()
  g.restore()
  if(!large){
    const x=220-193*Math.sin(player.yaw),y=220-193*Math.cos(player.yaw)
    circle(x,y,21,'#1c2429df')
    g.textAlign='center';g.fillStyle='white';g.font='700 28px "Barlow Condensed",Arial';g.fillText('N',x,y+10)
  }
}
