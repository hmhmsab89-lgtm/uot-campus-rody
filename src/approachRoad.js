import {kit,mapped,surface} from './kit.js'
import {gate} from './layout.js'

// On entering through the arch, walk across the forecourt, then turn right
// alongside the western classroom block. The second garden sits inside that bend.
export function approachRoad(scene,solid,m){
  const {box,beam,cyl,flat,face,shadow,origin,done}=kit(scene,m)
  const z=gate.z, silver=0x68767a, white=0xeee5d6, green=0x12493f
  flat(4.58,55.45,38.77,23.08,m.grey,.005)
  flat(11.73,z,24.38,8.54,m.tile,.012,0xddd6c8)
  flat(0,47.84,5.94,28.07,m.pink,.017)
  for(const s of [-1,1]){
    flat(1.96*s,51.86,1.03,17.9,m.yellow,.021)
    flat(12.88,z+1.96*s,21.82,1.03,m.yellow,.02)
  }
  flat(12.96,z,21.92,2.89,m.pink,.022)
  for(const [x,zz,w,d] of [[10.16,50.01,12.96,5.44],[-9.01,48.37,10.99,8.82],[10.88,65.28,23.87,3.29]]){
    flat(x,zz,w,d,m.grass,.032)
    for(const s of [-1,1]){
      box(x,.104,zz+s*d*.5,w+.12,.203,.119,0xc9b48f)
      box(x+s*w*.5,.104,zz,.119,.203,d,0xc9b48f)
    }
  }
  const signs=[
    ['كلية علوم الحاسوب','COMPUTER SCIENCE','↑'],
    ['حديقة الطلبة','STUDENT GARDEN','↗'],
    ['البوابة الرئيسية','MAIN GATE','↖']
  ].map(([ar,en,arrow])=>mapped(surface(768,173,(g,w,h)=>{
    g.fillStyle='#164342';g.fillRect(0,0,w,h)
    g.fillStyle='#e6b957';g.fillRect(0,0,138,h)
    g.font='bold 108px Arial';g.fillStyle='#193637';g.textAlign='center';g.fillText(arrow,69,116)
    g.fillStyle='#fffcef';g.font='bold 61px Vazirmatn,Arial';g.fillText(ar,451,83,564)
    g.font='bold 30px Arial';g.fillStyle='#ffe1a1';g.fillText(en,453,139)
  })))
  function directions(x,zz,turn,ids){
    origin(x,zz,turn)
    for(const s of [-1,1]){
      const u=.951*s
      cyl(u,1.17,0,.038,2.34,silver,m.metal)
      cyl(u,.16,0,.082,.32,0x465153)
    }
    for(let i=0;i<ids.length;i++){
      box(0,2.12-i*.561,0,2.29,.52,.113,green)
      face(0,2.12-i*.561,.068,2.273,.51,signs[ids[i]])
    }
    shadow(0,0,3.2,.75,.054)
    solid(x,zz,2.34*Math.abs(Math.cos(turn))+.12,2.34*Math.abs(Math.sin(turn))+.12)
    origin()
  }
  directions(-2.13,56.13,Math.PI*.31,[0,1])
  directions(-3.39,29.86,Math.PI,[2])

  directions(19.14,33.35,Math.PI/2,[0,1])
  // Edge of the red multi-use sports court beyond the arch.
  flat(3.72,78.2,35.55,20.6,m.cement,.013,0xc06963)
  flat(3.72,78.2,28.3,15.13,m.cement,.019,0x8ba792)
  for(const zz of [70.62,85.78])box(3.72,.026,zz,28.38,.022,.086,white)
  for(const x of [-10.46,3.72,17.9])box(x,.026,78.2,.083,.022,15.25,white)
  for(let i=0;i<44;i++){
    const at=j=>[3.72+2.42*Math.cos(j*Math.PI/22),.033,78.2+2.42*Math.sin(j*Math.PI/22)]
    beam(at(i),at(i+1),.055,white)
  }
  for(let i=0;i<2;i++){
    const x=i?18.4:-10.96,dir=i?-1:1
    cyl(x,1.76,78.2,.096,3.52,green)
    box(x+dir*.69,3.256,78.2,1.38,.089,.107,silver)
    box(x+dir*1.36,3.356,78.2,.07,1.08,1.85,white)
    box(x+dir*1.667,3.03,78.2,.573,.044,.461,0xc64519)
  }
  const net=mapped(surface(64,64,(g,w,h)=>{
    g.strokeStyle='#374647';g.lineWidth=2
    g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(0,h);g.lineTo(w,0);g.stroke()
  }),[.141,.141],{alphaTest:.23})
  for(let i=0;i<=12;i++)cyl(-14.12+i*3,2.13,67.3,.052,4.26,green)
  for(const y of [.18,2.19,4.23])box(3.88,y,67.3,36,.043,.043,silver)
  face(3.88,2.2,67.3,36,4.08,net,0xffffff,Math.PI)
  solid(3.88,67.29,36,.122)
  for(const x of [-4,6.2,16.2]){
    cyl(x,2.21,63.08,.067,4.42,silver,m.metal);solid(x,63.08,.145,.145)
    cyl(x,.18,63.08,.196,.36,0x807b74)
    box(x,4.478,63.08,.327,.37,.327,0xfff4d1,m.lit)
    box(x,4.726,63.08,.469,.134,.469,green)
    shadow(x,63.08,1.26,1.26,.041)
  }
  done()
}
