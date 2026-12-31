import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Positions are the targets' centres. Yaw defaults face nearby footpaths.
const perches=[
  [11.67,2.13,18,-2.1],
  [8.55,1.43,24.74,.2],
  [11,1.33,39,Math.PI],
  [12.85,1.56,62.6,2.34],
  [20.14,1.42,21.6,1.22]
]

function graduate(){
  const shapes=[],ink=0x101429,gold=0xffad0a,lemon=0xffdc0e
  function paint(g,tint,x,y,z){
    const n=g.attributes.position.count,c=new T.Color(tint)
    const colors=new T.Float32BufferAttribute(new Float32Array(3*n),3)
    for(let i=0;i<n;i++)colors.setXYZ(i,c.r,c.g,c.b)
    g.setAttribute('color',colors)
    g.deleteAttribute('uv')
    shapes.push(g.translate(x,y,z))
  }
  function oval(x,y,z,w,h,d,color,tilt=0,segments=8){
    paint(new T.SphereGeometry(1,segments,segments/2+1).scale(w,h,d).rotateX(tilt),color,x,y,z)
  }
  // Upturned tail, folded wings and a two-tone smiling bill.
  oval(0,-.057,-.032,.234,.19,.292,0xffc60c,0,16)
  oval(0,-.01,-.251,.113,.073,.136,gold,.71)
  oval(0,.122,.093,.201,.193,.192,lemon,0,16)
  for(const s of [-1,1]){
    oval(.197*s,-.05,-.068,.079,.1,.182,gold,.28,12)
    oval(.237*s,-.028,-.057,.058,.061,.126,lemon,.28,12)
    oval(.096*s,.146,.254,.033,.043,.025,ink)
    oval(.096*s-.008,.162,.274,.011,.014,.009,0xffffff)
    oval(.14*s,.098,.221,.033,.017,.018,0xff7757)
  }
  oval(0,.041,.29,.087,.027,.071,0xe95109,.26)
  oval(0,.061,.295,.097,.021,.077,0x8d2816,.12)
  oval(0,.088,.303,.117,.034,.089,0xff8210,-.09,12)
  // Mortarboard and a gold cord falling over its side.
  paint(new T.CylinderGeometry(.164,.152,.094,14),ink,0,.294,.084)
  paint(new T.BoxGeometry(.365,.033,.365).rotateY(.58),0x161b2b,0,.35,.084)
  oval(0,.372,.084,.029,.018,.029,gold)
  paint(new T.CylinderGeometry(.009,.009,.244,6).rotateZ(Math.PI/2).rotateY(-.2),
    gold,.12,.374,.108)
  paint(new T.CylinderGeometry(.009,.009,.121,6),gold,.24,.318,.133)
  oval(.24,.259,.133,.025,.025,.025,0xffca23)
  paint(new T.CylinderGeometry(.014,.036,.095,8),gold,.24,.202,.133)
  return mergeGeometries(shapes)
}

export function createDucks(scene,{painting=false}={}){
  const birds=perches.map(([x,y,z,yaw])=>({p:new T.Vector3(x,y,z),y,yaw,popped:false,painted:false}))
  const mesh=new T.InstancedMesh(graduate(),new T.MeshLambertMaterial({vertexColors:true}),birds.length)
  mesh.userData.ducks=true
  mesh.name='Graduation day · rubber ducks'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  const pose=new T.Object3D(),delta=new T.Vector3()
  let count=0,clock=0,shown=false,viewer=null
  function refresh(){
    mesh.visible=shown&&(painting||count<birds.length)
    if(!mesh.visible)return
    mesh.count=0
    for(let i=0;i<birds.length;i++){
      const b=birds[i]
      if(b.popped)continue
      const phase=clock*2.44+i*1.78
      b.p.y=b.y+Math.sin(phase)*.049
      const yaw=viewer?Math.atan2(viewer.position.x-b.p.x,viewer.position.z-b.p.z):b.yaw
      pose.position.copy(b.p)
      pose.rotation.set(.04*Math.sin(phase),yaw+.22*Math.sin(phase*.61),.11*Math.cos(phase),'YXZ')
      pose.updateMatrix()
      if(painting)mesh.setColorAt(mesh.count,new T.Color(b.painted?0x77dfec:0xffffff))
      mesh.setMatrixAt(mesh.count++,pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
    if(painting&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  function update(time,visible){
    if(visible&&!shown)viewer=scene.children.find(child=>child.isPerspectiveCamera)
    clock=time;shown=visible
    refresh()
  }
  function pop(b){
    b.popped=true
    count++
    return b.p.clone()
  }
  function hit(ray,maxDistance=Infinity,radius=0){
    if(painting||!mesh.visible)return null
    let closest=null,nearest=maxDistance
    for(const b of birds){
      if(b.popped)continue
      const along=delta.subVectors(b.p,ray.origin).dot(ray.direction)
      if(along<0||along>nearest)continue
      if(delta.lengthSq()-along*along>(.45+radius)**2)continue
      closest=b;nearest=along
    }
    if(!closest)return null
    const at=pop(closest)
    refresh()
    return at
  }
  function splash(position,radius){
    const popped=[]
    if(!painting&&mesh.visible)for(const b of birds){
      if(!b.popped&&b.p.distanceToSquared(position)<=radius*radius)popped.push(pop(b))
    }
    if(popped.length)refresh()
    return popped
  }
  function reset(){
    for(const b of birds){b.popped=false;b.painted=false}
    count=0
    refresh()
  }
  // Online coloring is a proximity-only collectible interaction. No aim, projectile,
  // character collision, or damage; the colored ducks stay visible.
  function canPaint(player){
    if(!painting||!shown)return false
    return birds.some(b=>!b.painted&&Math.hypot(b.p.x-player.x,b.p.z-player.z)<=2.8)
  }
  function paintNearby(player){
    if(!canPaint(player))return false
    const candidates=birds.filter(b=>!b.painted).sort((a,b)=>Math.hypot(a.p.x-player.x,a.p.z-player.z)-Math.hypot(b.p.x-player.x,b.p.z-player.z))
    candidates[0].painted=true;count++;refresh();return true
  }
  return {update,hit,splash,reset,canPaint,paintNearby,get count(){return count},get total(){return birds.length}}
}
