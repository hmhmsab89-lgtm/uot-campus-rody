import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const pi=Math.PI,navy=0x18273f,ink=0x0d1628,silver=0xbfd3dd,cream=0xfff1cc
const gold=0xffbd32,orange=0xff601b,mint=0x45ffde,coral=0xff5150

// Bake soft sky light, a warm key and small glossy highlights once. The
// props share one material. Only the rotating key needs an extra draw.
function batch(){
  const pos=[],colors=[],index=[]
  const p=new T.Vector3(),n=new T.Vector3(),color=new T.Color()
  const up=new T.Vector3(0,1,0),key=new T.Vector3(-.65,.85,.46).normalize()
  const shine=new T.Vector3(-.53,.67,.79).normalize()
  function add(g,c,gloss=.085){
    const first=pos.length/3,{position,normal}=g.attributes
    color.set(c)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      n.fromBufferAttribute(normal,i)
      const light=.41+n.y*.2+Math.max(0,n.dot(key))*.62+Math.max(0,n.x-n.z)*.15
      const spec=gloss*Math.max(0,n.dot(shine))**22
      pos.push(p.x,p.y,p.z)
      colors.push(color.r*light+spec,color.g*light+spec,color.b*(light+.04)+spec)
    }
    if(g.index)for(const k of g.index.array)index.push(first+k)
    else for(let i=0;i<position.count;i++)index.push(first+i)
  }
  function box(x,y,z,w,h,d,c,r=0,rx=0,ry=0,rz=0){
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
    add(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c)
  }
  function ball(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,gloss=.04){
    const n=w<1.5?10:w>5?24:16
    add(new T.SphereGeometry(1,n,n*.625|0).scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c,gloss)
  }
  function tube(a,b,r,t,c,sides=16,gloss=.07){
    const dir=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a))
    const g=new T.CylinderGeometry(t,r,dir.length(),sides)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
    add(g.translate(...a.map((e,i)=>(e+b[i])/2)),c,gloss)
  }
  const drum=(y,z1,z2,r,c,t=r)=>tube([0,y,z1],[0,y,z2],r,t,c,24,.18)
  function ring(x,y,z,r,width,c){
    add(new T.TorusGeometry(r,width,7,24).translate(x,y,z),c,.22)
  }
  function star(x,y,z,r,c,angle=0){
    const shape=new T.Shape()
    for(let i=0;i<10;i++){
      const a=i*pi/5,s=i%2?r*.48:r
      shape[i?'lineTo':'moveTo'](-Math.sin(a)*s,Math.cos(a)*s)
    }
    shape.closePath()
    add(new T.ExtrudeGeometry(shape,{depth:.1,bevelSegments:1,bevelSize:.05,bevelThickness:.05})
      .rotateY(angle).translate(x,y,z),c)
  }
  function mesh(material){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(index)
    const m=new T.Mesh(g,material)
    m.frustumCulled=false
    m.renderOrder=500
    return m
  }
  return {box,ball,tube,drum,ring,star,mesh}
}

function hand({box,ball,tube},cupped){
  const skin=0xc98355,light=0xe5a476,crease=0xad6746
  tube([1,-1.45,3.2],[4.5,-3.8,14.7],3.29,4.1,skin,14,.015)
  ball(.81,-1.16,3.89,3.44,3.46,3.35,skin,0,0,0,.015)
  const sleeve=z=>[2.07+.369*(z-7.9),-2.6-.17*(z-7.9),z]
  tube(sleeve(7.63),sleeve(10.81),4.17,4.71,0x344664)
  tube(sleeve(8.02),sleeve(8.52),4.33,4.4,gold)
  tube(sleeve(8.96),sleeve(9.32),4.49,4.54,cream)
  tube(sleeve(10.56),sleeve(11.25),4.81,5.18,0x273750)
  tube(sleeve(11.24),sleeve(33),5.18,6.3,navy)
  ball(.8,-.85,2.1,3.65,4.68,3.3,skin,-.15,.12,0,.012)
  function finger(a,b,c,r){
    tube(a,b,r,r*.94,skin,10,.01)
    ball(...b,r*.96,r*.96,r*.96,skin)
    tube(b,c,r*.94,r*.83,skin,10,.008)
    ball(...c,r*.83,r*.83,r*.83,skin)
  }
  if(cupped){
    ball(.2,-2.4,-.1,4.15,2.9,5.55,skin)
    for(let i=0;i<4;i++){
      const z=1.8-i*2.4
      finger([2,-2,z],[5.2,-.7,z-1],[6.5,2.4-i*.32,z-1.7],1.12-i*.04)
    }
    finger([-1,-1.2,3.1],[-4.8,.15,2.4],[-6.3,2.6,.1],1.47)
    ball(-6.95,2.8,.73,.44,.77,.64,light,.15,.65,-.1)
  }else{
    box(0,-.72,0,4.5,10.2,4.8,ink,.58,.16)
    box(0,-5.7,-.8,4.9,1.1,5.2,navy,.3,.13)
    for(let i=0;i<3;i++){
      const y=.46-i*1.91
      finger([3.1,y,.9],[2.45,y,-2.59-i*.26],[-1.64,y,-3.15-i*.22],1.05-i*.052)
    }
    finger([3,1.9,.86],[2.82,2.12,-3.12],[.5,2.42,-4.55],1.08)
    ball(-1.35,.15,2.96,1.82,3.5,2.07,skin,-.42,0,.44,.018)
    finger([-.92,-1.4,3.68],[-3.34,1.74,2.36],[-3.06,2.49,-1.43],1.33)
    ball(-3.84,3.01,-1.32,.24,.66,.79,crease,.11,.02,-.5)
    ball(-3.89,3.08,-1.36,.26,.62,.73,light,.11,.02,-.5)
  }
}

function blaster({box,ball,drum,ring,tube}){
  const aqua=0x16ccca,teal=0x077d8d
  box(0,4.52,-6.5,6.6,5.4,20.8,teal,1)
  box(0,5.3,-5.65,7.1,4.98,19.6,aqua,1.25)
  box(0,4.9,-3.9,7.38,1.18,15.4,cream,.42)
  for(let i=0;i<4;i++)box(-3.35,6.3,-3-i*1.75,.55,1.43,.72,teal,.18,.39)
  drum(5,-12.6,-23.6,3.37,navy,2.27)
  for(let i=0;i<4;i++)drum(5,-15-i*1.63,-16.37-i*1.63,3.66-i*.18,coral)
  drum(5,-21.42,-24.78,2.98,cream,2.7)
  drum(5,-24.3,-27.31,2.85,orange,2.05)
  ring(0,5,-25,2.64,.39,gold)
  // Moulded reservoir with a ribbed cap and a small water level gauge.
  box(0,7.8,-8.8,4,2.24,9.3,navy,.54)
  drum(9.6,-3.2,-14.65,2.74,0x249ac7)
  ball(0,9.6,-14.6,2.74,2.74,2.43,0x249ac7,0,0,0,.28)
  ball(0,9.6,-3.2,2.74,2.74,2.29,aqua,0,0,0,.27)
  for(const z of [-13.25,-4.28])ring(0,9.6,z,2.74,.32,cream)
  tube([-1.64,11.8,-12.74],[-1.64,11.8,-4.92],.19,.19,0x9ffbff)
  drum(9.6,-2.15,-.2,2,coral)
  for(let i=0;i<14;i++)box(Math.sin(i*.449)*2,9.6+Math.cos(i*.449)*2,-1.19,.38,.33,1.62,orange)
  drum(9.6,-.25,.02,1.6,cream)
  drum(9.6,0,.12,1.18,teal)
  ball(0,9.51,.16,.56,.65,.11,mint)
  drum(5.14,3,4.49,1.95,navy)
  drum(5.14,4.48,4.56,1.56,aqua)
  for(let i=0;i<3;i++)box(0,4.43+i*.69,4.67,1.85-i*.38,.33,.18,cream,.06)
}
function popper({box,drum,star,ring}){
  const plum=0x57268b,purple=0x894be2,pink=0xff5996
  box(0,3.75,-4,5,3.55,14,plum,.7)
  drum(6,3.6,-5,3.49,purple,3.68)
  drum(6,-5,-17.75,3.68,plum,5.26)
  for(const [z,r,c] of [[-5,3.72,gold],[-7,4,pink],[-14.7,5.03,purple],[-16.4,5.27,gold]]){
    drum(6,z,z-1,r,c,r+.19)
  }
  ring(0,6,-17.5,5.25,.61,gold)
  for(let i=0;i<10;i++){
    const a=pi*i/5
    box(Math.sin(a)*4.37,6+Math.cos(a)*4.37,-11.3,1,.42,4.55,pink,.21,.124,0,-a)
  }
  ring(0,6,2.74,3.5,.43,pink)
  drum(6,3.46,4.22,3.49,gold,3.05)
  drum(6,4.21,4.34,2.61,plum)
  star(0,6,4.37,2.13,gold)
  star(-3.49,6,-1.3,1.94,cream,-pi*.5)
}
function pistol({box,drum,ring}){
  const blue=0x2961bd
  box(0,3.65,-5.58,4.12,2.9,17.56,navy,.56)
  box(0,5.84,-6.18,4.66,3.57,19.94,silver,.6)
  box(0,4.59,-6.25,4.8,.65,19.77,blue,.16)
  box(0,6,-.14,4.87,3.99,8.67,blue,.59)
  for(let i=0;i<5;i++){
    box(-2.36,6,.93-i*.86,.48,2.68,.43,navy,.09,.33)
    box(0,7.52,-7.35-i*1.12,3.22,.41,.36,navy,.08)
  }
  box(0,5.84,4.19,3.67,2.39,.7,ink,.24)
  box(0,6.05,4.57,2.2,.61,.27,gold,.09)
  box(0,5.25,4.57,1.45,.27,.24,blue,.06)
  box(0,7.96,2.15,4.13,.67,1.5,navy,.22)
  for(const x of [-1.44,1.44]){
    box(x,8.35,2.16,1.2,1.2,1.49,navy,.2)
    box(x,8.5,2.93,.56,.56,.18,mint,.08)
  }
  box(0,8,-14.26,.87,1.34,1.24,orange,.14)
  drum(5.79,-14.85,-19.6,1.93,orange)
  ring(0,5.79,-18.95,1.95,.38,orange)
  ring(0,5.79,-16.23,1.9,.17,gold)
}
function bomb({ball,tube,drum,star}){
  ball(0,5,-3,7,7,7,navy,0,0,0,.24)
  for(const [y,c] of [[2.6,coral],[3.45,gold],[4.3,mint]]){
    const radius=h=>Math.sqrt(49-(h-5)**2)+.16
    tube([0,y,-3],[0,y+.8,-3],radius(y),radius(y+.8),c,32,.14)
  }
  drum(5.85,3.4,4.3,2.38,ink)
  drum(5.85,4.27,4.59,2.08,coral)
  star(0,5.85,4.62,1.49,cream)
  tube([0,11.14,-3],[0,12.3,-3],2.46,2.1,ink)
  tube([0,12.26,-3],[0,12.86,-3],2.12,2.12,gold)
  tube([0,12.82,-3],[0,13.65,-3],1.52,1.52,coral)
  tube([0,13.62,-3],[0,15.8,-3],.51,.51,gold)
}
const models={blaster,popper,pistol,bomb}

export function createHandProps(camera){
  const frame=new T.Group(),grip=new T.Group(),cache=new Map()
  const material=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false})
  // Reserve the first few percent of depth for the prop. Its own surfaces
  // still occlude each other normally, including when the player hugs a wall.
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z=mix(-gl_Position.w,gl_Position.z,0.04);')
  }
  frame.name='First person props'
  frame.matrixAutoUpdate=false
  frame.visible=false
  frame.add(grip)
  camera.add(frame)
  let id=null,clock=0,step=0,sway=0,pull=0,kick=0,aspect,fov
  function resize(){
    aspect=camera.aspect;fov=camera.fov
    // Keep the right hand anchored while the world FOV or phone orientation
    // changes. Off-axis projection avoids stretching the model on tall screens.
    const tangent=Math.tan(fov*pi/360),size=Math.min(1,.1+.76*aspect)
    const k=size*tangent/.637
    const x=T.MathUtils.clamp(.36+(1.6-aspect)*.14,.31,.55)*tangent*aspect-.375*k
    const y=-.65*tangent+.405*k
    frame.matrix.set(.01*k,0,-.01*x,0, 0,.01*k,-.01*y,0, 0,0,.01,0, 0,0,0,1)
    frame.matrixWorldNeedsUpdate=true
  }
  function equip(next){
    if(id===next)return
    grip.clear()
    id=Object.hasOwn(models,next)?next:null
    frame.visible=!!id
    if(!id)return
    if(!cache.has(id)){
      const b=batch()
      hand(b,id==='bomb')
      models[id](b)
      const mesh=b.mesh(material)
      if(id==='bomb'){
        const key=batch()
        for(const x of [-1.58,1.58])key.ring(x,0,0,1.57,.51,gold)
        const winder=key.mesh(material)
        winder.position.set(0,16.96,-3)
        mesh.add(winder)
      }
      cache.set(id,mesh)
    }
    grip.add(cache.get(id))
    pull=1;kick=0
    update(0,0)
  }
  function fire(){if(id)kick=1}
  function update(dt,motion=0){
    if(!id)return
    if(aspect!==camera.aspect||fov!==camera.fov)resize()
    clock+=dt;step+=dt*(6+motion*4)
    sway+=(motion-sway)*(1-Math.exp(-dt*9))
    kick*=Math.exp(-dt*15)
    pull=Math.max(0,pull-dt*3.45)
    const draw=pull*pull,round=id==='bomb'
    grip.position.set(15+.46*Math.sin(step)*sway+draw*4,
      (round?-20.6:-16.2)+.14*Math.sin(clock*2.7)+.32*Math.sin(2*step)*sway-18*draw+.8*kick,
      -40+3*kick+3*draw)
    grip.rotation.set(.06+.006*Math.sin(clock*1.9)+.09*kick-.6*draw,
      .26+.013*Math.cos(step)*sway,.07+.023*sway*Math.sin(step)-.41*draw,'YXZ')
    if(round)grip.children[0].children[0].rotation.y=-.51+.3*Math.sin(clock*2.8)
  }
  return {equip,fire,update,resize}
}
