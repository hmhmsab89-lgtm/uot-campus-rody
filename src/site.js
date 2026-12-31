import * as T from 'three'
import {kit,surface,mapped,seeded} from './kit.js'
import {createBotany} from './botany.js'
import {createPeople} from './people.js'
import {createSecretPeople} from './secretPeople.js'
import {secrets} from './secrets.js'
import {buildGate} from './gate.js'
import {gate,sideGate,technician} from './layout.js'
import {cafeteria} from './cafeteria.js'
import {createTechnician} from './technician.js'
import {createVisitors,styles} from './visitors.js'
import {approachRoad} from './approachRoad.js'
import {fountain} from './fountain.js'
import {applyPassageTints} from './passageAppearance.js'

export function site(scene,solid,m){
  const b=kit(scene,m), {box,face,flat,beam,cyl,shadow}=b
  const plants=createBotany(scene)
  const metal=0x889883, buff=0xe8e2d3, r=seeded(1197)
  const hedge=(x,z,w,d,h)=>{
    plants.hedge(x,z,w,d,h);solid(x,z,w*.925,d*.925)
  }
  const tree=(x,z,h,w)=>{
    plants.tree(x,z,h,w);solid(x,z,h*.052,h*.052)
  }
  const palm=(x,z,h)=>{
    plants.palm(x,z,h);solid(x,z,.65,.65)
  }
  flat(-38,0,124,280,m.cement,-.032,0xd8d3cb)
  flat(9.625,37.75,28.75,63.5,m.pink,0)
  flat(9.625,3.7,28.75,7.4,m.grey,.003)
  flat(-1,4.63,19,5.89,m.grey,.012)
  flat(0,6.1,5.4,3.66,m.grey,.016)
  for(const x of [-1.96,1.96])flat(x,25,1.03,36,m.yellow,.008)
  for(let z of [7.34,10.34,25.35,28.65])flat(13.3,z,21.3,.4,m.yellow,.009)
  for(let z=13.9;z<43;z+=7.05)flat(-.81,z,7.64,.045,m.cement,.016,0x645b54)
  hedge(-4.76,5.438,4.38,1.98,.93)
  hedge(5.289,5.31,5.43,1.39,.963)
  hedge(14.655,5.35,11.95,1.36,.978)
  palm(11.83,2.76,10.15)
  palm(19.92,36.1,9.65)
  palm(-2.94,40,8.35)
  tree(22,5.14,16.8,3.55)
  tree(22.39,16,15,3.19)
  tree(16.71,28.98,9.1,3.31)
  tree(8.45,29.12,9.8,3.92)
  tree(-2,31.2,8.54,3.66)
  tree(-2.23,35.5,7.9,3.2)
  tree(-10,5.2,7.4,2.8)
  tree(-2.7,42.25,7.7,3.26)
  tree(22.95,-10.36,12.62,3.15)
  palm(22.97,-15.42,10.75)
  // Actual service access runs past the tree and around the outside
  // corner of the college, along the inside of the street fence.
  flat(21.59,-11.51,4.55,23.12,m.grey,.008,0xd1c6b4)
  for(const step of [19.85,23.22]){
    flat(step,-11.52,.31,23.05,m.cement,.012,0x9a9281)
    for(let j=0;j<16;j++)flat(step,-.7-1.44*j,.33,.027,m.cement,.014,0x736b61)
  }
  for(const z of [-3.6,-11.64,-17.7]){
    flat(23.11,z,.45,.61,m.metal,.019,0x444740)
    for(let j=0;j<9;j++)box(23.11,.027,z+(j-4)*.063,.445,.013,.022,0x8a8a80,m.metal)
  }
  box(21.54,1.47,-22.96,4.9,2.94,.21,0xc9b29a,m.cream)
  box(21.54,2.978,-22.96,5,.11,.37,0xd0c6b7)
  solid(21.54,-22.96,4.9,.21)
  for(let j=0;j<2;j++)cyl(19.75+j*.17,1.65,-15.87,.055,3.3,0x968778)
  // Old wall fixtures and a cable running to the rear service door.
  for(const z of [-1.62,-8.1,-14.58]){
    box(19.59,2.68,z,.23,.1,.58,0x646259,m.metal)
    box(19.61,2.622,z,.19,.042,.53,0xfff8db,m.lit)
    for(let i=0;i<5;i++)beam([19.51,3.19-.15*Math.sin(i*.628),z-1.63*i],[19.51,3.19-.15*Math.sin((i+1)*.628),z-1.63*(i+1)],.018,0x3b3531)
  }
  // Garden, with open gaps in the perimeter for the walking route.
  flat(11.84,18.29,17.4,13.84,m.grass,.019)
  hedge(3.35,13.71,1,4.58,.968)
  hedge(3.35,21.797,1,6.68,.868)
  hedge(7.23,11.54,7.67,1,.899)
  hedge(16.49,11.55,8.1,1,.85)
  hedge(20.13,18.53,.931,13.39,1.02)
  hedge(11.51,24.742,16.35,1.17,1.036)
  for(const [a,len] of [[7.13,7.69],[16.6,8.3]])
    box(a,.083,11.02,len,.16,.12,0xcdbeab,m.cement)
  for(const [z,d] of [[13.68,4.71],[21.73,6.93]])box(2.838,.09,z,.115,.17,d,buff,m.cement)
  for(const [x,w] of [[5.25,5.52],[14.49,12.19]]){
    box(x,.224,6.244,w,.442,.36,0xa67863,m.stone)
    box(x,.47,6.244,w+.09,.094,.495,buff,m.cement)
    solid(x,6.244,w,.5)
    shadow(x,6.244,w*1.6,1.46)
  }
  const animateWater=fountain(scene,solid,m)
  // Solar lamp standing inside the lawn by the east canopy.
  cyl(19.32,2.696,14.46,.072,5.39,0x777465,m.metal)
  cyl(19.32,.39,14.46,.135,.78,0x6d7067,m.metal)
  beam([19.32,4.115,14.46],[18.57,4.463,14.46],.07,0x72776e,m.metal,true)
  box(18.47,4.464,14.46,.669,.093,.286,0xb4b6b1,m.metal)
  box(18.47,4.405,14.46,.54,.037,.233,0xf6efcc)
  box(19.32,5.364,14.46,1.41,.067,.98,0xa9acb2,m.metal)
  for(let x=0;x<8;x++)for(let j=0;j<5;j++)box(18.733+x*.168,5.402,14.092+j*.184,.152,.018,.17,0x324a65)
  solid(19.32,14.46,.256,.256)
  // Two corrugated steel paths connect along the inside of the fence.
  function canopy(start,end,z){
    const len=end-start,x=(start+end)/2
    box(x,3.06,z,len,.091,3.24,0xf4efe4)
    for(let j=0;j<=14;j++){
      box(x,3.118,z+(j-7)*.227,len,.045,.052,0xcdcdc7)
      box(x,3.003,z+(j-7)*.227,len,.024,.035,0xd6d3cb)
    }
    for(let s of [-1,1]){
      box(x,2.947,z+s*1.539,len,.154,.09,metal)
      box(x,3.068,z+s*1.62,len,.164,.05,buff)
    }
    for(let j=0;j<=5;j++){
      let xx=start+.394+j*(len-.792)/5
      if(z===27&&j===2)xx+=1.5
      box(xx,2.935,z,.085,.142,3.12,metal)
      if(j%2===1){
        box(xx,2.845,z,.145,.052,1.173,0x91978c)
        box(xx,2.806,z,.097,.035,1.057,0xe1e4dd)
      }
      for(const side of [-1,1]){
        const zz=z+1.451*side
        cyl(xx,1.48,zz,.052,2.96,metal,m.metal)
        cyl(xx,.106,zz,.081,.214,0x636657)
        beam([xx,2.55,zz],[xx,2.948,zz-side*.47],.048,metal)
        solid(xx,zz,.121,.121)
        shadow(xx,zz,.56,.56)
      }
    }
  }
  canopy(2.674,23.48,8.57)
  canopy(2.96,23.48,27)
  const length=sideGate.z+1.35-10.17,mid=10.17+length/2
  box(22.05,3.135,mid,3.032,.103,length,buff)
  for(let i=0;i<13;i++)box(20.61+i*.238,3.198,mid,.048,.042,length,0xcccac3)
  for(let i=0;i<5;i++){
    const j=10.24+i*4.73
    box(22.04,3.024,j,3.07,.14,.079,metal)
    cyl(20.663,1.519,j,.051,3.037,metal,m.metal)
    solid(20.663,j,.11,.11)
  }
  buildGate(scene,solid,m)
  const cafeUpdate=cafeteria(scene,solid,m)
  const tech=createTechnician(scene,technician.x,technician.z,-1.77)
  solid(technician.x,technician.z,.77,.96)
  shadow(technician.x,technician.z,1.45,1.67,.05)
  palm(21.93,34.14,8.25)
  flat(21.21,41.94,4.78,10.38,m.grass,.015)
  hedge(19.11,41.82,.53,10,.72)
  tree(21.36,41.23,8.73,3.24)
  tree(20.26,46.41,9.14,3.08)
  // Second lawn beyond the covered path. Two gaps in each axis
  // keep the paths continuous from the little gate to the west wing.
  flat(11,39,14,14,m.grass,.024)
  flat(11,39,1.91,14.15,m.grey,.027)
  flat(11,39,14.15,1.91,m.grey,.028)
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=11+s*3.97,z=39+t*3.97
    hedge(x,39+t*6.81,5.93,.46,.56)
    hedge(11+s*6.81,z,.46,5.46,.59)
    for(const edge of [-1,1]){
      box(x,.078,z+edge*2.954,6.01,.12,.115,0xd5c8ae,m.cement)
      box(x+edge*2.954,.078,z,.115,.12,5.83,0xd5c8ae,m.cement)
    }
    shadow(x,z,4.25,4.15)
  }
  tree(6.75,35.04,8.65,3.12)
  tree(15.54,42.63,8.3,3.12)
  palm(15.47,35.38,8.7)
  palm(7.36,43.19,8.53)
  approachRoad(scene,solid,m)
  for(const z of [49.1,54.6,61.5,65.8,70.2]){
    tree(-15.8,z,9.18,3.84)
  }
  for(const x of [4,8.5,15,19,22])tree(x,85.8,10.96,3.42)
  hedge(-14.57,57.42,.69,20.66,1.36)
  for(const [x,z,h,r] of [[-9.64,49.16,11.2,4.67],[-4.65,47.65,8.78,3.83],[12.96,49.53,9.3,3.68],[4.85,50.21,8.3,3.42],[18.6,65.55,9,3.84],[-8.15,62.5,10,4.01]])tree(x,z,h,r)
  // Bin and seats alongside the garden.
  for(let x of [4,13.76,20]){
    cyl(x,.443,6.721,.177,.911,0x303332,m.metal)
    cyl(x,.883,6.721,.189,.11,0x545455,m.metal)
    for(const y of [.106,.82,.95])cyl(x,y,6.721,.19,.018,0x787975,m.metal)
    box(x,.739,6.883,.188,.134,.023,0x95948f)
    box(x,.739,6.898,.157,.109,.012,0x191916)
    cyl(x,.944,6.721,.142,.012,0x191919)
    solid(x,6.721,.365,.36)
  }
  for(let [x,z] of [[6.1,10.55],[15.34,10.53],[12.48,25.83],[7.17,37.56],[14.66,40.47],[5.8,31.27],[15.13,31.27]]){
    for(let j=0;j<5;j++)box(x,.5,z-.184+j*.104,1.87,.063,.093,0x9f633b)
    for(let j of [-.72,.72])box(x+j,.244,z,.072,.49,.42,0x474440)
    shadow(x,z,3.46,1.52);solid(x,z,1.91,.49)
  }
  // Neighbouring blocks provide a skyline beyond the playable perimeter.
  for(let [x,z,w,d] of [[-29,14,9,71],[-31,61,13,43],[0,-34,36,19],[3,94,40,16],[6,-69,29,28]]){
    let h=10+r()*10
    box(x,h/2,z,w,h,d,0xd1b294,m.cream);solid(x,z,w,d)
    for(let i=0;i<h/3-1;i++)for(let j=0;j<w-1;j+=3){
      for(let s of [-1,1])box(x-w/2+1.42+j,1.9+i*3,z+d*.5*s,1.581,1.68,.14,0x575d60)
    }
    if(x< -22&&z>50){
      for(let u=0;u<12;u++)for(let a=0;a<4;a++)
        box(x+w/2,2.01+a*3.2,z-19+u*3.39,.14,1.8,1.68,0x6a6861)
    }
    box(x,h,z,w+.632,.428,d+.61,0xdacbb1)
  }
  const flagTex=surface(512,288,(g,w,h)=>{
    g.fillStyle='#ce152d';g.fillRect(0,0,w,h/3)
    g.fillStyle='#fff';g.fillRect(0,h/3,w,h/3)
    g.fillStyle='#14151a';g.fillRect(0,h*2/3,w,h/3)
    g.fillStyle='#198353';g.font='bold 73px Arial';g.textAlign='center';g.fillText('الله أكبر',256,163)
  })
  const flag=new T.Mesh(new T.PlaneGeometry(2.38,1.36,24,6),new T.MeshLambertMaterial({map:flagTex,side:T.DoubleSide}))
  flag.position.set(20.28,13.76,1.24);scene.add(flag)
  cyl(19.09,13.48,1.22,.037,2.74,0xbababa)
  const positions=flag.geometry.attributes.position
  b.done()
  plants.finish()
  applyPassageTints(scene,m)
  const people=createPeople(scene)
  people.stand(6.38,7.664,-.94,1);people.stand(5.54,8.42,2.287,0)
  people.walk([[22.52,8.52],[8.55,8.52]],1.19,3,.76)
  people.walk([[-1.586,10.53],[-1.586,14.5],[.57,16.83],[.57,18.38],[-1.586,20.55],[-1.586,29.862]],1.22,2,.17)
  people.walk([[1.33,16.23],[1.33,26.76],[5.96,26.76],[5.96,27.65],[.5,27.65],[.5,16.23]],1.028,4,.32)
  people.walk([[25.54,36.4],[25.54,-11.13]],1.265,5,.2)
  people.walk([[26.35,3.65],[26.35,42.6]],1.42,0,.15)
  people.walk([[53,45.8],[53,-18.8]],1.26,1,.37)
  const visitors=createVisitors(scene,[
    {x:-2.72,z:12.83,yaw:1.23,style:styles.navySuit},
    {x:-1.88,z:13.31,yaw:-1.89,style:styles.charcoalSuit},
    {x:-1.68,z:12.34,yaw:-.95,style:styles.graySuit},
    {x:3.31,z:8.06,yaw:-.52,style:styles.blueBlazer},
    {x:2.64,z:8.84,yaw:2.31,style:styles.tealBlazer},
    {path:[[11.03,55.3],[2,55.3],[2,40.86]],speed:1.17,style:styles.oliveTee},
    {path:[[-.97,29.73],[-.97,56.47]],speed:1.02,style:styles.pinstripe,offset:.43},
    {x:14.1,z:29.8,yaw:1.5,style:styles.roseBlouse},
    {path:[[22.27,29.81],[22.27,9.28]],speed:1.31,style:styles.blackTee,offset:.64}
  ])
  const blob=new T.MeshBasicMaterial({map:m.ao.map,transparent:true,opacity:.74,depthWrite:false})
  const geometry=new T.PlaneGeometry(1.39,.89)
  const students=createSecretPeople(scene,secrets)
  for(const s of secrets)solid(s.x,s.z,.44,.42)
  const feet=scene.children.filter(o=>o.isSkinnedMesh).map(person=>{
    const shade=new T.Mesh(geometry,blob)
    shade.rotation.x=-Math.PI/2;scene.add(shade)
    return {person,shade}
  })
  return (t,dt,player)=>{
    cafeUpdate(t,player)
    tech.model.visible=!player||Math.hypot(player.x-technician.x,player.z-technician.z)<35
    if(tech.model.visible)tech.update(t)
    students(t);visitors(t)
    animateWater(t,dt)
    people.update(t,dt)
    for(const {person,shade} of feet){
      const {x,z}=person.position
      shade.position.set(x,.031,z)
    }
    for(let i=0;i<positions.count;i++){
      const u=(positions.getX(i)+1.19)/2.38
      positions.setZ(i,u*.23*Math.sin(10*u-4*t+positions.getY(i)*.71))
    }
    positions.needsUpdate=true
  }
}
