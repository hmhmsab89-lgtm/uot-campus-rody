import * as T from 'three'
import {kit,seeded,surface,mapped} from './kit.js'
import {levels,labels,rise,stairs} from './floors.js'
import {createPeople} from './people.js'
import {createGuide} from './route.js'
import {createPlant} from './pot.js'
import {populateClass} from './classmates.js'
import {furnishRoom,lessonBoard,furnishLounge,createLoungeDoor} from './classrooms.js'
import {LOUNGE_ID} from '../multiplayer/lounge-rules.mjs'
import {furnishOffice} from './offices.js'

const wall=0xfff7ed, trim=0x292529, brass=0xd2ad66, steel=0x38393c
const plate=(text,sub,color='#123644')=>new T.MeshBasicMaterial({map:surface(768,180,(g,w,h)=>{
  g.fillStyle=color;g.fillRect(0,0,w,h)
  g.fillStyle='#f5c067';g.fillRect(w-14,0,14,h)
  g.textAlign='center'
  if(sub){
    g.font='bold 41px "Barlow Condensed",Arial';g.fillText(sub,w*.49,153,w-70)
  }
  g.fillStyle='white';g.font='bold 72px Vazirmatn,Arial';g.fillText(text,w*.49,sub?90:116,w-68)
})})
function textures(m){
  const rng=seeded(189)
  const wood=mapped(surface(512,512,(g,w,h)=>{
    g.fillStyle='#dfbc93';g.fillRect(0,0,w,h)
    for(let i=0;i<750;i++){
      const x=rng()*w
      g.strokeStyle=rng()<.5?'#52281b14':'#ffe9cf40'
      g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+16*rng()-8,h*.5,x,h)
      g.lineWidth=.5+1.8*rng();g.stroke()
    }
    for(let i=0;i<w;i+=128){g.fillStyle='#80503058';g.fillRect(i,0,1,h)}
  }),[1.26,2.6])
  const terrazzo=mapped(surface(768,768,(g,w,h)=>{
    g.fillStyle='#ded6cd';g.fillRect(0,0,w,h)
    const chips=['#8a827c','#877c6e','#524949','#fdf8f2','#eee5d7','#f5eeee','#b2ada3']
    for(let j=0;j<32000;j++){
      g.fillStyle=chips[Math.floor(rng()*chips.length)];g.globalAlpha=.15+rng()*.64
      g.fillRect(rng()*w,rng()*h,.9+rng()*3,.9+rng()*3)
    }
    g.globalAlpha=1;g.fillStyle='#6f645d60'
    for(let x=0;x<w;x+=256){g.fillRect(x,0,1,h);g.fillRect(0,x,w,1)}
  }),[2.4,2.4],{roughness:.51})
  const marble=mapped(surface(768,768,(g,w,h)=>{
    g.fillStyle='#efeae3';g.fillRect(0,0,w,h)
    for(let i=0;i<180;i++){
      let x=rng()*w,y=rng()*h
      g.strokeStyle='#8078780b';g.lineWidth=i%5?1:6;g.beginPath()
      for(let n=0;n<34;n++){
        g.lineTo(x,y);x+=rng()*12-1;y+=rng()*12-2
      }
      g.stroke()
    }
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      g.strokeStyle='#87776a64';g.lineWidth=1
      g.strokeRect(256*i,256*j,256,256)
    }
  }),[2.5,2.5],{roughness:.41})
  function light(color){
    return new T.MeshBasicMaterial({map:surface(256,256,(g,w,h)=>{
      const grad=g.createRadialGradient(128,128,0,128,128,128)
      for(const [i,a] of [[0,'ff'],[.39,'bf'],[.55,'4c'],[.8,'13'],[1,'00']])grad.addColorStop(i,color+a)
      g.fillStyle=grad;g.fillRect(0,0,w,h)
    }),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  }
  return {...m,wood,terrazzo,marble,plant:createPlant(),halo:light('#ffb044'),pool:light('#fff3d7')}
}

function hallway(group,m,f,solid,view){
  const k=kit(group,m)
  const {box,flat,face,cyl,beam,shadow}=k
  const line=(x,z,w,d,tint=wall)=>{
    box(x,1.7,z,w,3.4,d,tint);solid(x,z,w,d)
    box(x,.077,z,w+.025,.154,d+.025,trim)
  }
  const bench=(x,z,s=1)=>{
    box(x,.36,z,2.2,.08,.13,0x686768,m.metal)
    for(const u of [-.82,.82]){
      box(x+u,.21,z,.08,.4,.15,0x878786,m.metal)
      box(x+u,.043,z,.085,.05,.56,0x6b6c6c,m.metal)
    }
    for(const t of [-1,0,1]){
      const a=x+t*.66
      box(a,.459,z,.61,.055,.496,0xc3c8c5,m.metal)
      box(a,.687,z-.24*s,.61,.484,.045,0xc3c8c5,m.metal)
      for(let r=0;r<8;r++)box(a,.59+r*.035,z-.216*s,.52,.007,.009,0x879092,m.metal)
      for(const b of [-.31,.31]){
        box(a+b,.66,z-.035*s,.032,.048,.425,0x737574,m.metal)
        box(a+b,.543,z+.157*s,.032,.21,.035,0x737574,m.metal)
      }
    }
    shadow(x,z,3.42,1.35,.008);solid(x,z,2.22,.67)
  }
  function plant(x,z){
    const p=m.plant.clone()
    p.position.set(x,0,z);p.rotation.y=x*7;group.add(p)
    solid(x,z,.5,.5);shadow(x,z,1.45,1.45,.013)
  }
  // Single continuous circulation space with an opening for the stair flights.
  for(const [x,z,w,d] of [[0,-4.75,40,5],[0,.325,5.35,5.15]]){
    box(x,-.085,z,w,.17,d,0xffffff,f?m.terrazzo:m.marble)
    box(x,3.54,z,w,.28,d,0xfff8f0)
  }
  for(const x of [-20,20])line(x,-4.75,.24,5)
  for(const [a,b] of [[-20,-8],[-3.6,-2.65],[2.65,20]])line((a+b)*.5,-2.25,b-a,.24)
  for(const sign of [-1,1])line(sign*2.65,.325,.22,5.16)
  if(!f){
    box(0,2.96,2.8,5.3,.98,.24,wall)
    face(0,1.35,2.92,5.38,2.8,view,0xffffff,Math.PI)
    for(const x of [-2.53,-1.4,1.4,2.53])box(x,1.24,2.72,.089,2.48,.087,trim)
    face(0,2.85,2.64,1.46,.34,plate('خروج','EXIT','#116658'),0xffffff,Math.PI)
    flat(0,1.4,4.85,3.2,m.pool,.003,0x505060)
  }else{
    line(0,2.88,5.3,.24)
    box(0,1.96,2.72,4,.016,.014,brass)
    face(0,2.25,2.68,3.6,.84,plate('الطابق '+labels[f],'COMPUTER SCIENCE   /   0'+f),0xffffff,Math.PI)
    bench(0,2.32,-1);plant(1.93,2.07);plant(-1.93,2.07)
  }
  // Recessed strips and black square downlights in the entrance video.
  for(const z of [-6.9,-5.52,-3.98,-2.6]){
    box(0,3.27,z,39.9,.26,.59,0xf5f1ed)
    for(const side of [-1,1])box(0,3.35,z+side*.306,39.88,.033,.039,0xffdfaa,m.lit)
    for(let x=-18;x<=18;x+=3){
      for(const off of [-.2,.2]){
        box(x+off,3.13,z,.205,.02,.205,0x2e2723)
        cyl(x+off,3.114,z,.071,.016,0xfffee5,m.lit)
      }
      if(z===-5.52||z===-3.98)flat(x,z,2,2.7,m.pool,.004,0x121416)
    }
  }
  for(let z=-1.4;z<=2.4;z+=1.8)box(0,3.33,z,1.28,.08,.22,0xfffef0,m.lit)
  for(const x of [-19.8,19.8])face(x,1.98,-4.75,2.7,.63,plate('الطابق '+labels[f],f?'FLOOR   0'+f:'GROUND  FLOOR'),0xffffff,-Math.sign(x)*Math.PI/2)
  for(const x of [-17,-11,6,12,17])bench(x,-2.83,-1)
  for(const x of [-19.25,19.25,3.32])plant(x,-3.02)
  // Timber wall panelling, metal seating and a backlit circular emblem.
  for(const x of [0,-10,10]){
    box(x,.665,-7.098,6.5,1.04,.051,0x946e54,m.wood)
    box(x,1.205,-7.066,6.51,.045,.056,0x583e31)
    bench(x,-6.61)
  }
  const seal=new T.Mesh(new T.CircleGeometry(.605,64),m.emblem)
  seal.position.set(0,2.113,-6.991);group.add(seal)
  face(0,2.11,-7.046,2.42,2.42,m.halo)
  for(const x of [-1,1]){
    plant(x*1.9,-6.67)
    const r=levels[f][x<0?1:2]
    face(x*2.32,2.08,-7.038,2.1,.49,plate(r.name,x<0?'<   '+r.id:r.id+'   >'))
  }
  for(const x of [-10,10]){
    face(x,2.1,-7.05,3,.7,plate('كلية علوم الحاسوب','COLLEGE  OF  COMPUTER  SCIENCE','#285053'))
  }
  // Break floor-edge occlusion at the doors and at the stair opening.
  for(const [x,w] of [[-14,11.9],[11.25,17.25]]){
    k.origin(x,-2.67,Math.PI);flat(0,0,w,.62,m.shade,.006);k.origin()
  }
  for(const [x,w] of [[-18,3.9],[-10,7.95],[0,7.95],[10,7.95],[18,3.9]]){
    flat(x,-6.8,w,.65,m.shade,.007)
    face(x,2.944,-7.118,w,.89,m.shade,0x757575)
  }
  // Each door is a true opening. Both leaves are folded into the room.
  for(const r of levels[f]){
    const x=r.x
    for(const s of [-1,1]){
      line(x+s*3,-7.25,4,.24)
      box(x+s*.995,1.21,-7.25,.125,2.42,.31,0x80513a,m.wood)
      if(r.id!==LOUNGE_ID){box(x+s*.947,1.18,-7.885,.065,2.35,1.03,0xa06942,m.wood);box(x+s*.88,1.11,-8.22,.09,.054,.22,brass,m.metal)}
      solid(x+s*.947,-7.88,.077,1.04)
    }
    box(x,2.88,-7.25,2,1.04,.24,wall)
    box(x,2.395,-7.25,2.12,.105,.31,0x774731)
    box(x,2.79,-7.109,2.38,.55,.06,0x806549)
    face(x,2.79,-7.071,2.34,.527,plate(r.name,r.id,r.office?'#11544f':'#143552'))
    flat(x,-7.24,1.92,.35,m.terrazzo,.009,0x484949)
  }
  k.done()
  const people=createPeople(group)
  for(const [x,z,rot,style] of [[9,-3.45,1.18,1],[9.99,-3.29,-1.67,2],[-12.14,-5.64,.82,3],[-11.51,-5.21,-2.09,4]]){
    people.stand(x,z,rot,(style+f)%6)
    k.shadow(x,z,1.16,.8,.007)
  }
  k.done()
  return people.update
}

function stairwell(group,m,f,solid){
  const k=kit(group,m),{box,beam,face}=k
  const last=f===levels.length-1
  const rail=(x1,y1,z1,x2,y2,z2)=>{
    beam([x1,y1+.94,z1],[x2,y2+.94,z2],.086,0x845033)
    beam([x1,y1+.85,z1],[x2,y2+.85,z2],.039,steel,m.metal)
    const count=Math.ceil(Math.hypot(x2-x1,z2-z1)/.21)
    for(let j=0;j<=count;j++){
      const t=j/count
      box(x1+(x2-x1)*t,y1+(y2-y1)*t+.44,z1+(z2-z1)*t,.037,.884,.037,steel,m.metal)
    }
  }
  for(const x of [-8,-3.6]){
    box(x,rise/2,.55,.24,rise,5.6,wall);solid(x,.55,.24,5.6)
  }
  box(-5.8,rise/2,3.35,4.4,rise,.24,wall);solid(-5.8,3.35,4.4,.24)
  solid(-5.8,-.44,.21,3.72)
  if(!f||last){
    const x=last?stairs.up:stairs.down
    solid(x,-2.21,2.2,.12)
    rail(x-1.08,0,-2.22,x+1.08,0,-2.22)
    if(last)box(-5.8,3.51,.55,4.4,.22,5.6,wall)
    else box(x,-.06,.55,2.2,.12,5.55,0xffffff,m.terrazzo)
  }
  if(!last){
    box(-5.8,rise/2-.09,2.35,4.38,.18,2,0xffffff,m.terrazzo)
    for(const s of [-1,1]){
      const x=-5.8+s*1.08
      for(let j=0;j<12;j++){
        const h=(s===-1?j+1:24-j)*rise/24
        const z=stairs.base+.15+j*.3
        box(x,h-.11,z,2.14,.22,.301,0xffffff,m.terrazzo)
        box(x,h-.023,z+.135*s,2.14,.045,.04,0x544235)
      }
      const y=s===-1?.083:rise-.08
      for(const delta of [-1,1])rail(x+delta*.998,y,-2.24,x+delta*.998,rise/2+.06,1.35)
      beam([x,y-.21,-2.25],[x,rise/2-.23,1.35],.2,0xbfb1a3)
    }
    box(-5.8,3.68,3.19,1.53,.124,.09,0xdcfaff,m.lit)
    face(-5.8,2.99,3.198,1.86,.433,plate('الطابق '+labels[f+1],'0'+(f+1)+'    /    UP'),0xffffff,Math.PI)
  }
  for(const [x,sign] of [[stairs.up,1],[stairs.down,-1]]){
    if(f+sign<0||f+sign>=levels.length)continue
    box(x,2.81,-2.28,1.995,.476,.09,steel)
    for(const dx of [-.74,.74])box(x+dx,3.21,-2.28,.02,.36,.02,steel)
    face(x,2.81,-2.34,1.95,.447,plate((sign>0?'صعود':'نزول')+' · '+labels[f+sign],sign>0?'UP':'DOWN'),0xffffff,Math.PI)
  }
  k.done()
}

function shell(m){
  const room=new T.Group()
  const {box,flat,done}=kit(room,m)
  box(0,-.08,0,10,.16,10,0xffffff,m.terrazzo)
  box(0,3.55,0,10,.3,10,0xfbfbfa)
  box(0,1.7,-5,10,3.4,.24,wall)
  box(0,.075,-4.874,10,.15,.02,trim)
  for(const s of [-1,1]){
    box(5*s,1.7,0,.24,3.4,10,wall)
    box(4.874*s,.075,0,.02,.15,10,trim)
  }
  flat(0,-4.6,9.8,.65,m.shade,.001)
  done();return room
}

// One geometry template per classroom type. Only the current corridor, nearby
// doorways and the adjacent stair landing participate in rendering.
export function createInterior(materials,view){
  const m=textures(materials),scene=new T.Scene()
  scene.background=new T.Color(0xdeddd5)
  const ambient=new T.HemisphereLight(0xfffbf6,0xfff0e3,2.24)
  const key=new T.DirectionalLight(0xe2f4ff,1.1)
  key.position.set(-6,7,3);scene.add(ambient,key)
  const fill=new T.DirectionalLight(0xffead1,.62)
  fill.position.set(4,1,-3);scene.add(fill)
  const template=shell(m), furniture=new Map(), store=new Map();let loungeDoorOpen=true,loungeDoor=null,lastTime=0
  function floor(index){
    if(store.has(index))return store.get(index)
    const root=new T.Group(),hall=new T.Group(),steps=new T.Group()
    root.position.y=index*rise;root.add(hall,steps);scene.add(root)
    const obstacles=[]
    const solid=(x,z,w,d)=>obstacles.push({x,z,w,d})
    const update=hallway(hall,m,index,solid,view)
    stairwell(steps,m,index,solid)
    const units=levels[index].map(r=>{
      const unit=template.clone()
      unit.position.set(r.x,0,r.z);root.add(unit)
      for(const [x,z,w,d] of [[5,0,.24,10],[-5,0,.24,10],[0,-5,10,.24]])solid(x+r.x,z+r.z,w,d)
      const place=(x,z,w,d)=>solid(x+r.x,z+r.z,w,d)
      if(r.office)return {unit,r,animate:furnishOffice(unit,m,place,r.type)}
      if(r.id===LOUNGE_ID){
        const seat=furnishLounge(unit,m,place),board=lessonBoard(unit,m,r)
        loungeDoor=createLoungeDoor(unit,m);loungeDoor.setOpen(loungeDoorOpen)
        return {unit,r,seat,board,animate:null}
      }
      if(!furniture.has(r.type)){
        const model=new T.Group(),boxes=[]
        const seat=furnishRoom(model,m,(...a)=>boxes.push(a),r.type)
        furniture.set(r.type,{model,boxes,seat})
      }
      const {model,boxes,seat}=furniture.get(r.type)
      unit.add(model.clone())
      const board=lessonBoard(unit,m,r)
      for(const args of boxes)place(...args)
      return {unit,r,seat,board,animate:populateClass(unit,r)}
    })
    // A landing crossover changes floors. Never route through that seam
    // when computing a path on one storey.
    const paths=[...obstacles,{x:stairs.center,z:2.47,w:.16,d:2.3}]
    const data={root,hall,steps,units,update,obstacles,guide:createGuide(paths,[-20,-17.25,20,3.35],.16)}
    store.set(index,data)
    return data
  }
  function update(index,p,time){
    const dt=Math.max(0,Math.min(.10,time-lastTime));lastTime=time;loungeDoor?.update(dt)
    const onSteps=p.x< -3.34&&p.x> -8.26&&p.z> -2.55
    const stairVisible=p.z> -7.75&&p.x<1
    floor(index)
    if(stairVisible){
      if(index>0)floor(index-1)
      if(index+1<levels.length)floor(index+1)
    }
    for(const [f,d] of store){
      const here=index===f
      d.root.visible=here||stairVisible&&Math.abs(f-index)===1
      if(!d.root.visible)continue
      d.hall.visible=here||onSteps
      if(here&&p.z> -7.9)d.update(time)
      for(const {unit,r,animate} of d.units){
        // From inside a room the other three interiors are fully occluded.
        unit.visible=here?(p.z> -7.46||Math.abs(p.x-r.x)<5):onSteps&&Math.abs(p.x-r.x)<8
        if(unit.visible&&animate&&Math.abs(p.x-r.x)<6)animate(time)
      }
    }
  }
  return {scene,floor,update,setLoungeDoor(open){loungeDoorOpen=!!open;loungeDoor?.setOpen(loungeDoorOpen)},setNight(n){
    ambient.intensity=2.24+.18*n;key.intensity=1.1+.1*n;fill.intensity=.62+1.25*n
  }}
}
