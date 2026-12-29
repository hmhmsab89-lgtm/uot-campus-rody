import * as T from 'three'
import {createPartyFx} from './partyFx.js'
import {createHandProps} from './handProps.js'
import {createDucks} from './ducks.js'

// World effects are built on first use. Keep them separate from the camera
// and from the scenery that can stop a shot.
export function createPrankGame({scene,camera,player,sound,notice,obstacles,groundAt,changed,onOut}){
  const props=createHandProps(camera),fxGroup=new T.Group()
  const cast=new T.Raycaster(),start=new T.Vector3(),end=new T.Vector3()
  const normal=new T.Vector3(),matrix=new T.Matrix3()
  const ducks=createDucks(scene)
  let fx,equipped=null,placed=null,cooldown=0,finish=0,reason='',flash=0
  const star=document.getElementById('hitStar')
  function clear(){
    fx?.clear()
    placed=null;cooldown=finish=flash=0
    star.hidden=true
    props.equip(equipped)
    changed()
  }
  function equip(item){
    equipped=item
    if(item&&!fx)fx=createPartyFx(fxGroup)
    props.equip(placed&&item==='bomb'?null:item)
    changed()
  }
  function aim(){
    camera.getWorldDirection(cast.ray.direction)
    cast.ray.origin.copy(camera.position)
    cast.far=23;cast.near=.17
    const hits=[]
    // Traverse visible meshes only. Do not hit the equipment, effects,
    // crowds or distant scenery hidden by the floor streaming system.
    function visit(node){
      if(!node.visible||node===fxGroup||node===camera||node.userData.ducks||node.isSkinnedMesh)return
      if(node.isMesh&&!node.isInstancedMesh&&!(node.material.transparent&&node.material.opacity<.4)){
        node.raycast(cast,hits)
      }
      for(const child of node.children)visit(child)
    }
    visit(camera.parent)
    let hit
    for(const h of hits)if(!hit||h.distance<hit.distance)hit=h
    const duck=ducks.hit(cast.ray,hit?.distance??cast.far,equipped==='popper'?.17:.04)
    if(duck)end.copy(duck)
    else if(hit)end.copy(hit.point)
    else cast.ray.at(16,end)
    if(hit?.face&&!duck){
      normal.copy(hit.face.normal).applyNormalMatrix(matrix.getNormalMatrix(hit.object.matrixWorld))
      if(normal.dot(cast.ray.direction)>0)normal.negate()
    }else normal.copy(cast.ray.direction).negate()
    start.set(.134,-.126,-.455).applyMatrix4(camera.matrixWorld)
    fx.trace(equipped,start,end)
    fx.burst(equipped,end,normal)
    if(duck)score()
  }
  function score(){
    star.hidden=false;flash=.25
    sound.effect('duck')
    notice(ducks.count===ducks.total?'مبروك! خرّجت البطّات الخمسة بامتياز':'نجحت بطّة!   '+ducks.count+' من '+ducks.total)
    changed()
  }
  function drop(){
    if(player.jump>.02)return notice('انزل للأرض أول شي')
    const list=obstacles()
    // Stop at the first wall or piece of furniture along the ground.
    for(let i=1;i<=25;i++){
      const x=player.x+Math.sin(player.yaw)*i*.1,z=player.z-Math.cos(player.yaw)*i*.1
      if(list.some(o=>Math.abs(x-o.x)<o.w*.5+.235&&Math.abs(z-o.z)<o.d*.5+.235))break
      if(i>=7)placed=new T.Vector3(x,groundAt({x,z})+.02,z)
    }
    if(!placed)return notice('ماكو مجال هنا، جرّب مكان مفتوح')
    fx.place(placed);props.equip(null);cooldown=.34;changed()
    notice('حطّيتها! ابتعد واضغط مرّة ثانية للتفجير')
  }
  function explode(){
    const at=placed
    placed=null;props.equip('bomb');changed()
    fx.burst('bomb',at);sound.effect('bomb')
    const popped=ducks.splash(at,4.45)
    for(const p of popped)fx.burst('popper',p)
    if(popped.length)score()
    if(Math.hypot(player.x-at.x,player.z-at.z,groundAt(player)-at.y)<2.86){
      finish=.48;reason='bomb'
    }else if(!popped.length)notice('طاخ! هسّه منو يلمّ القصاصات؟')
  }
  function rebound(){
    if(equipped!=='pistol'||finish)return
    props.fire();sound.effect('popper')
    end.set(0,0,-1.8).applyMatrix4(camera.matrixWorld)
    camera.getWorldDirection(normal).negate()
    fx.burst('popper',end,normal)
    finish=.42;reason='pistol'
  }
  function fire(){
    if(!equipped||cooldown>0||finish||!camera.parent)return
    if(equipped==='bomb'){
      if(!placed)return drop()
      cooldown=.8;explode();return
    }
    cooldown=equipped==='blaster'?.15:.26
    props.fire();sound.effect(equipped)
    aim()
  }
  function update(dt,time,world){
    if(!fx)return
    if(fxGroup.parent!==world)world.add(fxGroup)
    if(flash>0&&(flash-=dt)<=0)star.hidden=true
    cooldown=Math.max(0,cooldown-dt)
    props.update(dt,player.sway)
    fx.update(dt)
    ducks.update(time,world===scene&&!!equipped)
    if(finish>0&&(finish-=dt)<=0){finish=0;onOut(reason)}
  }
  return {update,equip,fire,rebound,clear,ducks,
    get held(){return equipped},get armed(){return !!placed},get ending(){return finish>0}}
}
