import * as T from 'three'
import {gate,sideGate,fenceSections} from './layout.js'
import {kit,seeded,surface,mapped} from './kit.js'

export function buildGate(scene,solid,m){
  const {box,beam,cyl,flat,face,shadow,origin,done}=kit(scene,m)
  const c=gate.x, z=sideGate.z, span=sideGate.width
  const random=seeded(893)
  const brick=mapped(surface(512,512,(g,w,h)=>{
    g.fillStyle='#8c8070';g.fillRect(0,0,w,h)
    for(let row=0;row<16;row++) for(let i=-1;i<6;i++){
      const x=(i+row%2/2)*w/6,y=row*32, l=57+random()*18
      g.fillStyle='hsl('+(27+random()*13)+' 39% '+l+'%)'
      g.fillRect(x+1,y+2,w/6-2.5,29.25)
      g.fillStyle='#fff4dc79';g.fillRect(x+2,y+2,w/6-4,1.7)
      g.fillStyle='#54301e65';g.fillRect(x+2,y+30,w/6-4,1.8)
    }
    const p=g.getImageData(0,0,w,h)
    for(let i=0;i<p.data.length;i+=4){
      const d=(random()-.54)*41
      for(let j=0;j<3;j++)p.data[i+j]+=d
    }
    g.putImageData(p,0,0)
  }),[1.42,1.38])
  const black=0x242b30,trim=0x465053,cap=0xf4eee4
  // Buff brick piers and inset rails sit behind the line of the pavement.
  for(const [a,end] of fenceSections){
    const n=Math.ceil((end-a)/3.48),step=(end-a)/n
    solid(c,(a+end)*.5,.48,end-a)
    box(c,.221,(a+end)*.5,.32,.46,end-a,0xfcf3e1,brick)
    box(c,.469,(a+end)*.5,.398,.065,end-a,0xe8ddcd)
    for(let i=0;i<=n;i++){
      const p=a+i*step,near=Math.abs(p-z)<1.8
      if(near)solid(c,p,.65,.65)
      const w=near?.65:.475,h=near?2.86:2.6
      box(c,h*.5,p,w,h,w,0xffffff,brick)
      box(c,.106,p,w+.044,.214,w+.044,0xc5bbad,m.cement)
      box(c,h-.101,p,w+.027,.046,w+.027,0xa9997e)
      box(c,h,p,w+.15,.127,w+.15,cap)
      box(c,h+.075,p,w+.064,.042,w+.064,0xe6dfcf)
      if(p>=-19&&p<46)shadow(c,p,1.86,1.58,.031)
      if(i===n)break
      const count=Math.ceil(step/.172)
      for(let k=2;k<=count-2;k++){
        const pos=p+step*k/count
        box(c,1.386,pos,.032,1.8,.032,black,m.metal)
      }
      for(const y of [.599,1.924,2.175])box(c,y,p+step*.5,.066,.066,step,black)
      box(c,2.29,p+step*.5,.078,.041,step,trim)
    }
  }
  // The small two-leaf grille projects towards the pavement, leaving room to turn under the canopy.
  for(let side of [-1,1]){
    const pivot=z+side*(span*.5-.343)
    const angle=side*.18
    origin(c,pivot,angle)
    const len=span/2-.37
    const crest=x=>2.03+Math.sin(Math.PI*x/len)*.145+x*.128
    for(const x of [.025,len-.025]){
      box(x,1.062,0,.071,2.058,.086,black,m.metal)
      cyl(x,2.127,0,.049,.086,trim,m.metal)
    }
    for(const height of [.131,.234,1.541,1.652])box(len*.5,height,0,len,.064,.078,black,m.metal)
    for(let j=1;j<9;j++){
      const x=len*j/9
      box(x,.879,0,.037,1.423,.046,black,m.metal)
      box(x,1.81,0,.089,.363,.037,trim,m.metal)
    }
    for(let j=0;j<11;j++){
      const x0=j*len/11,x1=(j+1)*len/11
      beam([x0,crest(x0),0],[x1,crest(x1),0],.079,black,m.metal)
      const h=crest((x0+x1)*.5)-1.69
      box((x0+x1)*.5,1.69+h/2,0,len/11+.007,h,.045,black,m.metal)
    }
    for(let y of [.49,1.23])box(len/2,y,0,len,.024,.054,trim)
    for(let j=1;j<5;j++)box(len/5*j,1.019,.03,.028,.329,.028,0xd6ad62,m.metal)
    origin()
    for(let j=0;j<4;j++){
      const d=len*(j+.5)/4
      solid(c+d*.984,pivot-side*d*.179,len/4,.142)
    }
    box(c-.235,1.12,pivot,.166,2.23,.087,black)
    shadow(c+.46,pivot,1.91,.83,.046)
  }
  flat(22.73,z,2.43,span-.62,m.grey,.026)
  flat(22.64,z,2.42,.074,m.cement,.029,0x9b927f)
  // Keep the northward turn into the roofed path completely clear.
  const way=mapped(surface(900,160,(g,w,h)=>{
    g.fillStyle='#173745';g.fillRect(0,0,w,h)
    g.fillStyle='#ffce64';g.fillRect(0,147,w,13)
    g.fillStyle='white';g.font='bold 66px Vazirmatn,Arial';g.textAlign='center'
    g.fillText('كلية علوم الحاسوب',w/2-33,99)
    g.font='bold 86px Arial';g.fillStyle='#ffce64';g.fillText('→',757,101)
  }))
  box(c-.12,2.736,z,.19,.61,span+.08,black)
  face(c-.012,2.736,z,3.39,.58,way,0xffffff,Math.PI/2)
  done()
  buildArch(scene,solid,m,brick)
}

// Outer arch, ironwork, shade umbrellas and checkpoint at the south end
// of the site. Local +Z points out to the street and local +X points north.
function buildArch(scene,solid,m,brick){
  const {box,beam,face,origin,flat,cyl,shadow,done}=kit(scene,m)
  const {x,z,width}=gate,half=width/2
  const iron=0x24262b,bronze=0x987451,cream=0xefe3c7,plinth=0x95806e
  origin(x,z,Math.PI/2)
  const block=(u,v,w,d)=>solid(x+v,z-u,d,w)
  const stone=0xd6b995
  for(const s of [-1,1]){
    const u=s*half
    block(u,0,1.12,1.22)
    box(u,2.284,0,1.028,4.56,1.13,stone,m.cream)
    box(u,.33,0,1.157,.66,1.27,plinth,m.cement)
    box(u,.73,0,1.24,.16,1.34,cream)
    for(const offset of [-.573,.573]){
      for(let j=0;j<8;j++){
        box(u,j*.39+1.09,offset,.904,.099,.034,0x835449,m.stone)
        box(u,j*.39+1.159,offset,.924,.029,.046,cream)
      }
    }
    box(u,4.27,0,1.19,.23,1.32,plinth)
    box(u,4.42,0,1.31,.117,1.45,cream)
    box(u,4.535,0,1.37,.139,1.56,iron)
    shadow(u,0,2.6,2.85,.053)
    for(const side of [-1,1]){
      box(u,3.435,side*.641,.263,.384,.15,iron,m.metal)
      box(u,3.435,side*.722,.168,.295,.023,0xffedc0,m.lit)
    }
    // Each gate leaf stands open against its side of the access road.
    const axis=s*(half-.66)
    block(axis,-2.32,.26,4.75)
    for(const at of [-.08,-2.28,-4.5]){
      box(axis,1.924,at,.177,3.83,.171,iron,m.metal)
      cyl(axis,3.889,at,.097,.163,bronze,m.metal)
    }
    for(const h of [.18,.38,1.3,1.47,3.01,3.66])box(axis,h,-2.305,.13,.105,4.62,iron,m.metal)
    for(let i=0;i<25;i++){
      const v=-.13-.18*i
      box(axis,1.974,v,.049,3.43,.049,iron,m.metal)
      box(axis,3.346,v,.083,.147,.082,bronze,m.metal)
      if(i%2===0)beam([axis,3.04,v],[axis,3.64,v-.18],.033,bronze,m.metal)
    }
    for(const v of [-1.18,-3.44]){
      box(axis,.81,v,.135,.917,2.085,iron)
      box(axis-s*.078,.81,v,.02,.72,1.72,bronze,m.metal)
      box(axis-s*.091,.81,v,.017,.657,1.65,plinth)
    }
  }
  const height=u=>4.52+1.28*(1-(u/half)**2)
  for(let j=0;j<44;j++){
    const a=-half+width*j/44,b=a+width/44
    const h=height(a),h2=height(b)
    beam([a,h,0],[b,h2,0],.788,stone,m.cream)
    for(const v of [-.42,.42]){
      beam([a,h+.36,v],[b,h2+.36,v],.179,iron,m.metal)
      beam([a,h-.36,v],[b,h2-.36,v],.123,0x564b45)
      beam([a,h,v],[b,h2,v],.568,0xc5a484)
    }
    if(j>1&&j<42){
      box(a,(3.827+h-.332)/2,0,.055,h-.33-3.827,.055,iron,m.metal)
      if(j%2===0)box(a,3.946,0,.098,.11,.094,bronze)
    }
  }
  box(0,3.802,0,9.48,.136,.151,iron,m.metal)
  const sign=mapped(surface(1280,170,(g,w,h)=>{
    g.fillStyle='#1a2933';g.fillRect(0,0,w,h)
    g.lineWidth=5;g.strokeStyle='#c1a66f';g.strokeRect(9,8,w-18,h-16)
    g.fillStyle='#fff4cf';g.textAlign='center';g.font='bold 79px Vazirmatn,Arial'
    g.fillText('الجامعة التكنولوجية',w/2,88)
    g.font='bold 32px Arial';g.fillStyle='#e0c68e'
    g.fillText('UNIVERSITY  OF  TECHNOLOGY     •     BAGHDAD',w/2,142)
    for(const cx of [103,1177]){
      g.save();g.translate(cx,85);g.rotate(Math.PI/4);g.strokeRect(-30,-30,60,60);g.rotate(Math.PI/4)
      g.strokeRect(-30,-30,60,60);g.restore()
    }
  }))
  box(0,4.548,0,5.55,.77,.37,iron)
  for(const s of [-1,1])face(0,4.548,s*.2,5.53,.741,sign,0xffffff,s===1?0:Math.PI)
  // Low guide rails keep the route from the pavement to the open plaza legible.
  for(const u of [-3.46,3.46]){
    for(const v of [-8.65,-6.9,-5.15]){
      cyl(u,.55,v,.06,1.09,iron,m.metal)
      cyl(u,.043,v,.133,.081,0x97989a)
    }
    for(const h of [.4,.91,1.09])box(u,h,-6.91,.068,.066,3.55,h===1.09?bronze:iron)
    block(u,-6.91,.148,3.69)
  }
  origin()
  // Gatehouse just north of the arch.
  const bx=19.7,bz=50.7
  box(bx,1.363,bz,4.43,2.733,2.83,0xe8ded1,brick)
  box(bx,2.791,bz,4.91,.164,3.348,0x646e73)
  box(bx,.221,bz,4.51,.439,2.91,0x746556)
  solid(bx,bz,4.48,2.88)
  shadow(bx,bz,6,4)
  for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    origin(bx,bz,a)
    const long=a===0||a===Math.PI, front=long?1.44:2.24,span=long?3.91:2.33
    box(0,1.685,front,span,1.219,.054,0x465b5b,m.metal)
    for(let i=0;i<=4;i++)box(span*(i/4-.5),1.704,front+.043,.051,1.244,.072,0xbfbfbc)
    for(const y of [1.106,2,2.303])box(0,y,front+.049,span+.074,.05,.068,0xc8c7c5)
    box(0,1.08,front+.089,span+.14,.047,.251,0x756959)
    face(0,1.96,front+.039,span,.68,m.shade)
    for(let i=0;i<6;i++)box(0,2.243-.045*i,front+.032,span-.05,.02,.018,0x93928c)
  }
  origin()
  // Paired pink sidewalk shades visible beyond the pedestrian grille.
  for(const [px,pz,color] of [[25.38,35.22,0xefb0bc],[25.38,38.48,0xe1a2be],[25.37,51.58,0xb2bfc5],[25.42,63.25,0xb2bfc5]]){
    cyl(px,1.451,pz,.052,2.9,iron)
    cyl(px,.101,pz,.238,.2,0x777578,m.cement)
    solid(px,pz,.45,.45)
    const roof=new T.Mesh(new T.ConeGeometry(1.502,.54,8,1,true),new T.MeshStandardMaterial({color,side:T.DoubleSide}))
    roof.position.set(px,2.716,pz);roof.castShadow=true;roof.receiveShadow=true;scene.add(roof)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      beam([px,2.993,pz],[px+1.496*Math.cos(a),2.45,pz+1.496*Math.sin(a)],.023,0xffeedf)
    }
    shadow(px,pz,2.43,2.43,.012)
  }
  done()
}
