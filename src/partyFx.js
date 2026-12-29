import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const tau=Math.PI*2, rand=Math.random
const up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1)
const sweets=[0xff386d,0xffb239,0xffe944,0x36e5ed,0xa477ff,0x48ef95]
const water=[0x0094ff,0x08dbff,0x6afaff,0xe2ffff]
const gold=[0xff872a,0xffd63e,0xfff1a5,0xfffded]
const pick=palette=>palette[Math.floor(rand()*palette.length)]

// Raised facets keep the stars readable as they tumble edge-on.
function star(){
  const xyz=[0,0,.24,0,0,-.24],faces=[]
  for(let i=0;i<10;i++){
    const a=i*tau/10,r=i%2?.46:1,j=(i+1)%10
    xyz.push(Math.sin(a)*r,Math.cos(a)*r,0)
    faces.push(0,j+2,i+2,1,i+2,j+2)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

// Batch each rigid part once. Only the little key and the indicator move.
function windupToy(){
  const toy=new T.Group(),parts=[]
  toy.name='Wind-up party popper'
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  function part(geo,tint,x,y,z){
    geo.translate(x,y,z)
    const attr=new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    const c=new T.Color(tint)
    for(let i=0;i<attr.count;i++)attr.setXYZ(i,c.r,c.g,c.b)
    geo.setAttribute('color',attr)
    geo.deleteAttribute('uv')
    parts.push(geo)
  }
  function batch(){
    const mesh=new T.Mesh(mergeGeometries(parts),mat)
    parts.length=0
    toy.add(mesh)
    return mesh
  }
  const brass=0xffb529,cream=0xffed98
  const disc=(y,r,h,color)=>part(new T.CylinderGeometry(r,r,h,24),color,0,y,0)
  const hoop=(y,r,w,color)=>part(new T.TorusGeometry(r,w,6,24).rotateX(Math.PI/2),color,0,y,0)
  part(new T.SphereGeometry(.207,24,16),0x743fe3,0,.231,0)
  disc(.049,.125,.055,0x341e61)
  hoop(.073,.129,.011,brass)
  hoop(.166,.199,.013,0x14e6ed)
  hoop(.204,.206,.013,0xfe589e)
  hoop(.232,.207,.006,cream)
  for(let i=0;i<5;i++){
    const a=i*tau/5
    part(star().scale(.05,.05,.05).rotateX(-.37).rotateY(a),cream,Math.sin(a)*.193,.31,Math.cos(a)*.193)
  }
  disc(.428,.092,.042,0x351863)
  disc(.45,.089,.017,brass)
  disc(.47,.064,.024,0x4d267b)
  batch()
  disc(.06,.014,.12,brass)
  for(const x of [-.051,.051]){
    part(new T.TorusGeometry(.048,.014,7,18),brass,x,.123,0)
    part(new T.TorusGeometry(.049,.006,5,18),cream,x,.128,.008)
  }
  const key=batch()
  key.position.y=.47
  const lamp=new T.Mesh(new T.CylinderGeometry(.094,.094,.017,24),new T.MeshBasicMaterial())
  lamp.position.y=.421
  toy.add(lamp)
  const shade=new T.Mesh(new T.CircleGeometry(.24,24),new T.MeshBasicMaterial({
    color:0x230b40,transparent:true,opacity:.24,depthWrite:false
  }))
  shade.rotation.x=-Math.PI/2
  shade.position.y=.026
  toy.add(shade)
  function tick(t){
    key.rotation.y=.42+t*1.5+.12*Math.sin(t*10)
    lamp.material.color.setHex(t%1<.13||t%1>.23&&t%1<.36?0xffffff:0x4bffd1)
  }
  return {toy,tick}
}

export function createPartyFx(scene){
  const group=new T.Group(),dummy=new T.Object3D()
  group.name='Party tricks'
  group.visible=false
  scene.add(group)
  const {toy,tick}=windupToy()
  toy.visible=false
  group.add(toy)
  let timer=0
  const solid=new T.MeshBasicMaterial(),paperMat=new T.MeshBasicMaterial({side:T.DoubleSide})
  const translucent=opacity=>new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false})
  const pools=[]
  // One draw per shape, with a bounded ring buffer even during rapid fire.
  function pool(geometry,material,capacity){
    const mesh=new T.InstancedMesh(geometry,material,capacity)
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.visible=false
    const items=Array.from({length:capacity},()=>({
      origin:new T.Vector3(),v:new T.Vector3(),color:new T.Color(),age:0,life:0
    }))
    const bin={mesh,items,cursor:0}
    group.add(mesh)
    pools.push(bin)
    return bin
  }
  const paper=pool(new T.PlaneGeometry(1,1.95),paperMat,192)
  const stars=pool(star(),solid,86)
  const drops=pool(new T.IcosahedronGeometry(1),solid,144)
  const puffs=pool(new T.IcosahedronGeometry(1,1),translucent(.26),18)
  const waves=pool(new T.RingGeometry(.954,1,56),translucent(.66),10)
  waves.mesh.material.side=T.DoubleSide
  waves.mesh.material.forceSinglePass=true
  function emit(bin,origin,color,radius,life){
    const p=bin.items[bin.cursor]
    bin.cursor=(bin.cursor+1)%bin.items.length
    p.origin.copy(origin);p.color.setHex(color)
    p.radius=radius;p.life=life;p.age=0;p.phase=rand()*tau
    p.trail=false;p.gravity=9.8
    group.visible=true
    return p
  }
  const n=new T.Vector3(),tangent=new T.Vector3(),bitangent=new T.Vector3(),center=new T.Vector3()
  function burst(kind,position,normal){
    const bomb=kind==='bomb',wet=kind==='blaster',party=kind==='popper'
    if(bomb)toy.visible=false
    n.copy(!bomb&&normal?.lengthSq()?normal:up).normalize()
    tangent.crossVectors(n,Math.abs(n.z)<.9?front:up).normalize()
    bitangent.crossVectors(n,tangent)
    center.copy(position).addScaledVector(n,bomb?.08:.035)
    const palette=wet?water:party||bomb?sweets:gold
    for(let i=0;i<(bomb?2:1);i++){
      const p=emit(waves,center,wet?0x81ffff:i?0xff8cd1:0xffed95,bomb?4.45-i*.95:wet?.58:party?.86:.32,bomb?.58: .21)
      p.v.copy(n)
      if(i)p.age=-.095
    }
    if(bomb)center.y+=.19
    function scatter(bin,count,colors,size,life,speed,lift){
      for(let i=0;i<count;i++){
        const a=(i+rand())*tau/count,r=speed*(.27+.73*Math.sqrt(rand()))
        const p=emit(bin,center,pick(colors),size*(.56+.64*rand()),life*(.69+.31*rand()))
        p.v.copy(n).multiplyScalar(lift*(.23+.77*rand()))
          .addScaledVector(tangent,r*Math.sin(a)).addScaledVector(bitangent,r*Math.cos(a))
        if(bin===puffs)p.gravity=0
      }
    }
    if(bomb){
      scatter(puffs,15,[0xffd3dc,0xffeed5,0xdad1ff],.53,1.15,3,2.7)
      scatter(paper,146,sweets,.07,2.15,9,11)
      scatter(stars,37,gold,.148,1.52,9.4,9.8)
      scatter(drops,48,sweets,.052,.72,10,7)
    }else if(party){
      scatter(paper,36,sweets,.05,1.1,5.6,6.7)
      scatter(stars,17,gold,.102,.94,5.4,5)
    }else{
      scatter(drops,wet?32:14,palette,wet?.04:.022,wet?.64:.36,wet?3.4:3.8,wet?4:3)
      if(!wet)scatter(stars,4,gold,.075,.38,2.5,2.7)
    }
  }
  function trace(kind,start,end){
    const palette=kind==='blaster'?water:kind==='popper'?sweets:gold
    const size=kind==='blaster'?.026:.016
    const distance=start.distanceTo(end)
    const time=Math.min(.16,.065+distance*.004)
    const count=Math.min(21,5+Math.ceil(distance))
    for(let i=0;i<count;i++){
      const p=emit(drops,start,pick(palette),size*(.55+.45*i/count),time)
      p.trail=true;p.age=-.069*(1-i/count)
      p.v.subVectors(end,start).divideScalar(time)
    }
  }
  function draw(bin,p){
    const t=p.age,k=t/p.life,s=p.phase
    if(bin===waves){
      const r=p.radius*(1-(1-k)**3)
      dummy.position.copy(p.origin)
      dummy.quaternion.setFromUnitVectors(front,p.v)
      dummy.scale.setScalar(r)
      const fade=.68*Math.min(1,(1-k)*1.6)
      bin.mesh.material.opacity=Math.max(bin.mesh.material.opacity,fade)
    }else{
      // Exact linear-drag integration keeps arcs consistent at any frame rate.
      const drag=1.85,d=p.trail?t:(1-Math.exp(-drag*t))/drag
      dummy.position.copy(p.origin).addScaledVector(p.v,d)
      if(!p.trail)dummy.position.y-=p.gravity*(t-d)/drag
      const r=p.radius*Math.min(1,(1-k)*3.5)
      if(bin===drops){
        dummy.quaternion.setFromUnitVectors(front,tangent.copy(p.v).normalize())
        dummy.scale.set(r,r,r*(p.trail?3:1.85))
      }else if(bin===puffs){
        dummy.rotation.set(s,t,s+t)
        dummy.scale.setScalar(p.radius*Math.sqrt(k)*(1-k)*2.5)
      }else{
        const wind=t*11+s
        dummy.position.x+=.09*d*Math.cos(wind)
        dummy.position.z+=.09*d*Math.sin(wind)
        dummy.rotation.set(.68*Math.sin(wind),s+t*(bin===paper?10:3.2),s+t*6)
        dummy.scale.setScalar(r)
      }
    }
    bin.mesh.setColorAt(bin.mesh.count,p.color)
    dummy.updateMatrix()
    bin.mesh.setMatrixAt(bin.mesh.count++,dummy.matrix)
  }
  function update(dt){
    if(!group.visible)return
    if(toy.visible)tick(timer+=dt)
    waves.mesh.material.opacity=0
    let busy=toy.visible
    for(const bin of pools){
      const {items,mesh}=bin
      mesh.count=0
      for(const item of items){
        if(item.age>=item.life)continue
        item.age+=dt
        if(item.age>=item.life)continue
        busy=true
        if(item.age>=0)draw(bin,item)
      }
      mesh.visible=mesh.count>0
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    }
    group.visible=busy
  }
  function place(position){
    toy.position.copy(position)
    timer=0;tick(0)
    toy.visible=group.visible=true
  }
  function clear(){
    toy.visible=group.visible=false
    for(const {items,mesh} of pools){
      mesh.visible=false
      mesh.count=0
      for(const item of items)item.life=item.age=0
    }
  }
  return {burst,trace,place,clear,update}
}
