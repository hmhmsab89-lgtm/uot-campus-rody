import * as T from 'three'
import {localPaving} from './passageAppearance.js'
import fascia from './assets/fascia.jpg'
import blind from './assets/blind.jpg'
import drape from './assets/drape.jpg'
import open from './assets/open.jpg'
import stone from './assets/stone.jpg'
import emblem from './assets/emblem.jpg'

export function seeded(s=5437) {
  return () => ((s = Math.imul(s,1664525) + 1013904223 >>> 0) / 4294967296)
}

export function surface(w,h,paint) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
const rand=seeded()
function grain(g,w,h,amp) {
  const data=g.getImageData(0,0,w,h)
  for(let i=0;i<data.data.length;i+=4){
    const v=(rand()-0.5)*amp
    for(let j=0;j<3;j++) data.data[i+j]+=v
  }
  g.putImageData(data,0,0)
}
function clouds(g,w,h,amp) {
  for (let n=8;n<=256;n*=2) {
    const c=document.createElement('canvas')
    c.width=c.height=n
    const ctx=c.getContext('2d')
    ctx.fillStyle='#808080';ctx.fillRect(0,0,n,n)
    grain(ctx,n,n,220)
    g.save();g.globalAlpha=amp;g.globalCompositeOperation='overlay'
    g.drawImage(c,0,0,w,h);g.restore()
  }
}
function pavers(color, nx,ny,offset=0,gap=2,weather=.1) {
  return surface(1024,1024,(g,w,h)=>{
    const sx=w/nx, sy=h/ny
    g.fillStyle='#736454';g.fillRect(0,0,w,h)
    for(let j=0;j<ny;j++) for(let i=-1;i<nx;i++){
      let x=i*sx + (j%2 ? offset*sx:0),y=j*sy
      g.fillStyle=color;g.fillRect(x+gap,y+gap,sx-gap,sy-gap)
      g.fillStyle='rgba(49,33,21,'+(rand()*.117)+')'
      g.fillRect(x+gap,y+gap,sx-gap,sy-gap)
      g.fillStyle='rgba(255,251,229,.5)'
      g.fillRect(x+gap,y+gap,sx-gap,2)
      g.fillRect(x+gap,y+gap,2,sy-gap)
      g.fillStyle='rgba(34,29,24,.12)'
      g.fillRect(x,y+sy-2,sx,2)
      g.fillRect(x+sx-2,y,2,sy)
      for(let t=0;t<6;t++){
        g.fillStyle='rgba(62,56,45,'+(rand()*.24)+')'
        g.fillRect(x+rand()*sx,y+rand()*sy,1+rand()*4,1+rand()*2)
      }
    }
    clouds(g,w,h,weather);grain(g,w,h,38)
  })
}
// Worn, interlocking concrete bricks. Draw highlights along the bevels into
// the material, so normal and low quality use the same cheap ground shader.
function interlock(color){
  const map=surface(1024,1024,(g,w,h)=>{
    g.fillStyle='#887568';g.fillRect(0,0,w,h)
    for(let j=-1;j<17;j++)for(let i=-1;i<=10;i++){
      const x=i*w/10,y=j*64,u=w/10
      g.beginPath()
      const edge=[[0,0],[u*.29,0],[u*.32,6],[u*.68,6],[u*.71,0],[u,0]]
      for(const [a,b] of edge)g.lineTo(x+a,y+b)
      for(const [a,b] of edge.reverse())g.lineTo(x+a,y+64+b)
      g.closePath()
      g.fillStyle=color;g.fill()
      g.fillStyle='rgba(60,24,9,'+(rand()*.138)+')';g.fill()
      g.strokeStyle='#ffeed294';g.lineWidth=6;g.stroke()
      g.strokeStyle='#503f3684';g.lineWidth=2.5;g.stroke()
      for(let v=0;v<28;v++){
        g.fillStyle=rand()<.35?'#ffe4cc65':'#45372b50'
        g.fillRect(x+rand()*u,y+rand()*64,.63+rand()*2,.68+rand()*2)
      }
    }
    clouds(g,w,h,.205);grain(g,w,h,48)
  })
  return mapped(map,[2.24,2.24])
}
const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
export function mapped(map,scale,options={}) {
  const m=new T.MeshStandardMaterial({map,vertexColors:true,...options})
  m.userData.tile=scale
  return m
}
export function makeMaterials() {
  const m={}
  const loader=new T.TextureLoader()
  const seal=loader.load(emblem)
  seal.colorSpace=T.SRGBColorSpace
  m.emblem=new T.MeshBasicMaterial({map:seal})
  for (const [key,url] of Object.entries({fascia,blind,drape,open,stone})){
    const map=loader.load(url)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    if(key==='stone') map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    m[key]=mapped(map,key==='stone'?[1.49,1.08]:null)
  }
  m.cream=mapped(pavers('#f2e1c8',4,8,0,3,.16),[3.24,3.6])
  m.pink=interlock('#e2a49b')
  m.yellow=interlock('#f2d494')
  m.grey=mapped(pavers('#d4d6da',24,25,.5,2,.13),[3,3])
  m.tile=mapped(pavers('#ffefce',6,6,0,1,.065),[3.6,3.6],{roughness:.39})
  m.panel=mapped(pavers('#fdf9f2',4,6,0,1,.045),[4,3.6])
  m.cement=mapped(surface(512,512,(g,w,h)=>{
    g.fillStyle='#dfd1b9';g.fillRect(0,0,w,h)
    clouds(g,w,h,.25);grain(g,w,h,55)
  }),[1.6,1.6])
  m.grass=mapped(surface(1024,1024,(g,w,h)=>{
    g.fillStyle='#879f4c';g.fillRect(0,0,w,h);clouds(g,w,h,.16)
    for(let i=0;i<72;i++){
      let x=rand()*w,y=rand()*h,r=6+rand()*75
      const grad=g.createRadialGradient(x,y,0,x,y,r)
      grad.addColorStop(0,i%3===0?'#cdb98896':'#405a2d5f');grad.addColorStop(1,'#cdb98800')
      g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<12;i++){
      g.strokeStyle=['#f5eb9192','#1d34154f','#45662783','#b8c45598'][i%4]
      g.beginPath()
      for(let j=0;j<13500;j++){
        const x=rand()*w,y=rand()*h
        g.moveTo(x,y);g.lineTo(x+rand()*5-2.5,y-rand()*7)
      }
      g.stroke()
    }
    grain(g,w,h,33)
  }),[6,6])
  m.grass.map.wrapS=m.grass.map.wrapT=T.MirroredRepeatWrapping
  m.carpet=mapped(surface(512,512,(g,w,h)=>{
    g.fillStyle='#d30d3a';g.fillRect(0,0,w,h)
    clouds(g,w,h,.105);grain(g,w,h,37)
    for(let i=0;i<h;i+=3){g.fillStyle='#3807190b';g.fillRect(0,i,w,1)}
  }),[1.8,1.8])
  m.metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.25})
  m.lit=new T.MeshBasicMaterial({vertexColors:true})
  m.ao=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,map:surface(128,128,(g,w,h)=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#150c04be');grad.addColorStop(.62,'#160d0759');grad.addColorStop(1,'#150e0800')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
  })})
  m.shade=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,map:surface(32,128,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#190f069f');grad.addColorStop(.2,'#27160944');grad.addColorStop(1,'#24130900')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
  })})
  const warmPaving=interlock('#b99b86');localPaving(m.grey,warmPaving.map);warmPaving.dispose()
  return m
}

// Batch fixed scenery by material while keeping architectural UVs in metres.
const v=new T.Vector3(), normal=new T.Vector3(), color=new T.Color()
const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry(), pole=new T.CylinderGeometry(.5,.5,1,12)
const pipe=new T.CylinderGeometry(.5,.5,1,7)
export function kit(scene,materials) {
  const buffers=new Map()
  const basis=new T.Matrix4(), matrix=new T.Matrix4(), quat=new T.Quaternion()
  const point=new T.Vector3(),size=new T.Vector3(),up=new T.Vector3(0,1,0)
  function origin(x=0,z=0,angle=0){basis.makeRotationY(angle).setPosition(x,0,z)}
  function draw(geo,x,y,z,w,h,d,tint,m=plain,q=null){
    if(geo===pole&&w<.15)geo=pipe
    matrix.compose(point.set(x,y,z),q||quat.identity(),size.set(w,h,d)).premultiply(basis)
    const cx=matrix.elements[12],cz=matrix.elements[14]
    // Only split dense walls, railings and supports. Small details that
    // share a texture stay in a single batch to limit draw calls.
    const zone=m===plain||m===materials.metal||m===materials.cement?
      Math.floor((cz+6)/15)*64+Math.floor((cx+8)/17):0
    const key=m.id*4096+zone
    if(!buffers.has(key))buffers.set(key,{m,p:[],n:[],c:[],uv:[],i:[]})
    const out=buffers.get(key),{position,normal:n,uv}=geo.attributes
    const first=out.p.length/3
    color.set(tint)
    const tile=m.userData.tile
    for(let j=0;j<position.count;j++){
      v.fromBufferAttribute(position,j).applyMatrix4(matrix)
      normal.fromBufferAttribute(n,j).transformDirection(matrix)
      out.p.push(v.x,v.y,v.z);out.n.push(normal.x,normal.y,normal.z)
      let su=1,sv=1
      if(tile){
        su=(Math.abs(n.getX(j))>.9?d:w)/tile[0]
        sv=(Math.abs(n.getY(j))>.9?d:h)/tile[1]
      }
      out.uv.push(uv.getX(j)*su,uv.getY(j)*sv)
      let exposure=1
      if(!m.isMeshBasicMaterial&&geo!==plane){
        if(normal.y<-.52)exposure*=.77
        if(v.y<.68&&normal.y<.4)exposure*=.67+.33*Math.min(1,Math.max(0,v.y)/.68)
        if(v.z<.4&&v.x< -4.5)exposure*=.88
      }
      out.c.push(color.r*exposure,color.g*exposure,color.b*exposure)
    }
    for(const k of geo.index.array)out.i.push(first+k)
  }
  function box(x,y,z,w,h,d,c=0xffffff,m){draw(cube,x,y,z,w,h,d,c,m)}
  function cyl(x,y,z,r,h,c,m){draw(pole,x,y,z,2*r,h,2*r,c,m)}
  function beam(a,b,r,c,m,round=false){
    const dir=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)),l=dir.length()
    const center=a.map((e,i)=>(e+b[i])*.5)
    draw(round?pole:cube,...center,r,l,r,c,m,quat.setFromUnitVectors(up,dir.normalize()))
  }
  function face(x,y,z,w,h,m,c=0xffffff,angle=0) {
    draw(plane,x,y,z,w,h,1,c,m,quat.setFromAxisAngle(up,angle))
  }
  function flat(x,z,w,d,m,y=0,c=0xffffff) {
    draw(plane,x,y,z,w,d,1,c,m,quat.setFromAxisAngle(v.set(1,0,0),-Math.PI/2))
  }
  function done(){
    for (const b of buffers.values()) {
      const m=b.m
      const g=new T.BufferGeometry()
      for(const [name,array] of Object.entries({position:b.p,normal:b.n,color:b.c,uv:b.uv})){
        g.setAttribute(name,new T.Float32BufferAttribute(array,name==='uv'?2:3))
      }
      g.setIndex(b.i)
      const mesh=new T.Mesh(g,m)
      mesh.matrixAutoUpdate=false
      if(scene.isScene)mesh.matrixWorldAutoUpdate=false
      mesh.castShadow=!m.transparent && !m.isMeshBasicMaterial
      mesh.receiveShadow=true
      scene.add(mesh)
    }
    buffers.clear()
  }
  function shadow(x,z,w,d,y=.04){flat(x,z,w,d,materials.ao,y)}
  return {box,face,flat,beam,cyl,origin,done,shadow}
}
