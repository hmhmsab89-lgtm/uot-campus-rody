import * as T from 'three'
import { kit, seeded, surface } from './kit.js'
import {projectClippedScreen} from './screenProjection.js'
import {LOUNGE_ID,loungeChairs,LECTURER} from '../multiplayer/lounge-rules.mjs'

// Coordinates are relative to the room centre. The entrance is at +Z, the
// teaching wall at -Z. All the desks in a room share a few batched materials.
const ink=0x222631, steel=0x68747c, linen=0xf5f1e6, chrome=0xb9bfc3
const topics={
  desktop:['البرمجة بلغة بايثون','Programming I','def total(values):','    result = 0','    for n in values:','        result += n','    return result','total([3, 1, 4])'],
  laptop:['قواعد البيانات','Database systems','SELECT course, COUNT(*)','FROM enrollments','WHERE year = 1','GROUP BY course','ORDER BY course','LIMIT 10'],
  exam:['تعليمات الامتحان','Examination hall','اقرأ الأسئلة بعناية','دوّن رقمك الامتحاني','أجب عن جميع الأسئلة','راجع إجاباتك قبل التسليم','مع تمنياتنا لكم بالنجاح'],
  robot:['الروبوتات والأنظمة الذكية','Robotics lab','while running:','    d = distance()','    if d < 20:','        stop()','    else:','        move(1)']
}
const maps=new Map()
function print(name,w,h,draw,transparent=false){
  if(!maps.has(name))maps.set(name,new T.MeshBasicMaterial({
    vertexColors:true,map:surface(w,h,draw),transparent,depthWrite:!transparent
  }))
  return maps.get(name)
}
function gradient(g,w,h,colors){
  const p=g.createLinearGradient(0,0,w,h)
  colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c))
  return p
}
// Per-room examples live on separate faces so the geometry and workstation
// textures can be shared across every floor.
const examples={
  G01:['Clock cycles','2 GHz','2 × 10⁹ Hz'],
  G02:['Storage','RAM · volatile','SSD · persistent'],
  101:['x = 2','repeat 3 times','  x = x × 2'],
  102:['Student ID','1001    Ali','1002    Ali'],
  103:['Training set','Model','Test set'],
  104:['A = {1, 2}','B = {2, 3}','A ∪ B = {1, 2, 3}'],
  201:['SELECT name','FROM students','WHERE year = 1'],
  202:['Network A','Router','Network B'],
  203:['Queue','IN → A, B, C','OUT → A'],
  204:['Range sensor','d < 20 cm','Stop'],
  301:['2, 3, 4, 5, 91','Median = 4','Mean = 21'],
  302:['Controller','Motor','Motion'],
  303:['A  (0, 0)','B  (1, 0)','C  (0, 1)'],
  304:['body {','  color: teal;','}'],
  401:['2 + 4 + 9 = 15','15 / 3','Mean = 5'],
  402:['add(2, 3)','expected: 5','result: 5'],
  403:['1920 × 1080','2,073,600 px','Full HD'],
  404:['Ready queue','Scheduler','CPU']
}
export function lessonBoard(unit,materials,room){
  const large=room.id===LOUNGE_ID,bw=large?5.56:5.30,bh=large?1.96:1.87
  const panel=print('board'+room.id,896,320,(g,w,h)=>{
    g.fillStyle=gradient(g,w,h,['#c6c6bf','#ecece8','#c0c2bd','#e6e6df'])
    g.fillRect(0,0,w,h)
    g.fillStyle='#0c2739';g.fillRect(286,12,598,296)
    g.fillStyle=gradient(g,w,0,['#264968','#114267','#0b757c'])
    g.fillRect(291,17,588,286)
    g.fillStyle='#f1bf65';g.font='bold 26px monospace';g.textAlign='left'
    g.fillText(room.id,321,60,93)
    g.direction='rtl';g.textAlign='right';g.fillStyle='#d2f1f1'
    g.font='bold 20px Arial';g.fillText('الجامعة التكنولوجية   /   كلية علوم الحاسوب',844,60,407)
    g.font='bold 45px Arial';g.fillStyle='#ffffff';g.fillText(room.name,844,133,500)
    g.fillStyle='#f1bf65';g.fillRect(776,159,68,5)
    g.fillStyle='#f7fafb';g.font='bold 30px Arial'
    const lines=['']
    for(const word of room.note.split(' ')){
      const next=(lines.at(-1)+' '+word).trim()
      if(lines.length===1&&g.measureText(next).width>515)lines.push(word)
      else lines[lines.length-1]=next
    }
    lines.forEach((s,i)=>g.fillText(s,844,216+i*48,515))
    g.direction='ltr';g.textAlign='center';g.fillStyle='#29527a'
    g.translate(143,92);g.rotate(-.025);g.font='bold 24px monospace'
    const demo=examples[room.id]||['CS',room.id]
    demo.forEach((s,i)=>g.fillText(s,0,i*75,245))
    g.strokeStyle='#a24b3a';g.lineWidth=3
    g.beginPath();g.moveTo(-106,168);g.quadraticCurveTo(-22,173,105,165);g.stroke()
  })
  const k=kit(unit,materials)
  k.face(0,2.085,-4.76,bw,bh,panel)
  k.done()
  let display=null,texture=null,boardCanvas=null
  function show(source){
    if(!display){
      boardCanvas=document.createElement('canvas');boardCanvas.width=2560;boardCanvas.height=900
      texture=new T.CanvasTexture(boardCanvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
      display=new T.Mesh(new T.PlaneGeometry(bw,bh),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
      display.position.set(0,2.085,-4.747);unit.add(display)
    }
    const g=boardCanvas.getContext('2d'),w=boardCanvas.width,h=boardCanvas.height
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.fillStyle='#0d202b';g.fillRect(0,0,w,h)
    const scale=Math.min(w/source.width,h/source.height),sw=source.width*scale,sh=source.height*scale
    g.drawImage(source,(w-sw)/2,(h-sh)/2,sw,sh);texture.needsUpdate=true;display.visible=true
  }
  function project(camera,w,h){
    unit.updateWorldMatrix(true,false)
    const eye=unit.worldToLocal(camera.getWorldPosition(new T.Vector3()))
    if(eye.z<=-4.746+.001)return null
    const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(unit.matrixWorld)
    const corners=[[-bw/2,bh/2],[bw/2,bh/2],[bw/2,-bh/2],[-bw/2,-bh/2]].map(([x,y])=>new T.Vector4(x,2.085+y,-4.746,1).applyMatrix4(matrix))
    return projectClippedScreen(corners,w,h)
  }
  return {show,project,reset(){if(display)display.visible=false}}
}
function screen(type){
  return print('monitor'+type,512,288,(g,w,h)=>{
    const [,sub,...lines]=topics[type]
    g.fillStyle='#16232e';g.fillRect(0,0,w,h)
    g.fillStyle='#213748';g.fillRect(0,0,w,25);g.fillRect(0,25,94,h)
    g.font='bold 12px Arial';g.fillStyle='#e1ebf6'
    g.fillText('CS   /   '+sub,14,17)
    g.fillText('PROJECT',12,53)
    g.font='12px monospace';g.fillStyle='#9eb3b7'
    const file=type==='laptop'?'study.sql':'main.py'
    for(const [i,f] of [file,'notes.md','input.txt'].entries())g.fillText(f,14,85+i*22)
    g.fillStyle='#d2dcdf';g.fillText(file,115,45)
    g.fillStyle='#7c9fae';g.fillRect(100,53,95,1)
    g.font='bold 15px monospace'
    lines.forEach((line,i)=>{
      g.fillStyle='#718393';g.fillText('0'+(i+1),110,81+21*i)
      g.fillStyle=['#ffd58a','#96c5b1','#b8d9ea'][i%3]
      g.fillText(line,152,81+21*i)
    })
    g.fillStyle='#203141';g.fillRect(95,220,420,51)
    g.font='14px monospace';g.fillStyle='#a3cfcd';g.fillText('> OK',109,245)
    g.fillStyle='#28768c';g.fillRect(0,h-17,w,17)
  })
}
function shades(){
  return print('zebra',384,512,(g,w,h)=>{
    const random=seeded(4826)
    g.fillStyle=gradient(g,0,h,['#faf8eb','#fff5d7','#d8c49d']);g.fillRect(0,0,w,h)
    for(let i=0;i<200;i++){
      g.fillStyle=random()<.5?'#596b310e':'#ffffff29'
      g.beginPath();g.arc(random()*w,h*(.39+random()*.7),random()*35,0,Math.PI*2);g.fill()
    }
    for(let y=0;y<h;y+=44){
      g.fillStyle=gradient(g,w,0,['#59483c','#8f7760','#776351','#584636'])
      g.fillRect(0,y,w,28)
      g.fillStyle='#25171463';g.fillRect(0,y+26,w,3)
    }
    for(let x=0;x<w;x+=2){
      g.fillStyle='#21140718';g.fillRect(x,0,1,h)
    }
  })
}
function keyboard(){
  return print('keyboard',384,128,(g,w,h)=>{
    g.fillStyle='#13181e';g.fillRect(0,0,w,h)
    for(let y=0;y<6;y++)for(let x=0;x<19;x++){
      if(y===5 && x>2 && x<9)continue
      g.fillStyle='#3b3f44'
      g.fillRect(3+x*20,5+y*20,(y===5&&x===2)?135:17,17)
      g.fillStyle='#bcbfc0';g.fillRect(7+x*20,10+y*20,5,2)
    }
  })
}
function classroomShell(k,m,solid,type,lounge=false){
  const {box,beam,face,flat,cyl,shadow}=k
  const daylight=print('windowLight',128,128,(g,w,h)=>{
    const halo=g.createRadialGradient(w/2,h/2,0,w/2,h/2,64)
    halo.addColorStop(0,'#fff9cbb5');halo.addColorStop(1,'#fff6dd00')
    g.fillStyle=halo;g.fillRect(0,0,w,h)
  },true)
  for(const z of [-2.85,0,2.85]){
    box(-4.81,1.92,z,.11,2.16,2.4,linen)
    box(-4.72,.825,z,.27,.058,2.47,0xe2ddd2)
    for(const off of [-.57,.57])face(-4.735,1.92,z+off,1.116,2.07,shades(),0xffffff,Math.PI/2)
    box(-4.718,3.01,z,.119,.115,2.41,0xded9ce)
    box(-4.717,2.21,z+1.134,.014,1.57,.014,0xe0d4c2)
    flat(-3.46,z,2.8,2.86,daylight,.005)
    for(const x of [-2.34,2.34]){
      box(x,3.35,z,.25,.086,1.37,0xbdbdb4)
      for(const a of [-.053,.053])box(x+a,3.3,z,.079,.032,1.29,0xfffeed,m.lit)
      flat(x,z,.57,1.49,daylight,.006,0x9ea8a7)
    }
  }
  for(const z of [-1.42,1.42])box(0,3.27,z,9.76,.25,.31,0xece8de)
  // Split AC, conduit, vent vanes and a backlit power indicator.
  for(const z of [-2.75,2.77]){
    box(4.708,2.674,z,.32,.395,1.38,0xeae7da)
    box(4.538,2.563,z,.032,.084,1.296,0x4a504f)
    box(4.534,2.535,z,.058,.03,1.296,0xdcd9c9)
    box(4.54,2.696,z+.49,.016,.033,.072,0x9aface,m.lit)
    box(4.81,2.744,z+.872,.107,.075,.38,0xd8d4c6)
  }
  box(4.84,2.74,0,.061,.077,9.76,0xe4ded1)
  for(const z of [-3.7,.7,3.72]){
    box(4.822,1.85,z,.033,1.78,.044,0xe4ded1)
    box(4.787,1,z,.093,.133,.212,linen)
    for(const i of [-1,1])box(4.74,1,z+.041*i,.014,.054,.032,steel)
  }
  // Wall clock and a cork noticeboard for the weekly timetable.
  beam([-3.35,2.54,-4.88],[-3.35,2.54,-4.82],.53,ink,m.metal,true)
  beam([-3.35,2.54,-4.82],[-3.35,2.54,-4.812],.479,linen,undefined,true)
  for(let i=0;i<12;i++)box(-3.35+.19*Math.sin(Math.PI*i/6),2.54+.19*Math.cos(Math.PI*i/6),-4.802,.017,.021,.01,ink)
  beam([-3.35,2.54,-4.79],[-3.449,2.574,-4.79],.018,ink)
  beam([-3.35,2.54,-4.79],[-3.232,2.625,-4.79],.011,ink)
  const notice=print('timetable',384,320,(g,w,h)=>{
    g.fillStyle='#b18c66';g.fillRect(0,0,w,h)
    g.fillStyle='#f7ebd4';g.fillRect(108,17,252,166)
    g.fillStyle='#234c57';g.font='bold 19px Arial';g.fillText('جدول المحاضرات',185,45)
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      g.fillStyle=(i*j)%4?'#c5c9c2':'#698e93'
      g.fillRect(122+i*38,57+j*19,36,17)
    }
    for(let i=0;i<2;i++){
      g.save();g.translate(11+i*142,104+98*i);g.rotate(i?.06:-.063)
      g.fillStyle=i?'#f6dc7d':'#f6f2e9';g.fillRect(0,0,128,171)
      g.fillStyle='#817d70'
      for(let j=0;j<10;j++)g.fillRect(13,22+j*14,j===9?57:102,j?3:7)
      g.fillStyle='#ac3426';g.fillRect(62,6,7,7);g.restore()
    }
  })
  box(3.53,1.793,-4.818,1.361,1.144,.1,steel)
  face(3.53,1.793,-4.76,1.298,1.082,notice)
  box(0,2.085,-4.821,lounge?5.65:5.39,lounge?2.05:1.96,.102,steel,m.metal)
  box(0,lounge?1.06:1.105,-4.705,lounge?5.65:5.39,.038,.143,chrome,m.metal)
  box(.91,1.145,-4.697,.142,.054,.065,0x4a6273)
  for(let i=0;i<3;i++)box(.54-i*.186,1.14,-4.687,.15,.022,.022,[0x3b5272,0x9f2b28,ink][i])
  box(.01,2.951,-.82,.058,.89,.066,ink)
  box(0,2.51,-.82,.33,.044,.21,ink)
  box(0,2.41,-.82,.43,.17,.314,0xf5f3eb)
  box(0,2.413,-.658,.383,.095,.015,ink)
  for(let i=-4;i<=4;i++)box(i*.037,2.416,-.644,.014,.074,.017,0x858784)
  beam([-.125,2.4,-.99],[-.125,2.4,-1.047],.085,0xb2ecf4,m.lit,true)
  box(.01,3.377,-2.855,.048,.043,4.01,0xb7b9b2)
  box(.01,3.14,-4.82,.049,.472,.055,0xc6c6b9)
  // Teaching desk with modesty panel, screen, stacked papers and stool.
  box(-3.29,.788,-3.57,1.87,.064,.77,0xcc9b73,m.wood)
  for(const x of [-4.115,-2.465])box(x,.38,-3.57,.074,.76,.701,0xae7b54,m.wood)
  box(-3.29,.503,-3.258,1.64,.53,.053,0x986845,m.wood)
  shadow(-3.29,-3.57,2.65,1.47,.012)
  box(-3.59,.84,-3.493,.26,.025,.199,ink)
  box(-3.59,.981,-3.493,.061,.255,.061,ink)
  box(-3.59,1.094,-3.49,.593,.352,.054,0x2b3032)
  for(let i=0;i<3;i++)box(-2.84,.83+i*.032,-3.53,.297,.03,.213,[0x6e948e,0xf1e7cf,0x344662][i])
  if(!lounge){
    cyl(-3.265,.233,-4.27,.04,.46,steel,m.metal)
    cyl(-3.265,.455,-4.27,.218,.071,ink)
    cyl(-3.265,.034,-4.27,.201,.037,steel,m.metal)
  }
  solid(-3.29,-3.838,1.87,1.295)
}

function workstation(k,m,type,x,z,number){
  const {box,flat,face,beam}=k, pc=type==='desktop'
  if(pc){
    k.shadow(x,z-.156,.576,.336,.766)
    k.shadow(x,z+.157,.648,.259,.766)
    box(x,.775,z-.163,.204,.017,.147,ink)
    box(x,.863,z-.193,.052,.185,.047,steel)
    box(x,1.034,z-.16,.526,.317,.043,ink)
    face(x,1.043,z-.135,.499,.278,screen(type))
    box(x+.206,.886,z-.136,.014,.007,.005,0x63f1da,m.lit)
    box(x,.781,z+.153,.402,.026,.141,ink)
    flat(x,z+.153,.395,.131,keyboard(),.795)
    box(x+.31,.783,z+.14,.06,.03,.094,0x2c3034)
    beam([x+.31,.78,z+.14],[x+.355,.771,z-.145],.005,ink)
    beam([x+.355,.771,z-.145],[x+.292,.771,z-.216],.005,ink)
    beam([x+.292,.771,z-.216],[x+.02,.775,z-.197],.005,ink)
    box(x-.346,.42,z-.046,.171,.407,.382,0x202529)
    box(x-.346,.577,z+.147,.144,.031,.017,0x444a4f)
    box(x-.346,.494,z+.149,.018,.018,.018,0x59d6e2,m.lit)
    box(x-.346,.189,z-.05,.202,.042,.388,steel)
    box(x-.431,.45,z-.05,.018,.515,.196,steel)
  }else{
    k.shadow(x,z,.698,.441,.766)
    const paint=number%3===0?0xa7a9a7:0x242b2e
    box(x,.779,z,.394,.022,.256,paint,m.metal)
    box(x,.906,z-.127,.392,.242,.017,0x22252b)
    face(x,.907,z-.117,.372,.207,screen(type))
    flat(x,z-.044,.346,.119,keyboard(),.792)
    box(x,.791,z+.072,.112,.003,.063,0x575a61)
  }
}
function studyChair(k,m,x,z,stool=false){
  const {box,beam,cyl,shadow}=k
  shadow(x,z,.92,.75,.014)
  if(stool){
    cyl(x,.035,z,.185,.055,chrome,m.metal)
    cyl(x,.236,z,.034,.401,steel,m.metal)
    cyl(x,.461,z,.193,.06,ink)
    box(x,.661,z+.198,.357,.158,.034,0x9e5b34,m.wood)
    for(const side of [-1,1])beam([x+side*.136,.421,z],[x+side*.136,.664,z+.224],.019,chrome,m.metal)
    return
  }
  box(x,.446,z,.437,.061,.416,0x30363c)
  box(x,.754,z+.217,.433,.217,.061,0x31363c)
  for(const side of [-1,1]){
    const a=x+.188*side
    box(a,.228,z-.158,.027,.456,.028,ink)
    beam([a,.01,z+.182],[a,.817,z+.236],.028,ink)
    box(a,.117,z,.028,.031,.357,ink)
  }
}
function desk(k,m,x,z,width){
  const {box,shadow}=k
  shadow(x,z,width*1.5,1.52,.011)
  box(x,.742,z,width,.046,.718,0xfaf8f3)
  box(x,.701,z,width-.03,.048,.681,0x303638)
  for(const side of [-1,1]){
    const a=x+(width*.5-.053)*side
    for(const end of [-1,1])box(a,.351,z+end*.298,.04,.702,.04,ink)
    box(a,.174,z,.04,.04,.596,ink)
  }
  box(x,.336,z-.297,width-.105,.05,.041,ink)
}
function labRows(k,m,solid,type){
  for(let r=0;r<3;r++){
    const z=-1.62+r*1.93
    for(const side of [-1,1]){
      const n=type==='laptop'&&side<0?1:type==='robot'?2:3
      const x=(1.42+(n-1)*.484)*side
      desk(k,m,x,z,n*.968)
      solid(x,z+.268,n*.968,1.261)
      for(let i=0;i<n;i++){
        const dx=(1.42+i*.968)*side
        workstation(k,m,type,dx,z,r+i)
        studyChair(k,m,dx,z+.64,type==='laptop')
      }
    }
  }
}
function examRows(k,m,solid){
  const {box,beam,shadow}=k
  for(let row=0;row<5;row++)for(const side of [-1,1])for(let column=0;column<3;column++){
    const x=side*(1.42+column*1.14), z=-2.32+row*1.34
    const color=[0xbd7742,0xb56f3a,0xcf824b,0xa2663e][(row+column)%4]
    shadow(x,z,.92,1.21,.013)
    box(x,.448,z,.478,.047,.431,color,m.wood)
    for(const off of [-.082,.082])box(x,.772+off,z+.227,.493,.149,.039,color,m.wood)
    for(const s of [-1,1]){
      const a=x+s*.215
      box(a,.034,z,.035,.046,.604,ink)
      beam([a,.032,z+.195],[a,.902,z+.253],.032,ink)
      box(a,.226,z-.167,.031,.439,.035,ink)
      box(a,.405,z,.03,.042,.445,ink)
    }
    // Individual flip-up writing pad and handout.
    beam([x+.227,.224,z-.167],[x+.298,.726,z-.252],.035,ink)
    box(x+.303,.696,z-.134,.038,.046,.54,ink)
    box(x+.135,.741,z-.37,.457,.04,.343,0xdab181,m.wood)
    if((row+column)%3!==0){
      box(x+.122,.763,z-.371,.208,.003,.295,0xfffbeb)
      box(x+.248,.767,z-.38,.014,.014,.159,0x3a527a)
    }
    solid(x+.039,z-.117,.574,.858)
  }
}
function sideBench(k,m,solid){
  const {origin,box}=k
  origin(-4.345,0,Math.PI/2)
  for(let r=-1;r<=1;r++){
    desk(k,m,r*2.22,0,2.192)
    for(const i of [-1,1]){
      const x=r*2.22+i*.527
      box(x,.785,0,.427,.034,.281,0x252a2e)
      box(x,.804,0,.066,.004,.023,0xb5bdc3)
      studyChair(k,m,x,.648,true)
    }
  }
  origin()
  solid(-4.077,0,1.281,6.66)
}

function hardwarePanel(k){
  const {box,face}=k
  const parts=print('pc-parts',768,512,(g,w,h)=>{
    const random=seeded(1752)
    g.fillStyle=gradient(g,w,h,['#d5b079','#e7c897','#bf9b6c']);g.fillRect(0,0,w,h)
    g.fillStyle='#313637';g.font='bold 25px Arial';g.fillText('Computer hardware',31,47)
    g.font='17px monospace'
    for(const [i,label] of ['Main board','Processor','Power supply','Memory','Disk drives','Cooling'].entries()){
      const x=30+(i%3)*249,y=70+Math.floor(i/3)*217
      g.fillStyle='#293330';g.fillText(label,x,y+175)
      g.fillStyle='#4e382a';g.fillRect(x+5,y+5,198,143)
      g.fillStyle=['#244e48','#324740','#282a2e','#2e4537','#827a6a','#191d1e'][i]
      g.fillRect(x,y,198,143)
      if([2,4,5].includes(i)){
        g.fillStyle='#111a1d';g.beginPath();g.arc(x+99,y+71,64,0,2*Math.PI);g.fill()
        for(let j=0;j<14;j++){
          g.fillStyle=i===4?'#c8ccd0':'#46484b'
          const angle=j*Math.PI/7
          g.beginPath();g.arc(x+99+Math.cos(angle)*36,y+71+Math.sin(angle)*36,23,0,2*Math.PI);g.fill()
        }
        g.fillStyle='#93999c';g.beginPath();g.arc(x+99,y+71,21,0,2*Math.PI);g.fill()
      }else{
        for(let n=0;n<230;n++){
          g.fillStyle=['#c9a663','#212c28','#b0ac90'][n%3]
          g.fillRect(x+random()*171,y+random()*131,random()*22,random()*8)
        }
        if(i===3){
          for(let row=0;row<3;row++){
            g.fillStyle='#a8b272';g.fillRect(x+4,y+8+row*46,191,36)
            for(let j=0;j<7;j++){g.fillStyle='#1f2822';g.fillRect(x+9+j*26,y+14+row*46,21,21)}
          }
        }else{
          g.fillStyle='#252a2b';g.fillRect(x+43,y+14,112,112)
          g.fillStyle=i===1?'#c4c2b2':'#474944';g.fillRect(x+52,y+23,94,94)
        }
      }
    }
  })
  box(-3,1.873,4.792,2.68,1.806,.086,ink)
  face(-3,1.873,4.743,2.577,1.707,parts,0xffffff,Math.PI)
}
function makerBench(k,m,solid){
  const {box,cyl,beam,origin}=k, gold=0xe9aa30, blue=0x107e94
  origin(4.194,0,-Math.PI/2)
  desk(k,m,0,0,4.74)
  // Teaching 3D printer. Carriage, belt, print bed and filament spool.
  box(-1.53,.809,0,.672,.074,.602,ink)
  box(-1.53,.904,0,.493,.083,.484,steel)
  box(-1.53,.957,0,.477,.024,.467,0xdcd7ca)
  for(const x of [-1.834,-1.226]){
    box(x,1.195,0,.036,.754,.039,ink)
    box(x,1.197,.021,.009,.728,.008,chrome)
    box(x,1.287,.044,.069,.097,.051,ink)
  }
  box(-1.53,1.563,0,.66,.05,.052,ink)
  box(-1.53,1.283,.052,.66,.044,.053,ink)
  box(-1.523,1.249,.075,.129,.118,.083,gold)
  cyl(-1.523,1.168,.079,.021,.052,0xe0c07e)
  for(let j=0;j<6;j++)cyl(-1.523,.98+j*.023,.079,.084-j*.005,.021,blue)
  beam([-1.656,1.716,-.091],[-1.656,1.716,.09],.243,gold,undefined,true)
  beam([-1.656,1.716,-.116],[-1.656,1.716,.116],.056,ink,undefined,true)
  beam([-1.545,1.7,.049],[-1.521,1.307,.077],.009,gold)
  // Tracked robot with two ultrasonic range sensors.
  box(-.259,.896,0,.509,.107,.318,blue)
  for(const x of [-.491,-.027]){
    box(x,.873,0,.099,.165,.464,ink)
    for(let j=-3;j<=3;j++)box(x,.961,j*.061,.113,.019,.047,0x434648)
  }
  box(-.259,1.015,0,.29,.158,.194,0x164640)
  for(const x of [-.327,-.191]){
    beam([x,1.024,.096],[x,1.024,.153],.105,chrome,m.metal,true)
    beam([x,1.024,.153],[x,1.024,.159],.07,ink,undefined,true)
  }
  // Four-legged robot with articulated hip and knee joints.
  box(1.162,1.131,0,.647,.184,.268,gold)
  box(.843,1.167,0,.138,.131,.255,ink)
  for(const x of [.941,1.37])for(const z of [-.171,.171]){
    const a=x+(x>1?-.096:.096)
    box(x,1.078,z,.117,.132,.131,ink)
    beam([x,1.066,z],[a,.951,z],.063,gold)
    beam([a,.951,z],[x,.79,z],.045,ink)
    cyl(x,.789,z,.037,.054,ink)
  }
  origin()
  solid(4.194,0,.744,4.74)
  // Network cabinet mounted high above the worktop.
  box(4.619,2.091,0,.427,.854,1.298,ink)
  for(const side of [-1,1])box(4.394,2.091,side*.603,.051,.818,.031,blue)
  for(let j=0;j<3;j++){
    box(4.368,1.868+.216*j,0,.053,.156,1.127,0x393e40)
    for(let i=-6;i<=6;i++){
      const z=i*.082,y=1.868+.216*j
      box(4.335,y,z,.031,.051,.067,0x101619)
      box(4.333,y+.045,z,.024,.012,.012,i%4?0x72eea5:gold,m.lit)
      if(j===0&&i%2){
        beam([4.32,y,z],[4.186,y-.061,z-.052],.014,linen)
        beam([4.186,y-.061,z-.052],[4.322,y+.217,z-.084],.014,linen)
      }
    }
  }
}

export function furnishRoom(group,materials,solid,type){
  const k=kit(group,materials)
  classroomShell(k,materials,solid,type)
  if(type==='exam')examRows(k,materials,solid)
  else labRows(k,materials,solid,type)
  if(type==='laptop')sideBench(k,materials,solid)
  if(type==='robot')makerBench(k,materials,solid)
  if(type==='robot'||type==='desktop')hardwarePanel(k)
  k.done()
  return {seat:[1.42,-.98],yaw:0}
}

// Lounge-only fittings: preserve the teaching desk and screen, replace student
// workstations with a fictional seating arrangement. No actual campus seating plan.
export function furnishLounge(group,materials,solid){
 const k=kit(group,materials)
 classroomShell(k,materials,solid,'desktop',true)
 for(const chair of loungeChairs){
  k.origin(chair.x,chair.z,chair.yaw)
  studyChair(k,materials,0,0)
  k.origin()
  if(chair.id!==LECTURER)solid(chair.x,chair.z,.48,.48)
 }
 k.done()
 return {seat:[loungeChairs[0].x,loungeChairs[0].z],yaw:0}
}
export function createLoungeDoor(unit,m){
 const pivots=[]
 for(const sign of [-1,1]){
  const pivot=new T.Group();pivot.position.set(sign*.947,0,4.98);unit.add(pivot)
  const b=kit(pivot,m)
  b.box(-sign*.46,1.18,0,.92,2.35,.065,0xa06942,m.wood)
  b.box(-sign*.78,1.11,.056,.145,.054,.076,0xd2ad66,m.metal)
  b.done();pivots.push({pivot,sign})
 }
 let target=1,amount=1;const apply=()=>{for(const {pivot,sign} of pivots)pivot.rotation.y=-sign*amount*Math.PI/2}
 apply()
 return {setOpen(open){target=open?1:0},update(dt){amount+=(target-amount)*(1-Math.exp(-8*dt));apply()}}
}
