import * as T from 'three'
import {kit,seeded,surface,mapped} from './kit.js'

// A stone panel spans one structural bay. The recess, weathering under
// the window and staining at the sill are baked once, in facade space.
function limestone(materials,variant){
  const rand=seeded(835+variant)
  return mapped(surface(648,720,(g,w,h)=>{
    g.fillStyle='#665543';g.fillRect(0,0,w,h)
    for(let row=0;row<8;row++){
      const y=90*row
      let x=-Math.floor(rand()*165)
      while(x<w){
        const len=Math.floor(162+rand()*130)
        g.fillStyle=['#f2e5d3','#eedfca','#ebe0cb','#e6dac7'][Math.floor(rand()*4)]
        g.fillRect(x+1,y+2,len-1,88)
        g.fillStyle='#fff6e2a6';g.fillRect(x+2,y+2,len-2,2)
        g.fillStyle='#49341f41';g.fillRect(x,y+88,len,2)
        x+=len
      }
    }
    g.globalCompositeOperation='multiply';g.globalAlpha=.4
    g.drawImage(materials.cement.map.image,0,0,w,h)
    g.globalAlpha=1;g.globalCompositeOperation='source-over'
    const fade=(x,y,dx,dy,length,depth,alpha)=>{
      const grad=g.createLinearGradient(x,y,x+dx,y+dy)
      grad.addColorStop(0,'rgba(47,32,18,'+alpha+')');grad.addColorStop(.35,'rgba(60,40,22,'+(alpha*.36)+')')
      grad.addColorStop(1,'rgba(65,40,23,0)')
      g.fillStyle=grad;g.fillRect(x,y,length,depth)
    }
    if(variant===1){
      // Raised rectangular surround seen on alternating bays in the footage.
      g.strokeStyle='#6f5945';g.lineWidth=4;g.strokeRect(59,50,530,622)
      g.strokeStyle='#fff5de';g.lineWidth=3;g.strokeRect(55,46,538,630)
      fade(60,52,0,52,528,52,.55)
      fade(60,52,40,0,40,618,.4);fade(588,52,-40,0,-40,618,.44)
      fade(60,670,0,-32,528,-32,.32)
    }
    fade(138,153,-48,0,-48,440,.41);fade(510,153,48,0,48,440,.37)
    fade(124,599,0,87,400,87,.54)
    fade(108,112,0,-54,432,-54,.37)
    for(const edge of [137,235,487]){
      for(let i=0;i<42;i++){
        const u=edge+(rand()-.5)*62,k=33+rand()*88
        fade(u,596,0,k,1+rand()*6,k,rand()*.13)
      }
    }
    for(let i=0;i<1400;i++){
      g.fillStyle='rgba(48,31,16,'+rand()*.31+')'
      g.fillRect(rand()*w,rand()*h,rand()*2.3,rand()*2.6)
    }
    if(variant===2)fade(0,720,0,-108,648,-108,.68)
  }))
}

function glazing(frosted){
  return mapped(surface(320,416,(g,w,h)=>{
    const tone=g.createLinearGradient(0,0,46,h)
    tone.addColorStop(0,frosted?'#a3b7bc':'#55544e')
    tone.addColorStop(.72,frosted?'#78969d':'#303339')
    tone.addColorStop(1,frosted?'#65787b':'#191716')
    g.fillStyle=tone;g.fillRect(0,0,w,h)
    if(!frosted){
      // Curtains behind the grilles, rather than another row of bars.
      for(let s=0;s<2;s++){
        g.save()
        if(s){g.translate(w,0);g.scale(-1,1)}
        for(let i=0;i<17;i++){
          const p=i*6
          g.fillStyle='rgba(213,204,178,'+(.16+.12*Math.cos(i*1.61))+')'
          g.beginPath();g.moveTo(p,72);g.lineTo(p+8,72)
          g.quadraticCurveTo(18,h*.67,p*.67,h);g.lineTo(p*.5,h)
          g.quadraticCurveTo(12,h*.67,p,72);g.fill()
        }
        g.restore()
      }
    }
    for(const [x,y,a,b] of [[0,73,w,10],[193,73,11,h]]){
      g.fillStyle='#18191888';g.fillRect(x+3,y+3,a+1,b+3)
      g.fillStyle=frosted?'#60635d':'#aaaba1';g.fillRect(x,y,a,b)
      g.fillStyle='#c0bbaa';g.fillRect(x,y,a,1.5)
    }
    for(let i=0;i<2;i++){
      const shade=g.createLinearGradient(0,0,i?w:0,i?0:h)
      shade.addColorStop(0,'#1c1512db');shade.addColorStop(i?.18:.29,'#1c151200')
      shade.addColorStop(.84,'#1c151200');shade.addColorStop(1,'#1c151294')
      g.fillStyle=shade;g.fillRect(0,0,w,h)
    }
  }),null,{roughness:.46})
}

// Metal insect mesh and the upper window bars use a single plane each.
function grille(diamond){
  return mapped(surface(320,416,(g,w,h)=>{
    if(diamond){
      for(const s of [-1,1]){
        for(let i=-w*2;i<w*2;i+=24){
          g.lineWidth=2;g.strokeStyle='#685847'
          g.beginPath();g.moveTo(i,0);g.lineTo(i+s*h*.8,h);g.stroke()
          g.lineWidth=.85;g.strokeStyle='#c3b5a2';g.stroke()
        }
      }
    }else{
      for(let i=12;i<w;i+=27){
        g.fillStyle='#665f56';g.fillRect(i,0,6,h)
        g.fillStyle='#b9b2a5';g.fillRect(i+3,0,3,h)
      }
      for(const y of [61,236,352]){
        g.fillStyle='#8b867e';g.fillRect(0,y,w,6)
      }
    }
  }),null,{alphaTest:.32,side:T.DoubleSide})
}

export function college(scene,solid,m){
  const {box,face,flat,cyl,beam,origin,done,shadow}=kit(scene,m)
  const rnd=seeded(1983), pick=a=>a[Math.floor(rnd()*a.length)]
  const rail=0x484039, offwhite=0xebe6da, silver=0xbdb9b0
  const tiles=[0,1,2].map(i=>limestone(m,i));for(const material of tiles)material.userData.limestoneFacade=true
  const darkGlass=glazing(false),frosted=glazing(true)
  for(const mat of [darkGlass,frosted]){mat.emissive.set(0xffdda3);mat.emissiveMap=mat.map;mat.emissiveIntensity=.03}
  const mesh=grille(true),bars=grille(false)
  const vents=mapped(surface(240,150,(g,w,h)=>{
    g.fillStyle='#e0ddd4';g.fillRect(0,0,w,h)
    g.fillStyle='#262624';g.fillRect(6,6,w-12,h-12)
    for(let i=11;i<h-8;i+=8){
      g.fillStyle='#625f58';g.fillRect(7,i,w-14,4)
      g.fillStyle='#928d88';g.fillRect(7,i,w-14,1.1)
    }
    for(let x=50;x<w-12;x+=48){g.fillStyle='#817973';g.fillRect(x,6,3,h-12)}
    for(let x of [4,w-6])for(let y of [4,h-6]){
      g.fillStyle='#574332';g.fillRect(x,y,2,2)
    }
  }))
  const condenser=mapped(surface(384,256,(g,w,h)=>{
    g.fillStyle='#e8e8e3';g.fillRect(0,0,w,h)
    const rotor=g.createRadialGradient(124,121,19,130,128,110)
    rotor.addColorStop(0,'#5a5954');rotor.addColorStop(.89,'#393631');rotor.addColorStop(1,'#131312')
    g.fillStyle=rotor;g.beginPath();g.arc(130,128,111,0,7);g.fill()
    for(let i=0;i<3;i++){
      g.save();g.translate(130,128);g.rotate(2*i*Math.PI/3)
      g.fillStyle='#67645c';g.beginPath();g.moveTo(-11,0)
      g.bezierCurveTo(-5,-58,5,-95,40,-94)
      g.quadraticCurveTo(67,-88,80,-47);g.lineTo(12,8);g.fill();g.restore()
    }
    g.strokeStyle='#c6c5bd';g.lineWidth=3
    for(let i=12;i<118;i+=5){
      g.beginPath();g.arc(130,128,i,0,7);g.stroke()
    }
    for(let i=0;i<12;i++){
      g.beginPath();g.moveTo(130,128);g.lineTo(130+Math.cos(i*Math.PI/6)*108,128+Math.sin(i*Math.PI/6)*108);g.stroke()
    }
    g.fillStyle='#deded8';g.beginPath();g.arc(130,128,26,0,7);g.fill()
    g.fillStyle='#ae3c32';g.fillRect(280,32,72,10)
    g.fillStyle='#58a785';g.fillRect(278,201,62,24)
    for(let i=0;i<4;i++){
      g.fillStyle='#79766c';g.fillRect(280,61+i*6,i===2?30:51,2)
    }
    g.fillStyle='#b6b5a8';g.fillRect(256,0,1,256)
  }))
  function ac(x,y,z){
    box(x,y,z,.94,.64,.39,offwhite)
    face(x,y,z+.196,.94,.64,condenser)
    for(let i=-1;i<2;i+=2){
      box(x+i*.31,y-.355,z,.06,.08,.5,rail)
      face(x+i*.472,y+.012,z,.338,.51,vents,0xe5e1d6,i*Math.PI/2)
    }
    beam([x+.43,y,z],[x+.64,y-.37,z-.24],.044,0x605548)
    beam([x+.64,y-.37,z-.24],[x+.64,y+.32,z-.31],.038,0x776455)
    if(y<1)shadow(x,z,2.35,1.22)
  }
  function bay(x,i,red,simple,wallX,wallZ,angle) {
    const y=i*3.6, win=y+1.73
    const tint=pick([0xfffdfb,0xf0eae6,0xfaf8f5,0xfffdfd])
    const inset=(i+Math.floor(x/3.24))%2===0
    // The shell already backs these panels, so only the visible face is needed.
    face(x,y+1.8,0,3.24,3.6,red?m.stone:tiles[inset?1:i===0?2:0],tint)
    // The stepped recess, jambs and lintel project from the stone skin.
    const glass=i===0?frosted:i===1?darkGlass:pick([m.blind,m.drape,m.open,m.drape])
    const base=red?0xb9907a:0xd8c7ab
    face(x,win,.016,1.75,2.27,m.metal,0x4d4036)
    face(x,win,.041,1.62,2.12,glass,pick([0xfffefe,0xe4ddd8,0xc4c9ce]))
    for (let s of [-1,1]){
      box(x+s*.827,win,.083,.058,2.18,.097,silver,m.metal)
      box(x+s*.91,win,.105,.12,2.3,.21,base,m.cream)
      box(x,win+s*1.105,.07,1.75,.075,.14,silver,m.metal)
      if(!simple){
        box(x+s*.96,win+.88,.216,.257,.46,.447,0xe3dace,m.cement)
      }
    }
    box(x,win+1.211,.22,2.183,.201,.453,0xe3dace,m.cement)
    box(x,win-1.165,.116,1.996,.076,.264,0xe4d5bd,m.cement)
    face(x,win+.913,.205,1.688,.395,m.shade)
    if(red&&i>0)face(x,win-1.359,.02,2.016,.346,m.shade)
    if(simple)return
    if(i===0){
      const col=angle===0?0x3b3b37:0x958577
      for(let j=-5;j<=5;j++)box(x+j*.146,win,.166,.025,2.14,.031,col,m.metal)
      for(const h of [-.78,.46,.925])box(x,win+h,.164,1.6,.028,.035,col)
    } else if(i===1||angle===Math.PI/2&&i===2){
      face(x,win,.174,1.62,2.14,angle===0||i===1&&inset?bars:mesh)
    }
    if(i>0&&rnd()>.15){
      const xx=x-.405,cladding=pick([0x63574f,0xbfbab2,0x604942,0xf1ede1])
      const drain=rnd()>.42
      // The bridge occupies the middle storey at these two window bays.
      if(i===2&&angle===0&&wallX+xx> -8.5&&wallX+xx< -4.5)return
      box(xx,win-.837,.369,.815,.54,.6,cladding)
      face(xx,win-.84,.671,.783,.495,vents,cladding)
      face(xx,win-1.264,.008,.85,.265,m.shade)
      for(const side of [-1,1]){
        const ax=xx+.386*side
        face(xx+side*.409,win-.834,.414,.354,.366,vents,cladding,side*Math.PI/2)
        box(ax,win-1.13,.416,.032,.05,.79,0x473930)
        beam([ax,win-1.13,.75],[ax,win-.52,.15],.022,rail)
      }
      if(drain)beam([xx-.22,win-1.12,.63],[xx-.16,win-1.965,-.012],.019,rail)
    }
    if(i===0&&rnd()>.36){
      ac(x+.4,.45,.445)
      if(angle===0)solid(wallX+x+.4,wallZ+.445,.94,.42)
      else solid(wallX+.445,wallZ-x-.4,.42,.94)
    }
  }
  function wall(x,z,angle,n,simple=false,front=false,service=false){
    origin(x,z,angle)
    const length=n*3.24
    for(let j=0;j<n;j++){
      let xx=(j+.5)*3.24
      for(let i=0;i<5;i++){
        // The last two ground floor bays are the cafeteria entrance.
        if(service&&i===0&&j>=5)continue
        if(front && i===0 && Math.abs(x+xx)<3)continue
        bay(xx,i,angle===Math.PI/2?j>=n-2:j>n-3,simple,x,z,angle)
      }
      const portal=front && Math.abs(x+j*3.24)<3.24
      if(j%2===0&&!portal&&!(service&&j===6)){
        box(j*3.24,9,.07,.35,18,.18,0xfaf6ef,j>=n-2?m.stone:m.cream)
        if(!simple&&j>0){
          cyl(j*3.24-.21,8.76,.197,.052,17.5,offwhite)
          for(let k=0;k<9;k++)cyl(j*3.24-.21,k*1.94+.35,.197,.065,.063,silver)
        }
      }
      if(!simple&&j%3===1&&!(front&&Math.abs(x+xx)<4.6)){
        const cap=xx-1.15
        let a=[cap,15.35,.94]
        for(let i=1;i<=10;i++){
          let b=[cap+.22*Math.sin(i*.81),15.35-i*1.46,i===10?0:.5+.28*Math.cos(i*.92)]
          beam(a,b,.013,rail);a=b
        }
      }
    }
    box(length/2,14.61,.49,length+.42,1.32,1.11,0xe2d8ce,m.cement)
    face(length/2,13.47,.298,length,1,m.shade)
    box(length/2,15.3,.49,length+.54,.075,1.2,offwhite)
    box(length/2,13.936,.84,length+.53,.065,.45,0x756855)
    box(length/2,18.41,0,length+.4,1.34,.58,0xc2c1b9,m.panel)
    box(length/2,19.12,0,length+.5,.085,.68,0x7b7b74)
    for(let j=0;j<=n;j++){
      box(j*3.24,18.41,.312,.04,1.36,.044,0x83817c)
      box(j*3.24,14.61,1.05,.025,1.29,.018,0x938671)
    }
    if(!front){
      const base=service?length-6.48:length
      box(base/2,.096,.046,base,.192,.11,0x63483c)
    }
    else for(let side of [-1,1]){
      const border=-x+side*3.24,end=side<0?0:length
      box((border+end)/2,.064,.04,Math.abs(border-end),.128,.095,0x62413b)
    }
    shadow(length/2,.13,length*1.8,2.1)
    origin()
  }
  wall(-25.92,0,0,14,false,true)
  wall(-4.65,43.04,Math.PI/2,11)
  wall(19.44,0,Math.PI/2,7,true,false,true)
  wall(-20.85,43.04,0,5,true)
  box(-3.24,11,-8.1,45.22,14.01,16.05,0xdacbb7)
  box(-12.75,9,25.22,16.05,18,35.5,0xe2d0b6)
  box(-3.24,18.91,-8.1,45.36,.33,16.2,offwhite)
  box(-12.75,18.9,25.22,16.2,.32,35.64,offwhite)
  box(-14.3,2,-8.1,23.24,4,16.05,0xc0ae9a)
  box(11.06,2,-8.1,16.76,4,16.05,0xc0ae9a)
  box(0,2,-12.31,5.36,4,7.62,0xc0ae9a)
  face(-12.75,8.9,7.397,16.2,17.8,m.cream,0xe1d4c5,Math.PI)
  for(let i=0;i<6;i++)box(-4.77-3.18*i,8.9,7.465,.246,17.8,.31,0xe9dccd,m.cream)
  solid(-12.75,25.22,16.2,35.64)
  solid(-14.3,-7.98,23.24,16.25);solid(11.06,-7.98,16.76,16.25)
  solid(0,-12.22,5.36,7.81)
  // Service rooms continue around the back of the teaching wing, beyond
  // the lecture hall. Leave a real walk-in recess at the end of the alley.
  box(-3.24,10.8,-19.44,45.19,14.4,6.48,0xd4c6b2)
  box(-3.24,18.91,-19.44,45.36,.33,6.48,offwhite)
  box(-6.89,1.8,-19.44,37.97,3.6,6.48,0xc0ae9a)
  solid(-6.89,-19.44,37.97,6.48)
  // Skybridge between the buildings and its steel cross-bracing
  origin(-4.95,7.4,Math.PI/2)
  box(3.7,7.85,-1.57,7.45,3.69,3.14,0xe6e6df,m.panel)
  box(3.7,9.72,-1.57,7.8,.14,3.46,0xb9b7b0)
  box(3.7,6.03,-1.57,7.48,.2,3.26,0xd9d3c2,m.panel)
  box(3.7,6.004,.088,7.48,.07,.075,0x777463,m.metal)
  for(const y of [6.31,6.63,6.95,9.24,9.5])box(3.7,y,.008,7.4,.012,.017,0xada89c)
  for(let i=0;i<3;i++){
    const x=2.04+1.66*i
    face(x,7.99,.013,1.02,1.64,darkGlass)
    for(let s of [-1,1]){
      box(x+s*.555,7.99,.055,.092,1.76,.1,offwhite)
      box(x,7.99+s*.84,.055,1.2,.092,.12,offwhite)
    }
    box(x,8.93,.14,1.4,.102,.34,0xdcdad2)
  }
  for(let x of [1.16,6.1]){
    for(let z of [-.32,-2.78]){
      box(x,3,z,.205,6,.205,0xd9c8ad)
      box(x,.175,z,.55,.35,.55,0xcfbeac,m.cement)
      box(x,.369,z,.36,.04,.36,0x998e7d,m.metal)
      for(const edge of [-1,1])box(x+edge*.097,3.16,z,.023,5.54,.238,0xe7d5bd,m.metal)
      solid(-4.95+z,7.4-x,.55,.55)
      shadow(x,z,1.56,1.56)
    }
    for(let y of [3.46,5.55])box(x,y,-1.55,.18,.14,2.55,0xd9c8ad)
    for(let a of [3.46,5.55])beam([x,a,-.32],[x,9.01-a,-2.78],.116,0xd9c8ad)
  }
  origin()
  // Main portal. The upper panel is projected directly from frame zero.
  const plaster=0xeae4df, steel=0x1c191d
  const wash=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,map:surface(128,160,(g,w,h)=>{
    const light=g.createRadialGradient(64,24,1,64,25,108)
    light.addColorStop(0,'#ffe4acc2');light.addColorStop(.25,'#ffdaa384');light.addColorStop(1,'#ffda9200')
    g.fillStyle=light;g.beginPath();g.moveTo(48,17);g.lineTo(80,17)
    g.lineTo(128,149);g.lineTo(0,149);g.fill()
  })})
  box(0,3.223,2.864,8.16,1.346,.28,plaster)
  face(0,3.223,3.006,8.16,1.346,m.fascia)
  box(0,3.99,1.5,8.4,.2,3.26,0xfffaf2)
  box(0,3.89,3.053,8.22,.027,.065,0xffedac,m.lit)
  box(0,4.11,3.076,8.41,.048,.146,0xede9df,m.metal)
  box(0,4.147,2.991,8.18,.129,.104,0xe0d8d1)
  face(0,3.833,3.009,8.153,.121,m.shade)
  face(0,2.481,2.705,5.76,.165,m.shade)
  ac(2.27,4.509,.57)
  for(const s of [-1,1]){
    box(s*3.51,1.275,2.865,1.14,2.55,.28,plaster)
    box(s*3.51,.132,2.88,1.15,.23,.293,steel)
    box(s*3.82,1.95,1.38,.52,3.9,2.77,plaster)
    box(s*4.038,4.13,1.49,.094,.10,2.99,0xe3ddd4)
    box(s*4.094,1.635,1.647,.048,1.95,1.61,steel)
    face(s*4.12,1.635,1.647,1.51,1.86,darkGlass,0x7b7480,s*Math.PI/2)
    box(s*4.127,.655,1.647,.117,.046,1.704,0xa3a09a,m.metal)
    for(let i=1;i<5;i++)box(s*3.514,.49*i,3.006,1.134,.007,.004,0xcfc7c4)
    box(s*3.09,1.88,-4.2,.86,3.8,8.95,plaster)
    box(s*3.11,1.67,1.31,.87,3.34,2.67,0xf9edda)
    box(s*2.913,1.31,2.93,.091,2.42,.14,steel)
    box(s*2.647,.171,-2.72,.068,.188,11.1,0x433a33)
    solid(s*3.36,1.49,1.435,3.11)
    for(const [a,y] of [[3.325,3.18],[3.015,3.18],[3.325,2.58]]){
      box(s*a,y,3.056,.148,.122,.13,0x212329,m.metal)
      box(s*a,y-.066,3.061,.138,.013,.12,0xffdc94,m.lit)
      face(s*a,y-.188,3.011,.43,.337,wash)
    }
    cyl(s*2.963,1.028,3.925,.018,1.96,0xda9f3a,m.metal)
    cyl(s*2.963,2.02,3.925,.039,.07,0xffc055,m.metal)
    cyl(s*2.963,.094,3.925,.14,.065,0xbe8c48,m.metal)
    shadow(s*2.963,3.925,.73,.62,.09)
    const ribbon=s>0?[[2.963,1.2,3.925],[3.027,1.04,3.978],[2.959,.886,3.94],[3.024,.778,3.957],[2.959,.672,3.947]]:
      [[-2.963,1.28,3.925],[-3.194,1.125,4.064],[-3.421,1.008,4.221],[-3.714,.916,4.444],[-4.05,.854,4.724]]
    for(let i=0;i<ribbon.length-1;i++){
      beam(ribbon[i],ribbon[i+1],s>0?.038:.021,i%2?0x263c90:0x081965,m.metal)
    }
    beam(ribbon[2],[ribbon[2][0]+s*.109,ribbon[2][1]-.176,ribbon[2][2]+.076],.022,0x932b76,m.metal)
    solid(s*2.963,3.925,.18,.18)
    ac(s*4.64,.427,2.03)
    solid(s*4.64,2.03,.95,.45)
  }
  box(0,2.523,2.91,5.92,.115,.214,steel)
  box(0,.079,2.95,5.92,.063,.77,steel)
  for(let k=-7;k<=7;k++)box(.394*k,.1115,3.126,.005,.004,.412,0x7c7772)
  for(const x of [-1.447,1.447])box(x,.121,3.038,.264,.024,.137,0xb0a8a0,m.metal)
  box(0,.012,1.665,8.62,.124,5.28,0xffffff,m.grey)
  flat(0,3.905,8.55,.78,m.carpet,.085)
  flat(0,6.025,2.45,4.1,m.carpet,.087)
  box(0,.011,10.72,2.45,.075,5.4,0xffffff,m.carpet)
  box(0,.047,7.991,2.45,.074,.145,0xffffff,m.carpet)
  flat(0,-3.18,5.32,11.77,m.tile,.081)
  box(0,3.44,-2.85,5.47,.18,11.27,0xf2eada)
  box(0,1.73,-8.48,5.41,3.52,.32,0xfff4de)
  box(0,.162,-8.26,5.41,.18,.07,rail)
  // Shallow proxy of the lobby seen through the glass from the courtyard.
  box(0,.61,-8.22,5.36,1.16,.052,0x896448)
  const seal=new T.Mesh(new T.CircleGeometry(.69,64),m.emblem)
  seal.position.set(0,2.12,-8.165);scene.add(seal)
  for(const z of [1.25,-1.87,-5.1,-7.52]){
    box(0,3.332,z,1.17,.06,.41,0xfff7ce,m.lit)
    for(const s of [-1,1]){
      box(2.532*s,1.73,z,.271,3.45,.35,0xece4d6)
      box(2.532*s,.17,z,.281,.192,.37,0x4b423a)
      solid(2.53*s,z,.27,.35)
    }
  }
  const lamp=new T.PointLight(0xffe9ba,16,8)
  lamp.position.set(0,2.7,-3.75);scene.add(lamp)
  const innerLamp=new T.PointLight(0xffebc8,8,5)
  innerLamp.position.set(-.5,2.78,1);scene.add(innerLamp)
  const glass=new T.MeshPhongMaterial({color:0x121219,transparent:true,opacity:.70,shininess:90,
    specular:0x665147,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const sheet=new T.PlaneGeometry(1.39,2.31)
  const doors=[]
  for(let i=0;i<4;i++){
    const p=new T.Group(),sliding=i===1||i===2
    const x=(i-1.5)*1.44
    p.position.set(x,.097,sliding?2.931:2.784)
    // One local-space batch per frame keeps all bevels and fittings rigid
    // during sliding. Only the transparent pane has to be drawn separately.
    const frame=kit(p,m)
    for(let side of [-1,1]){
      frame.box(.688*side,1.2,0,.07,2.4,.085,0x2b2528,m.metal)
      frame.box(0,1.2+side*1.155,0,1.41,.09,.093,0x30292a,m.metal)
      frame.box(.657*side,1.2,.043,.006,2.225,.007,0x625e5d,m.metal)
      frame.box(0,1.2+side*1.117,.048,1.302,.007,.006,0x59514e,m.metal)
    }
    if(sliding){
      const h=i===1?.592:-.592
      frame.cyl(h,1.2,.118,.019,1.34,0x383132,m.metal)
      for(const y of [.55,1.85]){
        frame.box(h,y,.067,.035,.032,.123,steel,m.metal)
        frame.cyl(h,y,.118,.022,.034,0x777470,m.metal)
      }
      doors.push(p)
    }
    frame.done()
    for(const child of p.children)child.castShadow=!sliding
    const pane=new T.Mesh(sheet,glass)
    pane.position.y=1.2;pane.receiveShadow=true;p.add(pane)
    scene.add(p)
  }
  for(let s of [-1,1])solid(s*2.19,2.89,1.5,.24)
  // Smaller entrance on the west wing.
  origin(-4.65,23.6,Math.PI/2)
  box(0,3.14,.92,6.52,.7,2.2,0xffffff,m.panel)
  box(0,1.41,.731,5.9,2.815,.08,0x302e2b)
  box(0,2.764,1.43,5.9,.074,1.32,0x948a76)
  box(0,.042,1.42,5.9,.08,1.45,0xb8b1a7,m.grey)
  const west=mapped(surface(1024,112,g=>{
    g.fillStyle='#f5efe8';g.fillRect(0,0,1024,112)
    g.fillStyle='#323c5c';g.textAlign='center';g.font='bold 48px Arial'
    g.fillText('كلية علوم الحاسوب',512,52);g.fillStyle='#a32828'
    g.font='bold 31px Arial';g.fillText('COMPUTER SCIENCE',512,96)
  }))
  face(0,3.14,2.024,6.47,.7,west)
  box(0,3.514,.95,6.68,.086,2.32,0xf4eee4)
  const lattice=mapped(surface(300,426,(g,w,h)=>{
    g.fillStyle='#b7b2af'
    for(let j=0;j<6;j++)g.fillRect(1+j*59,0,5,h)
    for(let i=0;i<5;i++)for(let j=0;j<8;j++){
      const x=32+i*59,y=30+j*53
      g.lineWidth=4;g.strokeStyle='#cdcbca'
      g.beginPath();g.moveTo(x-29,y);g.lineTo(x,y-26);g.lineTo(x+29,y);g.lineTo(x,y+26)
      g.closePath();g.stroke()
      g.beginPath();g.arc(x,y,9,0,2*Math.PI);g.stroke()
    }
  }),null,{alphaTest:.43})
  for(let s of [-1,1]){
    box(s*3.04,1.4,1.11,.34,2.8,1.7,offwhite,m.cream)
    face(s*1.42,1.431,.78,2.79,2.66,darkGlass,0x887975)
    box(s*.62,1.43,1.134,1.24,2.72,.086,steel)
    face(s*.62,1.441,1.182,1.119,2.53,darkGlass,0x948d82)
    box(s*.09,1.29,1.242,.034,.77,.083,silver,m.metal)
    box(s*2.07,.47,1.816,1.626,.783,.11,0xa79c93)
    face(s*2.07,1.787,1.831,1.626,1.932,lattice)
    box(s*1.273,1.397,1.84,.081,2.715,.099,0xc1b9b3)
    for(const h of [.847,2.723])box(s*2.07,h,1.847,1.626,.079,.097,0xc1b9b3)
  }
  origin()
  solid(-3.57,23.6,2.16,6.08)
  done()
  return {glass,doors,setNight(n){
    // Existing decorative fixtures brighten in the fictional nighttime scene.
    lamp.intensity=4+75*n;lamp.distance=8+10*n;innerLamp.intensity=2+42*n;innerLamp.distance=5+8*n;wash.opacity=.14+.86*n
    darkGlass.emissiveIntensity=.03+3.0*n;frosted.emissiveIntensity=.03+2.1*n
  }}
}
