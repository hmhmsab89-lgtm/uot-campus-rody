import { levels, labels, stairs } from './floors.js'

const gold = '#ffce54', ink = '#16242d', paper = '#eaf1f4', mint = '#82e5bd'
const tau = Math.PI * 2

function line(g, points, color, width) {
  g.beginPath()
  for (const [x,y] of points) g.lineTo(x,y)
  g.strokeStyle=color
  g.lineWidth=width
  g.stroke()
}
function text(g, str, x, y, size, color=paper, maxWidth=2000, align='center', numbers=false) {
  g.font='700 '+size+'px '+(numbers ? '"Barlow Condensed",Arial' : 'Vazirmatn,Arial')
  g.textAlign=align
  g.textBaseline='middle'
  g.direction=numbers?'ltr':'rtl'
  g.fillStyle=color
  g.fillText(str,x,y,maxWidth)
}
function circle(g,x,y,r,color) {
  g.beginPath()
  g.arc(x,y,r,0,tau)
  g.fillStyle=color
  g.fill()
}
function check(g,x,y,size) {
  circle(g,x,y,size,mint)
  line(g,[[x-size*.5,y],[x-size*.13,y+size*.38],[x+size*.54,y-size*.36]],ink,size*.22)
}
function pin(g) {
  g.save()
  g.rotate(Math.PI/4)
  g.fillStyle=ink
  g.fillRect(-15,-15,30,30)
  g.fillStyle=gold
  g.fillRect(-12,-12,24,24)
  g.fillStyle='#76501d'
  g.fillRect(-5,-5,10,10)
  g.restore()
}
function arrow(g, cone=false) {
  if (cone) {
    const light=g.createRadialGradient(0,0,0,0,0,80)
    light.addColorStop(0,'#afe8ffbc')
    light.addColorStop(1,'#89e2ff00')
    g.fillStyle=light
    g.beginPath()
    g.moveTo(0,0)
    g.arc(0,0,80,-2.24,-.9)
    g.fill()
  }
  g.beginPath()
  g.moveTo(0,-24)
  g.lineTo(18,19)
  g.lineTo(0,12)
  g.lineTo(-18,19)
  g.closePath()
  g.strokeStyle=ink
  g.lineWidth=6
  g.stroke()
  g.fillStyle='white'
  g.fill()
}

const inRoom=(pt,room)=>pt && pt.z < -7.25 && Math.abs(pt.x-room.x)<5
function roomColor(room,target,visited) {
  if (inRoom(target,room)) return '#685832'
  if (visited.has(room.id)) return '#315c55'
  return room.office?'#305562':'#41515d'
}

// Building dimensions are metres, with north along the negative z axis.
function plan(g,rooms,floor,target,visited) {
  const end=2.9
  const wall=points=>line(g,points,'#c1cfd0',.2)
  g.fillStyle='#687984'
  g.fillRect(-20,-7.25,40,5)
  g.fillRect(-2.65,-2.25,5.3,end+2.25)
  g.fillStyle='#43545d'
  g.fillRect(-8,-2.25,4.4,5.6)
  for (const r of rooms) {
    const x=r.x, focus=inRoom(target,r)
    g.fillStyle=roomColor(r,target,visited)
    g.fillRect(x-5,r.z-5,10,10)
    wall([[x-5,-7.25],[x-5,r.z-5],[x+5,r.z-5],[x+5,-7.25]])
    wall([[x-5,-7.25],[x-1,-7.25]])
    wall([[x+1,-7.25],[x+5,-7.25]])
    g.fillStyle=focus?gold:'#92a5a9'
    g.fillRect(x-1,-7.35,2,.2)
    // Door swings show which side of the wall is the room.
    g.beginPath()
    g.arc(x-1,-7.25,2,-Math.PI/2,0)
    g.strokeStyle='#f5faf957'
    g.lineWidth=.065
    g.stroke()
    line(g,[[x-1,-7.25],[x-1,-9.25]],'#d5e0e6',.1)
  }
  wall([[-20,-7.25],[-20,-2.25],[-8,-2.25],[-8,3.35],[-3.6,3.35],[-3.6,-2.25],[-2.65,-2.25],[-2.65,end]])
  wall([[20,-7.25],[20,-2.25],[2.65,-2.25],[2.65,end]])
  if (floor>0) wall([[-2.65,end],[2.65,end]])
  else {
    wall([[-2.65,end],[-1.4,end]])
    wall([[1.4,end],[2.65,end]])
  }
  for (const x of [stairs.up,stairs.down]) {
    const up=x===stairs.up
    if (up?floor===levels.length-1:floor===0) {
      g.fillStyle='#293a44'
      g.fillRect(x-1,-2.25,2,3.6)
      continue
    }
    for (let i=0;i<9;i++) {
      const z=stairs.base+i*.44
      line(g,[[x-.94,z],[x+.94,z]],'#8ba0aa',.09)
    }
    g.save()
    g.translate(x,-.52)
    if (up) g.rotate(Math.PI)
    const path=[[0,1.25],[0,-1.25],[-.54,-.57],[0,-1.25],[.54,-.57]]
    line(g,path,ink,.4)
    line(g,path,paper,.15)
    g.restore()
  }
}

function roomLabels(g,rooms,player,large,target,visited) {
  for (const r of rooms) {
    const near=inRoom(player,r),focus=inRoom(target,r)
    const color=focus?gold:visited.has(r.id)?mint:paper
    if (large) {
      // Keep the label clear of a player or objective at the teaching wall.
      const south=(near&&player.z< -13) || (focus&&target.z< -13)
      const y=south?-11.9:-15.5
      const id=r.office?(r.id==='REG'?'التسجيل':'المالية'):r.id
      if (south) {
        g.fillStyle=roomColor(r,target,visited)
        g.fillRect(r.x-4.55,y-.9,9.1,3.4)
      }
      const subtitle=r.id==='REG'?'تقديم الطلب':r.id==='FIN'?'دفع الرسوم':r.name
      text(g,id,r.x,y,r.office?1.52:1.94,color,8.8,'center',!r.office)
      text(g,subtitle,r.x,y+1.67,1.23,paper,8.88)
      if (visited.has(r.id)) check(g,r.x+3.96,-16.22,.66)
    } else {
      if (Math.abs(player.x-r.x)>15 || player.z>2.9) continue
      const id=r.id==='REG'?'التسجيل':r.id==='FIN'?'المالية':r.id
      const z=near&&player.z< -12.5?-9.9:focus||near?Math.max(player.z-10.2,-14.87):-10.65
      g.save()
      g.translate(r.x,z)
      g.rotate(player.yaw)
      text(g,id,0,0,r.office?2.05:2.5,color,8.6,'center',!r.office)
      g.restore()
    }
  }
}

// The large canvas uses a fixed north-up 990 × 770 design grid.
function captions(g,floor) {
  text(g,'الطابق '+labels[floor],938,72,47,paper,550,'right')
  const step=floor===0?'صعود':floor===levels.length-1?'نزول':'صعود ونزول'
  text(g,'الدرج',193,539,32)
  text(g,step,193,580,25,'#becfd6')
  line(g,[[270,548],[307,548]],'#93adb8',2)
  circle(g,307,548,4,'#93adb8')
  text(g,floor===0?'مدخل الكلية':'الاستراحة',740,549,30)
  line(g,[[572,548],[624,548]],'#93adb8',2)
  circle(g,572,548,4,'#93adb8')
  g.save()
  g.translate(93,77)
  for (let i=0;i<24;i++) {
    if (i>1 && i<23) line(g,[[0,-41],[0,i%6?-36:-31]],'#aac1cb',2)
    g.rotate(tau/24)
  }
  text(g,'N',0,-37,26,gold,40,'center',true)
  g.translate(0,4)
  g.scale(.89,.89)
  arrow(g)
  g.restore()
  line(g,[[53,653],[937,653]],'#ffffff36',2)
  for (const [x,label,marker] of [[880,'موقعك',arrow],[565,'الوجهة',pin],[270,'حضور مسجّل',ctx=>check(ctx,0,0,18)]]) {
    g.save()
    g.translate(x,709)
    marker(g)
    text(g,label,-38,0,30,paper,190,'right')
    g.restore()
  }
}

export function indoorMap(player,floor,target,large=false,route=[],visited=new Set()) {
  const g=document.getElementById(large?'bigMap':'radar').getContext('2d')
  const {width,height}=g.canvas
  const w=large?990:440,h=large?770:440
  const rooms=levels[floor]
  const scale=large?22:16
  g.save()
  g.scale(width/w,height/h)
  g.fillStyle='#24323d'
  g.fillRect(0,0,w,h)
  g.lineCap=g.lineJoin='round'
  if (large) {
    for (let i=11;i<w;i+=44) line(g,[[i,0],[i,h]],'#ffffff08',1)
    for (let i=22;i<h;i+=44) line(g,[[0,i],[w,i]],'#ffffff08',1)
    captions(g,floor)
  }
  g.save()
  g.translate(w/2,large?530:h/2)
  if (!large) g.rotate(-player.yaw)
  g.scale(scale,scale)
  if (!large) g.translate(-player.x,-player.z)
  plan(g,rooms,floor,target,visited)
  if (route.length) {
    line(g,route,'#3629169e',.7)
    line(g,route,gold,.36)
  }
  roomLabels(g,rooms,player,large,target,visited)
  g.translate(player.x,player.z)
  g.scale(1/scale,1/scale)
  if (target) {
    const dx=target.x-player.x,dz=target.z-player.z
    const angle=Math.atan2(dz,dx),distance=Math.min(large?Infinity:180,Math.hypot(dx,dz)*scale)
    g.save()
    g.translate(Math.cos(angle)*distance,Math.sin(angle)*distance)
    if (!large) g.rotate(player.yaw)
    pin(g)
    g.restore()
  }
  g.rotate(player.yaw)
  arrow(g,true)
  g.restore()
  if (!large) {
    const x=220-193*Math.sin(player.yaw),y=220-193*Math.cos(player.yaw)
    circle(g,x,y,21,'#1c2429df')
    text(g,'N',x,y,28,paper,36,'center',true)
  }
  g.restore()
}
