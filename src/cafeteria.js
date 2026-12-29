import * as T from 'three'
import {kit,mapped,seeded,surface} from './kit.js'
import {createPeople,seatedStudent} from './people.js'

const {PI}=Math
const charcoal=0x424640,iron=0x575f5a,slate=0x3d5553,green=0x688575
const rust=0x956a51,cream=0xe9e0c9,rim=0xacafa7,steel=0xd2d3ca
const floor=.039
const east=19.44,doorZ=-19.44

function finishes(){
  const rnd=seeded(892)
  // Dappled paint with old screw holes, chips and fine mineral stains.
  function worn(g,w,h,density=1){
    for(let i=0;i<w*h*density*.033;i++){
      g.fillStyle=rnd()>.48?'#39291519':'#ffffff36'
      g.fillRect(w*rnd(),h*rnd(),rnd()*3+1,rnd()*1.3+1)
    }
    for(let i=0;i<43*density;i++){
      const x=rnd()*w,y=rnd()*h,r=2+rnd()**4*52
      const grad=g.createRadialGradient(x,y,0,x,y,r)
      grad.addColorStop(0,'#78543618');grad.addColorStop(1,'#83624400')
      g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
      if(r<7){
        g.fillStyle='#63412857';g.fillRect(x,y,r,1.5)
        g.fillStyle='#67492919';g.fillRect(x+.2,y,r*.4,2+rnd()*21)
      }
    }
  }
  const paint=mapped(surface(512,512,(g,w,h)=>{
    g.fillStyle='#e8e4d7';g.fillRect(0,0,w,h)
    worn(g,w,h,1.55)
    for(let j=0;j<5;j++){
      g.beginPath();g.moveTo(w*rnd(),0)
      g.strokeStyle='#786c5e29';g.lineWidth=.85
      let x=rnd()*w,y=8+rnd()*320
      g.beginPath();g.moveTo(x,y)
      for(let i=0;i<7;i++){x+=rnd()*12-6;y+=rnd()*8;g.lineTo(x,y)}
      g.stroke()
    }
  }),[2.8,2.6],{roughness:.92,emissive:0x25231e})
  const tile=mapped(surface(384,384,(g,w,h)=>{
    g.fillStyle='#908f7f';g.fillRect(0,0,w,h)
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      g.fillStyle=['#edeada','#e6e3d5','#dedccc','#edebdf'][Math.floor(rnd()*4)]
      g.fillRect(i*64,j*64,62,62)
      g.fillStyle='#fff9';g.fillRect(i*64,j*64,62,1.5)
      g.fillStyle='#706d642b';g.fillRect(i*64,j*64+60,62,2)
    }
    worn(g,w,h,.35)
  }),[1.23,1.23],{roughness:.54,emissive:0x1a1c19})
  const terrazzo=mapped(surface(384,384,(g,w,h)=>{
    g.fillStyle='#c7bfa8';g.fillRect(0,0,w,h)
    for(let i=0;i<4300;i++){
      g.fillStyle=['#e8dfce','#868277','#ada995','#c5c2b4','#746e5e','#f5ebd4'][i%6]
      g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,rnd()*3)
    }
    for(let i=0;i<4;i++){
      g.fillStyle='#58554492';g.fillRect(i*96,0,1.5,h);g.fillRect(0,i*96,w,1.5)
    }
  }),[1.56,1.56],{roughness:.65,emissive:0x191714})
  const print=(w,h,draw)=>new T.MeshBasicMaterial({vertexColors:true,map:surface(w,h,(g,w,h)=>{
    g.textAlign='center';g.direction='rtl';g.fillStyle='#e7dfca';g.fillRect(0,0,w,h)
    draw(g,w,h)
    worn(g,w,h,.96)
  })})
  const sign=print(512,172,(g,w,h)=>{
    g.strokeStyle='#5c786a';g.lineWidth=5;g.strokeRect(7,7,w-14,h-14)
    g.font='bold 109px Vazirmatn, Arial'
    g.fillStyle='#30554a';g.fillText('كافتريا',w*.5,113,395)
    for(const x of [20,w-20])for(const y of [20,h-20]){
      g.fillStyle='#7e5339';g.fillRect(x-3,y-3,6,6)
    }
    g.fillStyle='#99603988'
    for(let i=0;i<61;i++)g.fillRect(w*rnd(),h-3-rnd()**4*16,2+rnd()*9,1+rnd()*4)
  })
  const menu=print(512,390,(g,w,h)=>{
    g.fillStyle='#e8e9dd';g.fillRect(0,0,w,h)
    for(const [i,item] of ['شاي','قهوة','لفّة فلافل'].entries()){
      const y=93+i*117
      g.font='bold 55px Vazirmatn, Arial'
      g.fillStyle='#233852';g.fillText(item,369,y,214)
      g.fillStyle='#8c3c2b';g.fillText(['٥٠٠','١٠٠٠','١٥٠٠'][i],109,y)
      if(i<2){g.fillStyle='#b0aca1';g.fillRect(28,y+27,456,2)}
    }
  })
  const pool=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:surface(96,96,g=>{
    const ramp=g.createRadialGradient(48,48,0,48,48,48)
    ramp.addColorStop(0,'#eaf7e639');ramp.addColorStop(1,'#eaf7e600')
    g.fillStyle=ramp;g.fillRect(0,0,96,96)
  })})
  const glass=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  return {paint,tile,terrazzo,sign,menu,pool,glass}
}

function entry(b,m,{sign},solid){
  const {box,face,beam,flat}=b
  // Match the two ground-floor bays of the east wall. The building above
  // continues uninterrupted. Local -X looks south along the narrow alley.
  for(const s of [-1,1]){
    box(2.15*s,1.8,-.113,2.18,3.6,.226,0xfbf8f0,m.cream)
    box(1*s,1.8,-.088,.166,3.6,.296,0xe2d3bc,m.stone)
    box(2.147*s,.147,.03,2.18,.294,.083,0x8a8375,m.cement)
    box(2.147*s,.309,.058,2.18,.053,.099,0xafa79b,m.cement)
    box(3.126*s,1.8,.047,.2,3.6,.16,0xe9dcc4,m.cream)
    solid(2.07*s,-.059,2.34,.336)
    // Faded blue folding steel shutters parked at the jambs.
    box(.935*s,1.23,.079,.078,2.449,.129,slate)
    box(1.179*s,1.217,.14,.406,2.358,.069,0x435650)
    for(let i=0;i<6;i++){
      const x=(.996+.071*i)*s
      box(x,1.218,.191,.045,2.34,.047,i%2?0x778c82:0x647870)
      for(const y of [.31,1.18,2.064])box(x,y,.218,.041,.104,.013,rust)
    }
    for(let i=0;i<5;i++){
      const y=.11+i*.445
      for(const t of [-1,1])beam([(1.17+t*.171)*s,y,.224],[(1.17-t*.171)*s,y+.445,.224],.026,slate)
    }
    box(.999*s,1.12,.259,.027,.206,.034,rim,m.metal)
    for(const y of [1.021,1.22])box(.999*s,y,.224,.028,.023,.067,iron)
  }
  box(0,3.023,-.108,1.847,1.154,.216,0xfaf7ee,m.cream)
  box(0,2.443,.057,2.85,.091,.187,slate)
  box(0,2.51,.065,2.89,.043,.237,0x8d938c,m.metal)
  flat(0,.048,1.81,.452,m.cement,.041,0xcac2ae)
  box(0,2.862,.049,1.478,.522,.062,iron)
  face(0,2.862,.084,1.441,.481,sign)
  box(-1.512,2.855,.555,.048,.049,1.172,iron)
  beam([-1.512,3.214,.031],[-1.512,2.87,1.028],.031,iron)
  for(const z of [.258,.982])box(-1.512,2.765,z,.026,.211,.028,rust)
  box(-1.512,2.492,.628,.055,.369,1.002,slate)
  for(const s of [-1,1])face(-1.512+s*.031,2.49,.628,.97,.335,sign,0xffffff,s*PI/2)
}

function room(b,m,f,solid){
  const {box,flat,shadow}=b
  flat(0,-3.598,6.38,7.22,f.terrazzo,floor)
  box(0,3.462,-3.646,6.44,.247,7.278,0xdadbd1,f.paint)
  box(0,1.69,-7.197,6.44,3.38,.177,0xffffff,f.paint)
  box(0,.952,-7.094,6.14,1.85,.04,0xf1f5e7,f.tile)
  box(0,1.906,-7.084,6.14,.073,.053,green)
  solid(0,-5.962,6.48,2.645)
  for(const s of [-1,1]){
    box(s*3.161,1.69,-3.651,.155,3.38,6.975,0xf1eee3,f.paint)
    solid(3.161*s,-3.651,.155,7.1)
    box(s*3.071,.715,-3.651,.038,1.407,6.91,0x9ebaab,f.tile)
    box(s*3.05,1.413,-3.651,.059,.06,6.91,slate)
    box(s*3.05,.098,-3.651,.059,.129,6.91,0x69736d)
    box(2.026*s,.715,-.239,2.109,1.407,.038,0x9ebaab,f.tile)
    box(2.026*s,1.413,-.26,2.109,.06,.043,slate)
    for(const z of [-1.901,-5.356]){
      const x=s*1.505
      box(x,3.291,z,1.565,.096,.222,0x7d827b)
      for(const side of [-1,1]){
        box(x+side*.734,3.216,z,.089,.065,.197,iron)
        b.beam([x-.737,3.219,z+.057*side],[x+.737,3.219,z+.057*side],.042,0xf5fff3,m.lit,true)
      }
      flat(x,z,4.2,4.07,f.pool,.047)
    }
    box(s*1.49,3.302,-3.51,.022,.028,6.94,0x918e81)
    shadow(s*2.957,-3.95,.821,7.5,.044)
  }
  box(0,3.294,-3.625,6.21,.107,.227,0xd4cab4,f.paint)
  // Floor darkening in the doorway and under the worktop.
  shadow(0,-.18,2.7,.483,.047)
  shadow(0,-5,8.99,1.659,.048)
  // Narrow ribbed rubber runner under the threshold.
  box(0,.046,-.587,1.413,.012,.671,0x554f46)
  for(let i=-9;i<=9;i++)box(i*.071,.054,-.587,.024,.005,.637,0x393832)
}

function tea(b,x,y,z){
  b.cyl(x,y+.009,z,.094,.017,cream)
  b.cyl(x,y+.075,z,.045,.119,0x974925)
  b.cyl(x,y+.135,z,.049,.02,0xe4ac62)
  b.cyl(x,y+.146,z,.043,.006,0x54210e)
  b.box(x+.057,y+.087,z,.019,.06,.014,cream)
  for(const h of [.056,.116])b.box(x+.05,y+h,z,.031,.012,.013,cream)
}
function wrap(b,x,y,z){
  b.cyl(x,y+.012,z,.156,.024,cream)
  b.box(x,y+.051,z,.229,.047,.133,0xb7773c)
  b.box(x,y+.078,z,.233,.033,.151,0x668637)
  for(const s of [-1,1])b.cyl(x+s*.052,y+.108,z,.052,.024,0xbc5334)
  b.box(x,y+.123,z,.225,.043,.141,0xe8b364)
}

function counter(d,m,f){
  const {box,face,cyl,beam,shadow}=d
  const rnd=seeded(179)
  box(0,.532,-5.1,6.17,.982,.766,0xc7cfbd,f.tile)
  box(0,1.022,-5.1,6.17,.053,.856,0x747872,m.metal)
  box(0,1.061,-5.1,6.17,.042,.881,0xd2d2c6,m.metal)
  box(0,.117,-4.706,6.17,.134,.042,iron)
  box(0,.933,-4.699,6.17,.059,.053,green)
  for(let i=-3;i<=3;i++)box(i*.855,.524,-4.691,.022,.736,.065,0x979c91,m.metal)
  // Painted steel shelving, with a few mismatched jars and stacked cups.
  box(-.51,.523,-6.791,4.97,.94,.514,iron)
  box(-.51,1.013,-6.806,5.01,.062,.57,rim,m.metal)
  for(let i=0;i<7;i++){
    const x=-2.63+i*.704
    box(x,.549,-6.53,.677,.814,.031,0x87978c)
    box(x,.85,-6.493,.192,.023,.054,iron)
  }
  for(const x of [-2.75,-1.99,-1.23,-.49]){
    box(x,1.92,-6.992,.039,1.402,.061,iron)
    for(const y of [1.423,1.932,2.411]){
      beam([x,y-.196,-6.991],[x,y,-6.755],.024,iron)
    }
  }
  for(const [level,y] of [1.423,1.932,2.411].entries()){
    box(-1.63,y,-6.876,2.565,.049,.34,0xb5b7a9,m.metal)
    for(let j=0;j<9;j++){
      if(rnd()<.155)continue
      const x=-2.689+j*.264,z=-6.868+rnd()*.057
      if(level===0&&j>4){
        for(let k=0;k<4;k++)cyl(x,y+.062+.045*k,z,.062,.069,cream)
      }else{
        const color=[0xa84838,0x506d71,0x899767,0xa0845a,0xb29c81][Math.floor(rnd()*5)]
        const h=.165+.125*rnd()
        cyl(x,y+.026+h*.5,z,.086,h,color)
        cyl(x,y+.038+h,z,.091,.029,0x494638)
        box(x,y+.021+h*.52,z+.084,.1,.084,.012,cream)
      }
    }
  }
  // A printed price list taped to the wall, clear of the cashier's head.
  box(.993,2.185,-7.07,1.019,.792,.031,0x776e63)
  face(.993,2.185,-7.05,.982,.754,f.menu)
  for(const x of [.598,1.388])box(x,2.562,-7.04,.131,.058,.007,0xd1c39e)
  // Worn drinks cooler, condenser grille, uneven rows of glass bottles.
  box(2.421,1.166,-6.489,1.04,2.216,.915,0xc9cbbf)
  box(2.421,1.218,-6.015,.91,1.706,.058,0x4c5150)
  box(2.421,1.223,-5.981,.841,1.582,.028,0x869c9e)
  for(let i=0;i<6;i++)box(2.42,.164+i*.031,-6.021,.893,.016,.04,iron)
  for(let i=0;i<5;i++){
    const y=.444+i*.309
    box(2.421,y,-5.917,.842,.027,.181,steel)
    for(let j=0;j<7;j++){
      if(rnd()<.156)continue
      const x=2.069+j*.116
      cyl(x,y+.109,-5.906,.045,.186,i===0?0x9fcbcd:0x704537)
      cyl(x,y+.211,-5.906,.023,.061,0xb3cfd1)
      cyl(x,y+.248,-5.906,.024,.017,0x884840)
      cyl(x,y+.104,-5.906,.047,.071,[0x548b99,0xb8543e,0x498265,0xc29457,0x354e82][i])
    }
  }
  for(const x of [1.953,2.889])box(x,1.228,-5.92,.063,1.664,.214,rim,m.metal)
  box(2.421,2.021,-5.917,.861,.036,.157,0xf2fff9,m.lit)
  face(2.421,1.228,-5.812,.868,1.605,f.glass,0xd3f5fb)
  box(2.849,1.204,-5.777,.023,.512,.038,iron)
  // Glass sandwich case at the end closest to the entrance alley.
  for(const x of [-2.792,-1.132])for(const z of [-5.403,-4.805])box(x,1.411,z,.032,.655,.032,iron)
  for(const y of [1.109,1.422]){
    box(-1.962,y,-5.101,1.715,.038,.64,rim,m.metal)
    for(let i=0;i<4;i++)wrap(d,-2.556+i*.39,y+.018,-5.035)
  }
  face(-1.962,1.408,-4.793,1.64,.559,f.glass,0xc8e4eb)
  box(-1.962,1.745,-5.101,1.775,.056,.701,iron)
  box(-1.962,1.692,-4.902,1.623,.034,.061,0xfff6cb,m.lit)
  // Stainless tea urn, spigot, inspection gauge and enamel kettle.
  const x=2.176,z=-5.09
  cyl(x,1.142,z,.311,.121,iron)
  cyl(x,1.508,z,.25,.659,steel,m.metal)
  for(const y of [1.205,1.261,1.789,1.852])cyl(x,y,z,.262,.033,0x8f968e,m.metal)
  for(const s of [-1,1]){
    box(x+s*.313,1.731,z,.137,.045,.058,0x2b2b2a)
    box(x+s*.203,1.517,z+.164,.013,.425,.019,cream)
  }
  cyl(x,1.894,z,.048,.064,charcoal)
  box(x,1.428,z+.311,.041,.041,.157,rim,m.metal)
  box(x,1.406,z+.374,.056,.102,.046,iron)
  box(x,1.486,z+.36,.026,.078,.053,0xa03622)
  cyl(x,1.169,z+.317,.048,.124,cream)
  cyl(1.342,1.214,z,.148,.217,0xe6dcc4)
  cyl(1.342,1.329,z,.151,.025,slate)
  cyl(1.342,1.365,z,.034,.048,iron)
  for(const s of [-1,1])beam([1.342+.131*s,1.306,z],[1.342+.093*s,1.484,z],.018,iron,m.metal,true)
  box(1.342,1.489,z,.206,.027,.029,charcoal)
  beam([1.232,1.173,z],[1.074,1.313,z],.053,cream,undefined,true)
  for(let i=0;i<3;i++)tea(d,.313+i*.237,1.083,-4.946)
  for(let j=0;j<6;j++)cyl(-.831,1.103+j*.03,-5.119,.142,.029,cream)
  box(-.254,1.104,-5.106,.296,.041,.208,0x7e584e)
  box(-.254,1.128,-5.11,.28,.011,.191,0xf6f0d7)
  box(-.178,1.142,-5.109,.014,.014,.164,0x374675)
  for(const [x,w] of [[-.831,.65],[.548,1.13],[1.342,.69],[2.176,1.04]])shadow(x,-5.051,w,.732,1.087)
}

function tables(d,m,parent,solid){
  const {box,cyl,shadow,beam}=d
  for(const side of [-1,1]){
    const x=side*2.024,z=-2.503+side*.137
    box(x,.795,z,.898,.052,1.433,iron)
    box(x,.826,z,.891,.016,1.425,0xdbcdb6,m.cement)
    for(const s of [-1,1]){
      box(x+.349*s,.659,z,.043,.114,1.282,green)
      box(x,.687,z+.624*s,.708,.102,.056,green)
      for(const t of [-1,1])cyl(x+.349*s,.412,z+.618*t,.029,.731,rim,m.metal)
    }
    shadow(x,z,1.583,2.742,.047)
    solid(x,z,.908,1.44)
    for(const s of [-1,1]){
      const p=z+s*.929
      cyl(x,.489,p,.223,.061,side>0?0x8f503c:0x4d7169)
      cyl(x,.451,p,.187,.034,iron)
      for(const u of [-1,1])for(const v of [-1,1]){
        beam([x+.146*u,.045,p+.146*v],[x+.112*u,.449,p+.112*v],.038,iron,m.metal,true)
      }
      shadow(x,p,.853,.854,.046)
      solid(x,p,.491,.503)
      if(side===1&&s===1)continue
      const guest=seatedStudent(side<0?s===1?1:3:0)
      guest.rotation.y=s<0?.03:PI-.07
      guest.position.set(x,floor,p)
      parent.add(guest)
    }
    tea(d,x+.254,.836,z-.441)
    wrap(d,x-.082,.836,z+.349)
    if(side<0)tea(d,x-.287,.836,z+.525)
    box(x-.287,.91,z-.163,.159,.148,.181,0xa06e55)
    box(x-.287,.987,z-.163,.114,.103,.061,cream)
    box(x+.285,.844,z+.205,.121,.018,.205,0x313538)
  }
}

export function cafeteria(scene,solid,m){
  const entrance=new T.Group(),inside=new T.Group(),f=finishes()
  entrance.position.set(east,0,doorZ)
  entrance.rotation.y=PI/2
  entrance.name='East alley · canteen'
  scene.add(entrance);entrance.add(inside)
  const block=(x,z,w,d)=>solid(east+z,doorZ-x,d,w)
  const exterior=kit(entrance,m),roomKit=kit(inside,m)
  entry(exterior,m,f,block)
  exterior.done()
  room(roomKit,m,f,block)
  counter(roomKit,m,f)
  tables(roomKit,m,inside,block)
  roomKit.shadow(0,-5.919,1.21,.872,.052)
  roomKit.done()
  const clerk=createPeople(inside)
  clerk.stand(-.12,-5.911,0,0)
  return (time,player)=>{
    inside.visible=!player||(player.x>11.95&&player.x<35&&Math.abs(player.z-doorZ)<13)
    if(inside.visible)clerk.update(time)
  }
}
