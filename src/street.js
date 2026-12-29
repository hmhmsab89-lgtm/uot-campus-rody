import * as THREE from 'three'
import {gate,sideGate,playerRadius} from './layout.js'

// The boulevard runs parallel to the campus fence. +Z traffic is on the college side.
const ROAD_Y = -.12
const START = -130, LENGTH = 280
const PI = Math.PI
const sides = [-1, 1]

function seeded(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
}

// Batch flat-shaded architectural details, including the custom lofts of the vehicles.
class Batch {
  constructor() {
    this.pos = []
    this.rgb = []
    this.idx = []
    this.c = new THREE.Color()
  }
  face(color, a, b, c, d, light = 1) {
    const base = this.pos.length / 3
    const {r, g, b: blue} = this.c.set(color).multiplyScalar(light)
    this.pos.push(...a, ...b, ...c)
    this.rgb.push(r,g,blue, r,g,blue, r,g,blue)
    this.idx.push(base,base+1,base+2)
    if (d) {
      this.pos.push(...d)
      this.rgb.push(r,g,blue)
      this.idx.push(base,base+2,base+3)
    }
  }
  fade(low,high,a,b,c,d) {
    this.face(low,a,b,c,d)
    const {r,g,b:blue}=this.c.set(high)
    this.rgb.splice(-6,6,r,g,blue,r,g,blue)
  }
  box(color, x, y, z, w, h, d, shade = 1) {
    const l = x-w/2, r = x+w/2, a = y-h/2, b = y+h/2, n = z-d/2, f = z+d/2
    const ln = [l,a,n], rn = [r,a,n], lf = [l,a,f], rf = [r,a,f]
    const L = [l,b,n], R = [r,b,n], F = [l,b,f], G = [r,b,f]
    this.face(color,ln,lf,F,L,shade)
    this.face(color,rf,rn,R,G,shade)
    this.face(color,lf,rf,G,F,shade)
    this.face(color,rn,ln,L,R,shade)
    this.face(color,F,G,R,L,shade)
    this.face(color,ln,rn,rf,lf,shade * .72)
  }
  // Tapered columns, lamps, and wheel cylinders.
  rod(color, a, b, r, r2 = r, steps = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
    const axis = B.clone().sub(A).normalize()
    const u = new THREE.Vector3(1,0,0)
    if (Math.abs(axis.x) > .8) u.set(0,1,0)
    u.cross(axis).normalize()
    const v = new THREE.Vector3().crossVectors(axis,u)
    let prevA, prevB
    for(let i=0;i<=steps;i++) {
      const t = i*PI*2/steps
      const vec = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
      const p = A.clone().addScaledVector(vec,r).toArray(), q = B.clone().addScaledVector(vec,r2).toArray()
      if (i) {
        this.face(color,prevA,p,q,prevB)
        this.face(color,prevA,a,p)
        this.face(color,prevB,q,b)
      }
      prevA=p
      prevB=q
    }
  }
  geometry() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3))
    geometry.setIndex(this.idx)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }
}

function mesh(scene, geo, mat, name, cast = true) {
  const m = new THREE.Mesh(geo, mat)
  m.name = name
  m.castShadow = cast
  m.receiveShadow = true
  scene.add(m)
  return m
}

// Test the far corner against the opaque rear wall. Every ray to a culled
// object must cross that wall, including the ray to its highest point.
function behindCollege(camera,x,y,z) {
  if(!camera)return false
  const eye=camera.position
  if(z>=-8.7||eye.z<=-8.7||eye.x<=-25||eye.x>=19.15||eye.y>=17.4||eye.y<=.1)return false
  const t=(eye.z+8.7)/(eye.z-z)
  return eye.x+(x-eye.x)*t<19.15&&eye.y+(y-eye.y)*t<17.4
}

// Sort once into longitudinal ranges. A view of this straight road needs one
// contiguous span of index data per material, with no per-frame buffer upload.
function partition(m) {
  const geo=m.geometry, indices=geo.getIndex().array, pos=geo.getAttribute('position')
  const cells=new Map(), p=new THREE.Vector3()
  for(let i=0;i<indices.length;i+=3){
    const z=(pos.getZ(indices[i])+pos.getZ(indices[i+1])+pos.getZ(indices[i+2]))/3
    const key=Math.floor(z/12)
    if(!cells.has(key))cells.set(key,{key,box:new THREE.Box3(),list:[]})
    const {box,list}=cells.get(key)
    for(let j=i;j<i+3;j++){
      list.push(indices[j])
      box.expandByPoint(p.fromBufferAttribute(pos,indices[j]))
    }
  }
  const sorted=Array.from(cells.values()).sort((a,b)=>a.key-b.key)
  let used=0
  for(const cell of sorted){
    indices.set(cell.list,used)
    cell.start=used
    cell.end=used+=cell.list.length
    cell.list=null
  }
  let start=0,count=used
  // Keep the full geometry available for the cached sun shadow pass.
  m.onBeforeShadow=()=>geo.setDrawRange(0,used)
  m.onAfterShadow=()=>geo.setDrawRange(start,count)
  return (camera,frustum)=>{
    start=used
    let end=0
    for(const cell of sorted) {
      const {x,y,z}=cell.box.max
      if(camera&&(!frustum.intersectsBox(cell.box)||behindCollege(camera,x,y,z)))continue
      start=Math.min(start,cell.start)
      end=cell.end
    }
    count=Math.max(0,end-start)
    geo.setDrawRange(start,count)
  }
}

function canvasMap(w, h, paint, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'))
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeatX,repeatY)
  t.anisotropy = 4
  return t
}

function grain(ctx,w,h,rnd,level) {
  const im = ctx.getImageData(0,0,w,h)
  for(let i=0;i<im.data.length;i+=4) {
    const n = (rnd() + rnd() - 1) * level
    im.data[i] += n
    im.data[i+1] += n
    im.data[i+2] += n
  }
  ctx.putImageData(im,0,0)
}

function asphalt() {
  // Worn shoulders, resurfaced patches and longitudinal wheel tracks in one wrapping map.
  const rnd = seeded(57)
  return canvasMap(1024,2048,ctx => {
    const grad = ctx.createLinearGradient(0,0,1024,0)
    for (const [x,c] of [[0,'#ad9f8e'],[.04,'#998f83'],[.22,'#8d8580'],[.31,'#696669'],[.57,'#717074'],[.7,'#615f62'],[.96,'#666468'],[1,'#898080']])
      grad.addColorStop(x,c)
    ctx.fillStyle = grad
    ctx.fillRect(0,0,1024,2048)
    for (const x of [434,584,758,908]) {
      const g = ctx.createLinearGradient(x-55,0,x+55,0)
      g.addColorStop(0,'#26253100')
      g.addColorStop(.48,'#26253133')
      g.addColorStop(1,'#26253100')
      ctx.fillStyle = g
      ctx.fillRect(x-55,0,110,2048)
    }
    for (let i=0;i<35;i++) {
      const x = rnd()*1024, y = rnd()*2048
      ctx.fillStyle = i%2 ? '#201e2810' : '#eddeca0e'
      ctx.fillRect(x,y,25+rnd()*170,20+rnd()*370)
      ctx.beginPath()
      ctx.moveTo(x,y)
      for(let j=1;j<28;j++) ctx.lineTo(x+j*3+rnd()*5,y+j*4+rnd()*13)
      ctx.strokeStyle = '#26242b45'
      ctx.lineWidth = rnd()*1.9
      ctx.stroke()
    }
    for(let i=0;i<1300;i++) {
      const x = rnd()*1024, y = rnd()*2048, r = 2+rnd()*50
      const g = ctx.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,i%2 ? '#bdb2a316' : '#38333113')
      g.addColorStop(1,'#88888800')
      ctx.fillStyle = g
      ctx.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<5400;i++) {
      ctx.fillStyle = i%2 ? '#d6cdbf60' : '#39353b6a'
      const x = rnd()**3*1024
      ctx.fillRect(x,rnd()*2048,.5+rnd()*3,.6+rnd()*2.3)
    }
    // The road in the reference has little paint left.
    for (let i=0;i<2;i++) {
      const y = 130+i*1024
      ctx.fillStyle='#e6ddca28'
      ctx.fillRect(663,y,8,225)
      for(let j=0;j<300;j++) {
        ctx.fillStyle = '#6f686c75'
        ctx.fillRect(662+rnd()*10,y+rnd()*226,1+rnd()*3,1+rnd()*8)
      }
    }
    // Wheel ruts and open joints in the dust trap along the shoulder.
    for(const sx of [8,274,1007]){
      ctx.beginPath()
      ctx.moveTo(sx,0)
      for(let y=0;y<=2048;y+=8)ctx.lineTo(sx+2.4*Math.sin(y*.028)+rnd()*3,y)
      ctx.strokeStyle='#28272466';ctx.lineWidth=2.1;ctx.stroke()
    }
    for(const [x,y] of [[117,234],[724,1354]]){
      ctx.save();ctx.translate(x,y)
      for(const [r,c] of [[36,'#655e56'],[32,'#372f2f'],[31,'#827770'],[28,'#454145'],[26,'#6b6460']]){
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
      }
      ctx.clip();ctx.rotate(.74)
      for(let k=-25;k<26;k+=7)for(let p=-25;p<26;p+=8){
        ctx.fillStyle='#2a2827';ctx.fillRect(k,p,2,5)
        ctx.fillStyle='#8e887c';ctx.fillRect(k+2,p,1,5)
      }
      ctx.restore()
    }
    for(let i=0;i<120;i++){
      const x=rnd()*1024, y=rnd()*2048
      ctx.strokeStyle='#392f2f26'
      ctx.lineWidth=.5+rnd()
      ctx.beginPath();ctx.moveTo(x,y)
      for(let j=1;j<12;j++)ctx.lineTo(x+j*2+rnd()*7,y+j*3+rnd()*9)
      ctx.stroke()
    }
    grain(ctx,1024,2048,rnd,32)
  },1,13)
}

function paverMap(wide, length) {
  const rnd = seeded(823)
  return canvasMap(512,512,ctx => {
    ctx.fillStyle='#8d8477'
    ctx.fillRect(0,0,512,512)
    for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
      const x=i*64, y=j*64, c = 182+Math.floor(rnd()*26)
      ctx.fillStyle='#e6ddd2'
      ctx.fillRect(x+1,y+1,62,62)
      ctx.fillStyle='rgb('+c+','+(c-7)+','+(c-16)+')'
      ctx.fillRect(x+2,y+2,61,61)
      ctx.fillStyle='#73645665';ctx.fillRect(x+62,y+1,1,62)
      ctx.fillStyle='#64514841';ctx.fillRect(x+1,y+62,62,1)
      for(let k=0;k<4;k++){
        ctx.fillStyle='#80685840'
        ctx.fillRect(x+rnd()*61,y+1,rnd()*4,rnd()*5)
      }
    }
    if(wide!==1.7){
      const g=ctx.createLinearGradient(0,0,512,0)
      g.addColorStop(0,wide===3?'#2c241972':'#2c24192d')
      g.addColorStop(.18,'#34241900')
      g.addColorStop(.77,'#34241900')
      g.addColorStop(1,wide===3?'#2c24192d':'#2c241994')
      ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
    }
    grain(ctx,512,512,rnd,23)
  },1,length/wide)
}

function pavement(scene, b, solid) {
  const center=START+LENGTH/2
  function plane(x,y,width,tex,reverse=false) {
    const geo = new THREE.PlaneGeometry(width,LENGTH)
    geo.rotateX(-PI/2)
    if(reverse) geo.rotateY(PI)
    const m = mesh(scene,geo,new THREE.MeshLambertMaterial({map:tex}),'Boulevard · pavement',false)
    m.position.set(x,y,center)
  }
  const road = asphalt()
  plane(32.575,ROAD_Y,11.15,road)
  plane(45.425,ROAD_Y,11.15,road,true)
  plane(25.5,0,3,paverMap(3,LENGTH))
  plane(53,0,4,paverMap(4,LENGTH))
  plane(39,.03,1.7,paverMap(1.7,LENGTH))
  // A painted crossing lines up with the arched gate, including a gap
  // for a refuge on the median. Traffic may need room to stop.
  for(const start of [27.12,40.02])for(let i=0;i<11;i++){
    b.box(0xede7d2,start+.465+i*.974,ROAD_Y+.006,gate.z,.535,.01,3.42)
  }
  const weather=seeded(47)
  for (let j=0;j<140;j++) {
    const z=START+j*2+1
    for(const x of [26.9,38.25,39.75,51.1]) {
      const tint = j%2 ? 0xe4bc62 : (x===26.9 || x===51.1 ? 0xe5ded3 : 0x575558)
      const y = x > 38 && x < 40 ? .035 : .006
      const side=x===26.9||x===39.75?1:-1
      const outer=x+side*.106, top=outer-side*.019
      const low=[outer,-.13,z-.994], high=[outer,y-.022,z-.994]
      const shadeNew=.74+.26*weather()
      b.face(tint,low,[outer,-.13,z+.994],[outer,y-.022,z+.994],high,shadeNew*.72)
      b.face(tint,high,[outer,y-.022,z+.994],[top,y,z+.994],[top,y,z-.994],shadeNew)
      b.face(tint,[top,y,z-.994],[top,y,z+.994],[x-side*.115,y,z+.994],[x-side*.115,y,z-.994],shadeNew)
      if(z> -40&&z<62){
        for(let i=0;i<7;i++){
          const p=top-side*.018,q=z+weather()*1.92-.98
          b.face(0x837c71,[p,y+.002,q],[p+side*.012,y+.002,q+.038],[p-side*.046*weather(),y+.002,q+.031],null,shadeNew)
        }
      }
    }
  }
  for (let z=-77;z<90;z+=8.5) {
    if(Math.abs(z-gate.z)<2.5||Math.abs(z-sideGate.z)<1.7)continue
    const x=29.42
    b.box(0x3c3432,x,ROAD_Y+.03,z,.36,.06,.36)
    b.rod(0xce4820,[x,-.06,z],[x,.27,z],.135,.073,10)
    b.rod(0xffe6c2,[x,.27,z],[x,.39,z],.073,.05,10)
    b.rod(0xd54c22,[x,.39,z],[x,.52,z],.05,.027,10)
    solid(x,z,.31,.31)
  }
}

function median(scene, b, solid, stone) {
  const rnd = seeded(46)
  const positions=[]
  // Clipped ficus shrubs in the median. Leaf clusters share one instanced mesh.
  const leaves=new Batch()
  const surface = (a,t) => {
    const p = [Math.cos(a)*Math.cos(t),Math.sin(t),Math.sin(a)*Math.cos(t)]
    return p.map((v,i)=>Math.sign(v)*Math.pow(Math.abs(v),.54) * (i===1 ? .54 : .69)+rnd()*.046)
  }
  for(let i=0;i<14;i++) for(let j=0;j<8;j++) {
    const a=i*PI/7, t=j*PI/8-PI/2
    leaves.face(0x466822,surface(a,t),surface(a,t+PI/8),surface(a+PI/7,t+PI/8),surface(a+PI/7,t),.84+rnd()*.25)
  }
  for(let i=0;i<320;i++) {
    const a=rnd()*2*PI, t=(rnd()-.5)*3
    const [x,y,z]=surface(a,t)
    const w=.024+rnd()*.075, h=.05+rnd()*.12
    leaves.face(i%3===0 ? 0x81a043:0x527b28,[x-w,y-.03,z-w],[x+w,y-.02,z+w],[x+Math.cos(a)*.093,y+h,z+Math.sin(a)*.093],null,.8+rnd()*.38)
  }
  for(let i=0;i<46;i++) {
    const z=-126+i*6
    if(Math.abs(z-gate.z)<3.08)continue
    if (i%4===2) {
      b.rod(0x424247,[39,.02,z],[39,.8,z],.171,.115)
      b.rod(0x626160,[39,.75,z],[39,8.65,z],.105,.052)
      for(const s of sides) {
        b.rod(0x888986,[39,8.53,z],[39+s*1.9,9.1,z],.055,.043)
        b.box(0x626467,39+s*2,9.1,z,.84,.12,.32)
        b.box(0xd3d1c0,39+s*2,9.022,z,.68,.045,.245)
        // Small red, white and black pennants attached to the lamp.
        const end = 39+s*.86
        for(let j=0;j<3;j++) {
          const y = 4.6-j*.133
          b.face([0xb72432,0xf1ece7,0x272428][j],[39,y,z],[end,y-.22,z+.13],[end,y-.355,z+.13],[39,y-.135,z])
        }
      }
      solid(39,z,.3,.3)
    } else {
      const scale=.64+rnd()*.43
      b.box(0x80634d,39,.041,z,1.15,.03,1.16)
      b.rod(0x6c4b36,[39,.04,z],[39,.95,z],.076,.048)
      positions.push([z,scale])
      solid(39,z,1.2*scale,1.2*scale)
    }
  }
  const m=new THREE.InstancedMesh(leaves.geometry(),stone,positions.length)
  const transforms=positions.map(([z,scale],i)=>{
    const mat=new THREE.Matrix4().makeRotationY(rnd()*.9)
    mat.scale(new THREE.Vector3(scale,scale,scale)).setPosition(39,.62+.48*scale,z)
    m.setMatrixAt(i,mat)
    return mat
  })
  m.castShadow=m.receiveShadow=true
  m.name='Boulevard · clipped ficus'
  m.frustumCulled=false
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  scene.add(m)
  return (camera,frustum,ball)=>{
    let n=0
    for(const mat of transforms){
      ball.center.setFromMatrixPosition(mat)
      const {x,y,z}=ball.center
      if(!camera||(frustum.intersectsSphere(ball)&&!behindCollege(camera,x+1.4,y+1.4,z+1.4)))m.setMatrixAt(n++,mat)
    }
    m.count=n
    m.visible=!!n
    m.instanceMatrix.needsUpdate=true
  }
}

// Fictional storefront text substitutes for details illegible in the aerial footage.
const shops = [
  ['مكتبة الطالب','STATIONERY  /  PRINT','#213d58','#f3ebd9'],
  ['الرافدين للاتصالات','MOBILE  &  ACCESSORIES','#d6d1c4','#163e5a'],
  ['صيدلية النخيل','PHARMACY','#13685b','#faf6dd'],
  ['قهوة بغداد','COFFEE  HOUSE','#462d26','#f6ddab'],
  ['مركز الأفق للحاسبات','COMPUTERS','#99503d','#fef2df'],
  ['دار المعرفة','BOOKS  &  ART','#385057','#edd593'],
  ['مطعم الدار','RESTAURANT','#b72f2f','#fff1cc'],
  ['مركز الطباعة','COPY  CENTER','#efe6cf','#26586b'],
  ['عدسات','OPTICS','#353a40','#f6f8f0'],
  ['الشروق','TRAVEL','#516994','#e8edff']
]

function shopMap() {
  const rnd = seeded(842)
  return canvasMap(1024,2048,ctx=>{
    for(let i=0;i<shops.length;i++) {
      const [title,sub,bg,fg] = shops[i]
      ctx.save()
      ctx.translate(i%2*512,Math.floor(i/2)*400)
      ctx.fillStyle=bg
      ctx.fillRect(0,0,512,110)
      ctx.textAlign='center'
      ctx.fillStyle=fg
      ctx.font='bold 48px Tahoma, Arial, sans-serif'
      ctx.fillText(title,256,61,455)
      ctx.font='bold 17px Arial, sans-serif'
      ctx.fillText(sub,256,94)
      ctx.fillRect(42,85,55,2)
      ctx.fillRect(415,85,55,2)
      const g=ctx.createLinearGradient(0,110,0,400)
      g.addColorStop(0,'#161a1f')
      g.addColorStop(.35,i%2 ? '#536c75' : '#5b636c')
      g.addColorStop(.6,'#35444c')
      g.addColorStop(1,'#212121')
      ctx.fillStyle=g
      ctx.fillRect(0,110,512,290)
      // Reflected skyline, light fittings, and products behind tinted glass.
      ctx.fillStyle='#19282ca4'
      for(let j=0;j<11;j++) {
        const h=100+rnd()*80
        ctx.fillRect(j*49,400-h,50,h)
      }
      for(let n=0;n<4;n++) {
        ctx.fillStyle='#ffe6bc8c'
        ctx.fillRect(n*130+31,133,63,3)
        for(let j=0;j<5;j++) {
          if (n===2) continue
          ctx.fillStyle='#09161a9f'
          ctx.fillRect(n*129,219+j*36,123,4)
          for(let k=0;k<9;k++) {
            ctx.fillStyle=['#e6c9a490','#f0684d75','#91c6db8c','#dde9d826'][Math.floor(rnd()*4)]
            ctx.fillRect(n*129+6+k*12,218+j*36,9,-10-rnd()*17)
          }
        }
      }
      const shade=ctx.createLinearGradient(0,110,0,245)
      shade.addColorStop(0,'#090b0bc5');shade.addColorStop(1,'#0f101000')
      ctx.fillStyle=shade;ctx.fillRect(0,110,512,154)
      ctx.fillStyle='#fae4b27a'
      for(let n=0;n<4;n++)ctx.fillRect(n*128+21,161,84,3)
      for(let n=0;n<12;n++){
        ctx.fillStyle='#f2eff50a'
        ctx.fillRect(rnd()*510,110,5+rnd()*24,290)
      }
      const signShadow=ctx.createLinearGradient(0,0,0,110)
      signShadow.addColorStop(0,'#0006');signShadow.addColorStop(.22,'#0000')
      signShadow.addColorStop(.8,'#0000');signShadow.addColorStop(1,'#0003')
      ctx.fillStyle=signShadow;ctx.fillRect(0,0,512,110)
      ctx.restore()
    }
    grain(ctx,1024,2048,rnd,12)
  })
}

// Weathering is shared by all stone elevations. World-space projection keeps
// the joints aligned across field panels, parapets and projecting columns.
function shopWalls(batch) {
  const geo=batch.geometry()
  const pos=geo.getAttribute('position'),norm=geo.getAttribute('normal')
  const uv=new Float32Array(pos.count*2)
  for(let i=0;i<pos.count;i++){
    uv[i*2]=(Math.abs(norm.getX(i))>.75?pos.getZ(i):pos.getX(i))/5.6
    uv[i*2+1]=(pos.getY(i)-.97)/3.5
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2))
  const rnd=seeded(911)
  const map=canvasMap(512,512,ctx=>{
    ctx.fillStyle='#f6f3ee';ctx.fillRect(0,0,512,512)
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const x=i*128,y=j*512/6
      ctx.fillStyle='rgba(133,123,104,'+(rnd()*.15)+')'
      ctx.fillRect(x,y,128,512/6)
      ctx.fillStyle='#877e6a67'
      ctx.fillRect(x,y,128,1.4);ctx.fillRect(x,y,1,512/6)
      ctx.fillStyle='#fff';ctx.fillRect(x+1,y+2,127,1)
    }
    for(let i=0;i<1450;i++){
      const x=rnd()*512,y=rnd()*512
      const length=rnd()*48+3
      ctx.fillStyle='#725a410f'
      ctx.fillRect(x,y,rnd()*3,length)
    }
    const stain=ctx.createLinearGradient(0,0,0,107)
    stain.addColorStop(0,'#40352c85')
    stain.addColorStop(.32,'#51403226')
    stain.addColorStop(1,'#61483900')
    ctx.fillStyle=stain;ctx.fillRect(0,0,512,107)
    grain(ctx,512,512,rnd,24)
  })
  const mat=new THREE.MeshLambertMaterial({map,vertexColors:true,side:THREE.DoubleSide})
  return {geo,mat}
}

// Low-cost silhouettes finish both vanishing points and conceal the ends of
// the carriageways where the simulated traffic cycles back around.
function skyline(b) {
  const rnd=seeded(4076)
  for(const side of sides){
    const z=side<0?START:START+LENGTH
    b.box(0x76716a,38,-.24,z+side*18,47,.22,38)
    for(let i=0;i<11;i++){
      const x=i*6+7, h=5+Math.floor(rnd()*5)*3.2, plane=z+side*(7+rnd()*9)
      b.box(i%2?0x928b7f:0xac9b87,x,h*.5,plane,7.18,h,9)
      const front=plane-side*4.55
      for(let j=0;j<h-3;j+=3.2){
        b.box(0x46545a,x,j+2,front,5.45,1.56,.13)
      }
    }
    for(let i=0;i<8;i++){
      const h=6+Math.floor(rnd()*5)*3.2
      if(side<0||i>=2)b.box(0xb69e83,15,h/2,side*(69+i*11.5),17,h,11.4)
    }
  }
}

function retail(scene, b, solid) {
  const rnd = seeded(4), pos=[], uv=[], idx=[]
  const choice = arr=>arr[Math.floor(rnd()*arr.length)]
  const panel = (x,z,y,w,h,col,row,rh) => {
    const l = z-w/2, r=z+w/2
    const j=pos.length/3
    pos.push(x,y,l, x,y,r, x,y+h,r, x,y+h,l)
    const u0=(col*512+2)/1024, u1=u0+508/1024
    const top=1-(row+2)/2048, bot=1-(row+rh-2)/2048
    uv.push(u0,bot, u1,bot, u1,top, u0,top)
    idx.push(j,j+1,j+2,j,j+2,j+3)
  }
  solid(65,START+LENGTH/2,20,LENGTH)
  for(let block=0;block<14;block++) {
    const z=START+block*20+10
    const count = choice([1,2,2,3,3,4])
    const tint=choice([0xc9b49b,0xcbbfaa,0xaaa097,0xd4cfc4,0xb59681,0xd3b999])
    const trim=choice([0x69594e,0xa18b72,0x958777,0x676263])
    const height=4.7+3.5*count
    const x=54.9-rnd()*1.46
    b.box(tint,65.02,height/2,z,20,height,19.9)
    b.box(tint,x+9.5,(height+4.45)/2,z,19,height-4.45,19.91)
    b.box(trim,x+9.3,height+.14,z,19.55,.36,19.98)
    b.box(tint,x-.28,height+.48,z,.22,.74,19.88)
    b.box(0xffefd9,x-.3,height+.884,z,.38,.064,19.94)
    b.box(tint,61,height+1.3,z-3,6,2.6,7)
    b.rod(0xc7b5a0,[59,height+2.6,z-3],[59,height+4,z-3],.67)
    b.rod(0x786960,[59,height,z+4],[59,height+4.6,z+4],.049)
    for(let j=0;j<3;j++) {
      const zi=z+(j-1)*6.62
      const id=(block*3+j)%shops.length
      const col=id%2,row=Math.floor(id/2)*400
      b.box(trim,54.89,2.2,zi-3.19,.49,4.4,.32)
      b.box(0x484542,54.94,.156,zi-3.19,.65,.31,.39)
      b.box(0x393b39,54.68,3.72,zi,.89,1.25,6.52)
      panel(54.22,zi,3.115,6.49,1.21,col,row,110)
      panel(54.988,zi,.08,6.3,3.02,col,row+110,290)
      for(let k=-1;k<=1;k++) b.box(0x33393c,54.93,1.6,zi+k*1.58,.084,3.04,.076)
      b.box(0x292825,54.94,2.43,zi,.06,.065,6.32)
      b.box(0xe6decf,54.88,1.2,zi+.1,.045,.43,.036)
      b.box(0x847c70,54.87,.045,zi,.3,.09,6.59)
      if(rnd()>.34) {
        const awning=choice([0x965142,0xb59163,0x345660,0x505353])
        for(let rib=0;rib<13;rib++){
          const a=zi-3.12+rib*.48,c=a+.48
          const stripe=rib%2&&id%3!==0?0xe1d8ba:awning
          b.face(stripe,[54.77,3.08,a],[52.97,2.69,a],[52.97,2.69,c],[54.77,3.08,c])
          b.face(stripe,[52.97,2.69,a],[52.97,2.48,a],[52.97,2.48,c],[52.97,2.69,c],.75)
        }
        b.box(0x423e3b,53,2.46,zi,.062,.05,6.29)
        for(const s of sides)b.face(awning,[54.77,3.08,zi+s*3.12],[52.97,2.69,zi+s*3.12],[54.77,2.49,zi+s*3.12])
      }
      if(id===2||id===3||id===6){
        b.box(0x423b35,53.99,5.22,zi-2.85,1.1,.076,.071)
        b.box(0x413f38,53.48,4.49,zi-2.85,1.01,1.47,.18)
        for(const s of sides){
          const d=zi-2.85+s*.1
          b.box(id===2?0x0a7957:0x98332f,53.48,4.49,d,.89,1.34,.025)
          b.box(0xf4f2e6,53.48,4.51,d+s*.019,.67,.166,.024)
          if(id===2)b.box(0xf4f2e6,53.48,4.51,d+s*.021,.161,.75,.024)
        }
      }
    }
    for(let l=0;l<count;l++) {
      const y=4.47+l*3.5
      const facade=block%3
      b.box(trim,x-.12,y,z,.49,.24,19.97)
      b.box(0x4f4840,x-.09,y-.16,z,.39,.093,19.93)
      for(let k=0;k<6;k++) {
        const zk=z+(k-2.5)*3.22
        const win=facade===0 ? 2.99 : 2.13
        b.box(trim,x-.05,y+1.82,zk,.2,2.33,win+.17)
        const glass=choice([0x1e2c35,0x29363a,0x263031,0x56605c,0x282323])
        const sky=choice([0x6e8691,0x908c7f,0x516674])
        const xa=x-.189,z1=zk-win/2,z2=zk+win/2
        b.fade(glass,sky,[xa,y+.74,z1],[xa,y+.74,z2],[xa,y+2.9,z2],[xa,y+2.9,z1])
        b.fade(sky,0x232523,[xa-.002,y+2.65,z1],[xa-.002,y+2.65,z2],[xa-.002,y+2.9,z2],[xa-.002,y+2.9,z1])
        if(rnd()>.7) {
          const bottom=y+1.35+rnd()*.81
          b.fade(0xafa791,0x777469,[xa-.004,bottom,z1],[xa-.004,bottom,z2],[xa-.004,y+2.9,z2],[xa-.004,y+2.9,z1])
        }
        b.box(0xafa89d,x-.2,y+1.82,zk,.053,2.18,.056)
        b.box(0xb0a99a,x-.2,y+2.45,zk,.053,.058,win)
        b.box(tint,x-.18,y+.68,zk,.38,.11,win+.34)
        b.box(tint,x-.25,y+3.014,zk,.55,.127,win+.34)
        if(facade===1) b.box(trim,x-.332,y+1.8,zk-1.58,.73,3.5,.37)
        if(facade===2&&k%3===1&&l<count-1) {
          b.box(0xada18c,x-.68,y+.51,zk,1.46,.29,3.44)
          b.box(0x564e45,x-1.34,y+1.09,zk,.056,.789,3.44)
          b.box(0xcdd1cd,x-1.404,y+1.46,zk,.117,.073,3.55)
          for(let j=-5;j<=5;j++)b.box(0x938473,x-1.4,y+1.035,zk+j*.313,.036,.763,.043)
        }
        if(rnd()<.3) {
          b.box(0xbeb9ae,x-.38,y+.65,zk+.68,.48,.63,.94)
          b.rod(0x625f59,[x-.61,y+.65,zk+.8],[x-.64,y+.65,zk+.8],.256,.256,10)
          for(let j=-2;j<=2;j++) b.box(0xaaa99f,x-.65,y+.65+j*.085,zk+.8,.025,.013,.4)
        }
      }
    }
    if(Math.abs(z)<54){
      // Utility cable slack, clamps and rainwater pipes at the party wall.
      b.rod(0xa3917d,[x-.31,4.35,z-9.78],[x-.31,height+.23,z-9.78],.08)
      for(let i=0;i<10;i++){
        const sample=t=>[x-.83,4.98+.083*block-.61*Math.sin(t*PI),z-9.74+t*19.45]
        b.rod(0x332a25,sample(i/10),sample((i+1)/10),.02,.02,4)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(scene,g,new THREE.MeshLambertMaterial({map:shopMap()}),'Boulevard · shops',false)
}

// Local space +Z faces the front bumper. Sections narrow over the wheel arches
// and sweep toward the headlamps and rear quarters.
export function vehicleGeometry(paint, suv=false, taxi=false, distant=false, drivable=false) {
  const b = new Batch()
  const wheels=[]
  const tin = 0xb5babd, black = 0x18191d, glass=0x2c424f
  const belt=suv ? 1.035 : .91
  const high=suv ? 1.764 : 1.478
  const rear=suv ? -2.23 : -1.77
  const roofBack=suv ? -1.86 : -.95
  const roofFront=suv ? .543 : .372
  const lead=suv ? 1.265 : 1.16
  const wh=suv ? .947 : .896
  const roofW=wh-.213
  const stations=[[-2.325,wh-.182,-.08],[-2.27,wh-.102,-.047],[-2.196,wh-.058,-.028],[-1.66,wh-.006,-.002],[-1.36,wh,0],[.28,wh-.012,0],[1.12,wh,0],[1.68,wh-.008,-.029],[1.968,wh-.038,-.06],[2.119,wh-.081,-.092],[2.215,wh-.132,-.11],[2.31,wh-.277,-.14],[2.328,wh-.47,-.162]]
  if(distant)stations.splice(0,stations.length,...[0,2,4,6,8,10,12].map(i=>stations[i]))
  function section([z,w,dy],s) {
    return [
      [s*(w-.097),.18+dy*.45,z],
      [s*(w-.031),.32,z],
      [s*(w+.004),belt-.168+dy,z],
      [s*(w-.029),belt-.04+dy,z],
      [s*(w-.108),belt+dy,z],
      [s*(w-.108)*.67,belt+dy+.034,z]
    ]
  }
  for(let i=0;i<stations.length;i++) {
    const st = stations[i]
    const right=section(st,1), left=section(st,-1)
    if(i===0 || i===stations.length-1) {
      for(let j=1;j<right.length;j++) b.face(paint,left[j-1],left[j],right[j],right[j-1])
    }
    if(!i) continue
    const prev=stations[i-1], R=section(prev,1), L=section(prev,-1)
    b.face(paint,L[5],R[5],right[5],left[5])
    b.face(black,L[0],R[0],right[0],left[0])
    for(const [p,q] of [[right,R],[left,L]]) {
      for(let j=1;j<p.length;j++) {
        b.face(paint,p[j-1],p[j],q[j],q[j-1],[1,.45,.86,1.07,1.05,1][j])
      }
    }
  }
  // Windshield and rear glass, with sky-reflection bands near the roof.
  for (const [lo,hi] of [[lead,roofFront],[rear,roofBack]]) {
    const at=(s,k)=>[s*(wh-.083-.13*k),belt-.035+k*(high-belt+.035),lo+(hi-lo)*k]
    for (const [a,d,c,e] of [[0,.07,black,black],[.07,.48,0x1b2731,glass],[.48,.84,glass,0x698394],[.84,.96,0x698394,0x3f5966],[.96,1,black,paint]])
      b.fade(c,e,at(-1,a),at(1,a),at(1,d),at(-1,d))
  }
  const roof=(t,s)=>[Math.cos(t)*roofW, high+.067*Math.sin(t),s]
  const slices=distant?2:8
  for(let i=0;i<slices;i++){
    const a=PI*i/slices,c=PI*(i+1)/slices
    b.face(paint,roof(a,roofFront),roof(c,roofFront),roof(c,roofBack),roof(a,roofBack))
    for(const z of [roofBack,roofFront])b.face(paint,roof(a,z),roof(c,z),[0,high-.006,z])
  }
  for(const s of sides) {
    const side=(z,t,off=0)=>[s*(wh-.083-.13*t+off),belt-.035+t*(high-belt+.035),z]
    const flank=(lo1,lo2,hi1,hi2,color)=>{
      const edge=(t,u,v)=>side(u+(v-u)*t,t,.003)
      for(const [a,d,c,e] of [[0,.06,black,black],[.06,.54,0x192731,color],[.54,.92,color,0x607886],[.92,1,black,paint]])
        b.fade(c,e,edge(a,lo1,hi1),edge(a,lo2,hi2),edge(d,lo2,hi2),edge(d,lo1,hi1))
    }
    b.face(paint,side(rear,0),side(rear+.26,0),side(roofBack+.21,1),side(roofBack,1))
    flank(rear+.26,-.23,roofBack+.21,-.266,0x1d313d)
    b.face(black,side(-.23,0),side(-.134,0),side(-.165,1),side(-.266,1))
    flank(-.134,lead-.095,-.165,roofFront-.084,glass)
    b.face(paint,side(lead-.095,0),side(lead,0),side(roofFront,1),side(roofFront-.084,1))
    b.box(tin,s*(wh-.049),belt-.023,(rear+lead)/2,.028,.03,lead-rear-.15)
    b.box(black,s*(wh-.019),.276,-.01,.05,.074,2.02)
    if(!distant){
    b.box(tin,s*wh,.314,-.01,.021,.019,2.02)
    // Door reveals, pulls, mirrors, side indicators.
    for(const z of [-.18,.978]) {
      b.face(0x494a4c,[s*(wh-.02),.356,z],[s*(wh-.02),.356,z+.01],[s*(wh+.011),belt-.097,z+.01],[s*(wh+.011),belt-.097,z])
    }
    for(const z of [-1.064,-.025]) b.box(tin,s*wh,belt-.136,z,.041,.047,.167)
    b.box(black,s*(wh+.008),belt+.043,.868,.241,.038,.081)
    b.box(paint,s*(wh+.096),belt+.103,.882,.198,.109,.164)
    b.box(0x92a7b2,s*(wh+.099),belt+.11,.796,.162,.08,.015)
    b.box(0xe6ae46,s*(wh-.004),belt-.199,1.68,.025,.053,.103)
    if(suv) b.box(0x353639,s*(roofW-.083),high+.054,(roofFront+roofBack)/2,.07,.058,roofFront-roofBack)
    }
    // Wrap-around lamp assemblies.
    const out=s*(wh-.15), inner=s*.363
    const lens=(a,d,e,f,offset=0)=>[[inner,belt-a,2.36+offset],[out,belt-d,2.258+offset],[out,belt-e,2.258+offset],[inner,belt-f,2.36+offset]]
    b.face(black,...lens(.351,.275,.124,.172))
    b.face(0x758993,...lens(.323,.256,.152,.202,.004))
    b.face(0xfaffff,...lens(.238,.187,.152,.202,.009))
    b.face(0xffba49,[out,belt-.247,2.269],[s*(wh-.053),belt-.18,2.023],[s*(wh-.053),belt-.099,2.023],[out,belt-.133,2.269])
    b.face(0xb51c23,[s*.358,belt-.312,-2.347],[s*.751,belt-.287,-2.319],[s*.75,belt-.134,-2.313],[s*.358,belt-.176,-2.347])
    b.face(0xff5447,[s*.39,belt-.245,-2.361],[s*.733,belt-.215,-2.331],[s*.733,belt-.176,-2.331],[s*.39,belt-.204,-2.361])
    b.face(0xb72922,[s*.751,belt-.287,-2.319],[s*(wh-.039),belt-.252,-2.095],[s*(wh-.051),belt-.114,-2.095],[s*.75,belt-.134,-2.313])
    if(!distant)b.box(0xeae6d5,s*.431,belt-.264,-2.347,.08,.035,.016)
    b.face(black,[s*.41,.285,2.353],[s*.695,.284,2.273],[s*.695,.424,2.273],[s*.453,.447,2.353])
    b.face(0xd7d3cb,[s*.498,.337,2.344],[s*.637,.327,2.301],[s*.637,.36,2.301],[s*.498,.37,2.344])
    if(!drivable) for (const z of [-1.417,1.417]) {
      const r=suv ? .367 : .328
      // Extruded tyre and machined alloy face.
      const point=(radius,t,offset=.034)=>[s*(wh+offset),r+Math.sin(t)*radius,z+Math.cos(t)*radius]
      if(distant){
        for(let i=0;i<10;i++){
          const a=i*PI/5,d=a+PI/5
          b.face(black,point(r,a,.021),point(r,d,.021),point(0,0,.021))
          b.face(black,point(r,a,.021),point(r,d,.021),point(r,d,-.17),point(r,a,-.17))
          b.face(0x82868b,point(.208,a),point(.208,d),point(0,0))
        }
        continue
      }
      b.rod(0x171819,[s*(wh-.19),r,z],[s*(wh+.023),r,z],r,r,20)
      const first=b.pos.length
      for(let i=0;i<16;i++) {
        const a=i*PI/8, d=a+PI/8
        b.face(0x919599,point(r*.72,a),point(r*.72,d),point(r*.621,d),point(r*.621,a))
        if(i<8) {
          b.face(black,point(r+.047,a,0),point(r+.047,d,0),point(r,d),point(r,a))
          b.face(0xa4a9ac,point(.059,2*a),point(.059,2*a+.63),point(r*.67,2*a+.37),point(r*.67,2*a+.19))
          b.face(0xd7d5d0,point(0,0),point(.066,2*a),point(.066,2*d))
        }
      }
      wheels.push({first,end:b.pos.length,r,z})
    }
  }
  b.face(0x15171a,[-.34,.255,2.357],[.34,.255,2.357],[.388,belt-.16,2.357],[-.388,belt-.16,2.357])
  if(!distant){
  b.box(tin,0,belt-.321,2.333,.756,.34,.026)
  b.box(black,0,belt-.317,2.339,.714,.292,.033)
  b.box(black,0,.316,2.339,.773,.156,.034)
  for(let j=0;j<4;j++) b.box(0x787c7e,0,belt-.202-j*.071,2.359,.69,.013,.011)
  b.box(tin,0,belt-.243,2.371,.1,.056,.02)
  b.box(black,0,.249,-2.325,1.39,.092,.04)
  for (const s of sides) {
    const y = s===1 ? .368 : .528
    b.box(0xe2e0d6,0,y,s*2.368,.414,.123,.024)
    b.box(0x26437f,-.186,y,s*2.383,.043,.122,.01)
    for(let j=0;j<6;j++) b.box(black,-.112+j*.05,y,s*2.383,.023,.054,.008)
  }
  }
  if(taxi) {
    b.box(0x2c2926,0,high+.076,-.066,.397,.047,.178)
    b.box(0xffeb9c,0,high+.143,-.066,.328,.109,.145)
    if(!distant)for(const s of sides) for(let i=-1;i<=1;i++) b.box(black,i*.082,high+.144,-.066+s*.074,.032,.05,.006)
  }
  const geo=b.geometry()
  if(distant)return geo
  const spin=new Float32Array(b.pos.length)
  for(const {first,end,r,z} of wheels) {
    for(let i=first;i<end;i+=3) {
      // The stationary wheel arch sits outside the tyre.
      if(Math.hypot(b.pos[i+1]-r,b.pos[i+2]-z)>=r-.001) continue
      spin[i]=b.pos[i+1]-r
      spin[i+1]=b.pos[i+2]-z
      spin[i+2]=1/r
    }
  }
  geo.setAttribute('spin',new THREE.BufferAttribute(spin,3))
  return geo
}

function traffic(scene, solid, prepareMedian, partitions) {
  const rnd = seeded(17)
  const cars=[], lanes=[], parked=[]
  const models = [
    [0xeaece9,false,false],[0x252b36,false,false],[0xefa923,false,true],
    [0xd9dfe1,true,false],[0x303944,true,false],[0xa43439,false,false],
    [0x939ca3,false,false],
  ]
  const fleet = models.map(()=>[])
  function place(x,z,model,direction,velocity) {
    const car={x,z,w:models[model][1] ? 1.94 : 1.84,d:4.73,direction,velocity}
    fleet[model].push(car)
    return car
  }
  for(const [x,speed,count] of [[32.5,8.8,9],[36,12.4,11],[42,-10.8,12],[45.6,-7.9,11]]) {
    const lane=[]
    const slots=[0,0,2,1,2,0,3,1,4,5,6,2]
    for(let j=0;j<count;j++){
      const z=START+(j+.2+rnd()*.55)*LENGTH/count
      const car=place(x,z,slots[Math.floor(rnd()*slots.length)],Math.sign(speed),Math.abs(speed))
      lane.push(car)
      cars.push(car)
    }
    lanes.push({lane,max:Math.abs(speed)})
  }
  for(let z=-90;z<107;z+=6.5) {
    if(rnd()<.27||Math.abs(z-gate.z)<4.53)continue
    const x=49.36+rnd()*.42
    const car=place(x,z,Math.floor(rnd()*models.length),-1,0)
    parked.push(car)
    solid(x,z,car.w,car.d)
  }
  for(let z=-84;z<-23;z+=6.3) {
    const car=place(28.18,z,rnd()>.4 ? 0 : 3,1,0)
    parked.push(car)
    solid(car.x,z,car.w,car.d)
  }
  const carMat = new THREE.MeshPhongMaterial({
    vertexColors:true,side:THREE.DoubleSide,shininess:46,specular:0x3b4049
  })
  // Instance translation gives actual distance travelled, including gradual stops.
  carMat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 spin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if (spin.z > 0.) {
        float a=instanceMatrix[3].z * instanceMatrix[2].z * spin.z;
        float c=cos(a), s=sin(a);
        transformed.yz+=mat2(c,s,-s,c)*spin.xy-spin.xy;
      }
    `)
  }
  const flatPaint=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})
  const instances=[false,true].map(distant=>fleet.map((list,i)=>{
    const m=new THREE.InstancedMesh(vehicleGeometry(...models[i],distant),distant?flatPaint:carMat,list.length)
    m.name='Boulevard · vehicles'
    m.receiveShadow=true
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    // Instances are packed against the current view, including the lane wrap.
    m.frustumCulled=false
    scene.add(m)
    return m
  }))
  const shadowMap=canvasMap(64,128,ctx=>{
    for(let i=0;i<12;i++){
      ctx.fillStyle='rgba(16,13,19,.105)'
      ctx.fillRect(i,1+i*1.5,64-2*i,126-i*3)
    }
    for(let n=0;n<7;n++){
      ctx.fillStyle='rgba(17,16,19,.052)'
      ctx.fillRect(6+n,4+n,47-2*n,111-2*n)
    }
  })
  shadowMap.wrapS=shadowMap.wrapT=THREE.ClampToEdgeWrapping
  const contacts = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.88,5.58).rotateX(-PI/2),
    new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),
    cars.length+parked.length,
  )
  contacts.name='Boulevard · contact shadows'
  contacts.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  contacts.frustumCulled=false
  scene.add(contacts)
  const matrix=new THREE.Matrix4()
  function update(_time,dt,player) {
    const step=Math.min(dt,.1)
    // Limit braking for pedestrians to a plausible rate. Walking out just
    // ahead of a moving vehicle may leave the driver too little time.
    for(const {lane,max} of lanes) {
      for(let i=0;i<lane.length;i++) {
        const car=lane[i]
        const dir=car.direction
        // Vehicles never overtake in a lane. Their order stays cyclic as they wrap.
        const other=lane[(i+dir+lane.length)%lane.length]
        let room=((other.z-car.z)*dir+LENGTH)%LENGTH-6.4
        const limit=Math.sqrt(Math.max(room,0)*9)
        let desired=Math.min(max,car.velocity+step*2.7,limit)
        if(player&&Math.abs(player.x-car.x)<1.54){
          const ahead=(player.z-car.z)*dir
          if(ahead>0&&ahead<(Math.abs(player.z-gate.z)<1.81?24:7.6)){
            const stopSpeed=Math.sqrt(Math.max(0,ahead-3.46)*8.5)
            desired=Math.min(desired,Math.max(stopSpeed,car.velocity-5.2*step))
          }
        }
        car.velocity=Math.max(0,desired)
        car.z+=dir*Math.min(step*car.velocity,Math.max(0,room))
        if(car.z>=START+LENGTH) car.z-=LENGTH
        if(car.z<START) car.z+=LENGTH
      }
    }
  }
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4()
  const ball=new THREE.Sphere(new THREE.Vector3(),3.4)
  function prepare(camera) {
    if(camera)frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    ball.radius=1.4
    prepareMedian(camera,frustum,ball)
    for(const select of partitions)select(camera,frustum)
    ball.radius=3.4
    let contact=0
    for(let i=0;i<fleet.length;i++) {
      const near=instances[0][i],far=instances[1][i]
      near.count=far.count=0
      for(const car of fleet[i]) {
        const {x,z,direction}=car
        ball.center.set(x,.87,z)
        if(camera&&(!frustum.intersectsSphere(ball)||behindCollege(camera,x+3.4,4.27,z+3.4)))continue
        const distance=camera?ball.center.distanceToSquared(camera.position):Infinity
        // Hysteresis keeps the silhouette stable when pausing around the LOD boundary.
        car.close=distance<(car.close?36*36:32*32)
        const m=car.close?near:far
        matrix.makeRotationY(direction===1 ? 0 : PI)
        matrix.setPosition(x,ROAD_Y,z)
        m.setMatrixAt(m.count++,matrix)
        matrix.setPosition(x-.23,ROAD_Y+.009,z-.24)
        contacts.setMatrixAt(contact++,matrix)
      }
      near.visible=!!near.count
      far.visible=!!far.count
      if(near.count)near.instanceMatrix.needsUpdate=true
      if(far.count)far.instanceMatrix.needsUpdate=true
    }
    contacts.count=contact
    contacts.visible=!!contact
    contacts.instanceMatrix.needsUpdate=true
  }
  update(0,0)
  prepare(null)
  function impact(p){
    if(p.x<30.9||p.x>47.1)return false
    // Player steps are <=22ms. Even the fastest car moves <28cm per step.
    // At low speeds normal solid-body collision handles contact.
    // Use the same rounded contact boundary as the solid-body solver so
    // a fast display cannot push the avatar ahead of the car indefinitely.
    for(const car of cars){
      if(car.velocity<3.8)continue
      const sx=Math.max(0,Math.abs(car.x-p.x)-car.w*.5)
      const sz=Math.max(0,Math.abs(car.z-p.z)-car.d*.5)
      if(sx*sx+sz*sz<=playerRadius*playerRadius)return true
    }
    return false
  }
  return {cars,update,prepare,impact}
}

export function buildStreet(scene, solid) {
  const stone = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})
  const road = new Batch(), shops = new Batch()
  pavement(scene,road,solid)
  const prepareMedian=median(scene,road,solid,stone)
  const frontage=retail(scene,shops,solid)
  skyline(shops)
  const furniture=mesh(scene,road.geometry(),stone,'Boulevard · street furniture')
  const {geo,mat}=shopWalls(shops)
  const district=mesh(scene,geo,mat,'Boulevard · commercial district')
  return traffic(scene,solid,prepareMedian,[frontage,furniture,district].map(partition))
}
