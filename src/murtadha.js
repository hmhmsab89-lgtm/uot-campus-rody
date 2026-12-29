import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {PI,sin,cos,abs}=Math
const slate=0x1e202a,ink=0x171922,linen=0xf8f1e0,skin=0xc78761,hair=0x241c1b
const chrome=0xaca69a,walnut=0x603830,leather=0x48302a,seam=0x96705a
const up=new T.Vector3(0,1,0)

// Collect all the rigid parts sharing each pivot into one indexed mesh.
function batch(){
  const pos=[],rgb=[],norm=[],idx=[],v=new T.Vector3(),tint=new T.Color()
  function add(geo,color,x=0,y=0,z=0,q){
    const base=pos.length/3,{position,normal}=geo.attributes
    tint.set(color)
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i)
      if(q)v.applyQuaternion(q)
      pos.push(v.x+x,v.y+y,v.z+z)
      v.fromBufferAttribute(normal,i)
      if(q)v.applyQuaternion(q)
      norm.push(v.x,v.y,v.z)
      rgb.push(tint.r,tint.g,tint.b)
    }
    if(geo.index)for(const k of geo.index.array)idx.push(base+k)
    else for(let i=0;i<position.count;i++)idx.push(base+i)
  }
  const rotation=(rx,ry,rz)=>new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  function box(color,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,x,y,z,rotation(rx,ry,rz))
  }
  function oval(color,x,y,z,a,b,c,rz=0,rx=0,n=10){
    add(new T.SphereGeometry(1,n,6).scale(a,b,c),color,x,y,z,rotation(rx,0,rz))
  }
  function pipe(color,a,b,r,s=r,n=7){
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const q=new T.Quaternion().setFromUnitVectors(up,end.clone().sub(start).normalize())
    const mid=start.lerp(end,.5)
    add(new T.CylinderGeometry(s,r,2*mid.distanceTo(end),n),color,mid.x,mid.y,mid.z,q)
  }
  function patch(color,...corners){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3))
    const indices=[]
    for(let i=1;i<corners.length-1;i++)indices.push(0,i,i+1)
    geo.setIndex(indices);geo.computeVertexNormals()
    add(geo,color)
  }
  function shape(color,rows,sides=18,deform){
    const geo=new T.BufferGeometry(),points=[],indices=[],base=pos.length/3
    for(const [j,[y,rx,rz,z=0,x=0]] of rows.entries()){
      for(let i=0;i<sides;i++){
        const angle=i*PI*2/sides
        const point=[x+rx*sin(angle),y,z+rz*cos(angle)]
        deform?.(point,angle,j)
        points.push(...point)
        if(j){
          const k=i+j*sides,l=(i+1)%sides+j*sides
          indices.push(k-sides,l-sides,k,l-sides,l,k)
        }
      }
    }
    const top=points.length/3-sides
    for(let i=1;i<sides-1;i++)indices.push(0,i+1,i,top,top+i,top+i+1)
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    add(geo,typeof color==='function'?slate:color)
    if(typeof color==='function'){
      for(let i=0;i<points.length;i+=3){
        tint.set(color(points[i],points[i+1],points[i+2])).toArray(rgb,base*3+i)
      }
    }
  }
  function build(parent,material,shadow=true){
    const geo=new T.BufferGeometry()
    for(const [key,list] of [['position',pos],['normal',norm],['color',rgb]])
      geo.setAttribute(key,new T.Float32BufferAttribute(list,3))
    geo.setIndex(idx)
    const mesh=new T.Mesh(geo,material)
    mesh.castShadow=mesh.receiveShadow=shadow
    parent.add(mesh)
    return mesh
  }
  return {box,oval,pipe,patch,shape,build}
}

function chair(b){
  const {box,oval,pipe}=b
  pipe(ink,[0,.079,0],[0,.373,0],.049,.063)
  pipe(chrome,[0,.188,0],[0,.264,0],.055)
  for(let i=0;i<5;i++){
    const a=i*PI*.4,x=.288*sin(a),z=.288*cos(a)
    pipe(0x464149,[0,.131,0],[x,.072,z],.035,.023)
    oval(0x242022,x,.043,z,.039,.035,.034)
  }
  box(leather,0,.421,0,.613,.114,.55,.051)
  box(0x634338,0,.469,.01,.582,.058,.518,.026)
  // Two piped side bolsters frame the head cushion and its open slot.
  box(leather,0,.78,-.247,.588,.696,.128,.057,-.145)
  box(0x50352b,0,1.29,-.302,.548,.238,.156,.066,-.08)
  for(const s of [-1,1]){
    box(leather,.205*s,1.125,-.294,.176,.179,.113,.041,-.14)
    box(0x543a31,.262*s,.908,-.201,.091,.931,.141,.041,-.163,0,.041*s)
    box(0x49322c,.316*s,.733,.039,.093,.075,.395,.035)
    pipe(0x443b39,[s*.259,.434,.01],[s*.316,.715,.08],.023,.029)
    pipe(seam,[s*.285,.538,-.078],[s*.24,1.33,-.215],.0023)
    pipe(seam,[s*.293,.719,-.112],[s*.293,.719,.19],.002)
    for(let k=0;k<3;k++){
      const y=.621+k*.146
      pipe(seam,[0,y,-.123-(y-.43)*.144],[s*.22,y+.112,-.14-(y-.43)*.144],.002)
    }
  }
  // Shoes, bent knees and pressed trousers.
  for(const s of [-1,1]){
    const x=.145*s,z=.401+s*.044
    box(0x171719,x,.053,z+.064,.128,.048,.28,.019,0,.11*s)
    oval(0x322825,x,.088,z+.072,.065,.051,.144)
    pipe(ink,[x,.101,z],[x,.526,.375],.074,.087,12)
    pipe(slate,[x,.135,z],[x,.163,z],.081,.076,12)
    pipe(ink,[x,.547,.393],[s*.095,.57,.017],.089,.106,14)
    oval(ink,x,.523,.393,.087,.088,.086)
  }
}

function desk(b,lights){
  const {box,pipe}=b
  box(walnut,0,.709,.755,1.84,.08,.81,.018)
  box(0x392627,0,.665,.756,1.764,.036,.758,.012)
  box(0xb99462,0,.687,1.16,1.788,.004,.002)
  box(0x4c302b,0,.415,.997,1.53,.451,.069,.014)
  box(0x322727,0,.403,1.034,1.425,.345,.011,.005)
  for(let i=-12;i<=12;i++)box(0x70493a,i*.055,.403,1.046,.03,.34,.019)
  for(const s of [-1,1]){
    box(walnut,s*.805,.355,.757,.096,.625,.71,.015)
    box(0x372525,s*.805,.054,.757,.118,.081,.725,.012)
    box(0xa47e56,s*.807,.358,1.114,.006,.553,.005)
  }
  // A half-open notebook, loose yellow sheets, ballpoint and phone.
  box(0xf9d572,.556,.751,.739,.252,.003,.311,0,0,.155)
  box(0xffdf81,.566,.753,.754,.251,.002,.316,0,0,.224)
  for(let i=0;i<5;i++)box(0xbd8c54,.57+i*.004,.7544,.776+i*.019,.146-(i%2)*.035,.0007,.002,0,0,.224)
  pipe(ink,[.41,.764,.622],[.449,.764,.772],.006)
  pipe(chrome,[.449,.764,.772],[.452,.764,.783],.005,.001)
  box(ink,-.47,.756,.564,.092,.013,.183,.006,0,-.21)
  box(0x334558,-.47,.763,.564,.081,.003,.168,0,0,-.21)
  box(0x43282a,-.679,.789,.948,.273,.08,.131,.012)
  box(0xd0a36a,-.679,.79,1.015,.254,.058,.002)
  box(0x281922,-.679,.831,.948,.166,.005,.032)
  b.patch(linen,[-.738,.829,.955],[-.606,.829,.955],[-.635,.894,.942],[-.716,.93,.966])

  // Keyboard faces the student. The upright display is tilted toward the visitor.
  const x=-.104,y=.774,z=.664,tilt=.207
  box(0x222936,-.01,.752,.581,.756,.004,.432)
  box(0x565865,x,.763,.537,.413,.018,.263,.008)
  box(0x262633,x,.773,.56,.372,.004,.133)
  box(0x777885,x,.773,.454,.13,.004,.06)
  for(let j=0;j<5;j++)for(let i=0;i<13;i++)
    box(0x43434e,x+(i-6)*.028,.777,.513+j*.024,.025,.004,.02)
  box(0x3d4351,x,y+.13,z+.027,.412,.269,.016,.007,tilt)
  box(0x232937,x,y+.13,z+.029,.396,.255,.017,.007,tilt)
  lights.box(0x19434b,x,y+.13,z+.019,.373,.224,.003,0,tilt)
  for(let i=0;i<8;i++){
    const h=.059+.02*i
    lights.box(i%2?0x4eddb7:0x7fafe4,x+.067,y+h,z+h*Math.tan(tilt)-.015,.054+.053*(i%3),.005,.002,0,tilt)
  }
  // A small pixel cat decal on the lid, built from horizontal runs.
  const cat=['11000000011','11100000111','11111111111','11111111111','11001110011','11001110011','11111111111','01110001110','00111111100']
  cat.forEach((row,i)=>{
    const h=.171-.009*i
    for(const run of row.matchAll(/1+/g)){
      const n=run[0].length
      lights.box(0x55f3ce,x+(run.index+n/2-5.5)*.009,y+h,z+h*Math.tan(tilt)+.012,n*.009,.0094,.002,0,tilt)
    }
  })
  lights.box(0x81ffe5,x,.765,.669,.039,.004,.003)
  b.oval(0x262b36,.213,.777,.548,.044,.024,.065)
}

function torso(b){
  const {shape,patch,pipe,oval}=b
  shape(slate,[[.503,.173,.137,.007],[.595,.198,.146,.013],[.744,.173,.122,.029],[.831,.175,.123,.031],
    [.961,.206,.131,.038],[1.013,.214,.109,.033],[1.054,.167,.079,.019],[1.085,.083,.072,.011]],24)
  shape(skin,[[1.01,.07,.075,.037],[1.091,.061,.068,.053],[1.18,.061,.066,.069]],16)
  shape(linen,[[.736,.03,.021,.139],[.837,.076,.032,.132],[.96,.084,.046,.137],[1.041,.082,.036,.116],[1.077,.067,.03,.093]],18)
  patch(skin,[-.036,1.085,.125],[0,1.003,.174],[.036,1.085,.125])
  for(let i=0;i<4;i++)oval(0xcac3b9,0,.849+.043*i,.17+.014*sin(i*.77),.004,.004,.003)
  for(const s of [-1,1]){
    const corner=[s*.047,1.094,.124],flap=[s*.088,.989,.181]
    patch(linen,corner,[s*.101,1.055,.142],flap,[s*.017,1.037,.169])
    patch(0x31313a,[s*.111,1.073,.108],[s*.145,1.017,.134],[s*.113,1.006,.153],
      [s*.15,.982,.14],[s*.009,.757,.17],[s*.08,.991,.171])
    pipe(0x11151a,[s*.009,.758,.17],[s*.147,.983,.142],.0025)
    pipe(0x42434c,[s*.1,1.018,.155],[s*.143,.995,.146],.002)
    const shoulder=[s*.199,.973,.038],elbow=[s*.246,.768,.187]
    const wrist=[s*(s<0?.174:.211),.808,.398]
    oval(slate,...shoulder,.079,.072,.088,-s*.25)
    pipe(slate,shoulder,elbow,.074,.056,14)
    oval(ink,...elbow,.06,.055,.059)
    pipe(slate,elbow,wrist,.056,.046,14)
    pipe(ink,[s*.244,.771,.204],[s*.239,.777,.227],.061,.054,12)
    pipe(linen,wrist,[wrist[0],.809,.419],.041,.04,12)
    const palm=[s*(s<0?.145:.213),.811,s<0?.478:.503]
    pipe(skin,[wrist[0],.81,.412],palm,.036,.037,12)
    oval(skin,...palm,.043,.027,.058)
    for(let j=0;j<4;j++){
      const x=palm[0]+s*(j-1.5)*.018,l=palm[2]+.085-.004*(j-1)**2
      pipe(skin,[x,.819,palm[2]+.026],[x,.807,l],.011,.009)
      pipe(skin,[x,.807,l],[x,.792,l+.016],.009,.007)
    }
    oval(skin,palm[0]-s*.041,.804,palm[2]+.017,.013,.017,.034)
  }
  oval(chrome,.116,.972,.16,.009,.01,.004)
  pipe(ink,[.097,.899,.162],[.172,.911,.121],.006)
  pipe(chrome,[.21,.811,.419],[.21,.811,.443],.04,.04,14)
  pipe(0xc4aa7e,[.21,.844,.431],[.21,.854,.431],.025,.025,16)
  pipe(0x212938,[.21,.854,.431],[.21,.856,.431],.019,.019,16)
  pipe(linen,[.21,.857,.431],[.212,.857,.445],.0018)
}

function portrait(b,eyes){
  const {shape,oval,pipe}=b
  // Strengthen the jaw corners, recess the eye sockets and grade the
  // sideburns into a short fade below the swept parting.
  shape((x,y,z)=>{
    if(z<0&&y>.094||abs(x)>.076&&y>.126)return y>.17?0x302221:y>.153?0x4a3630:0x805747
    if(y<.041+.026*(1-Math.max(z,0)*9))return y<.022?0x694234:0x98634b
    return skin
  },[[.006,.025,.036,.055],[.015,.04,.053,.043],[.029,.057,.069,.029],
    [.049,.072,.083,.018],[.075,.078,.092,.011],[.102,.084,.095,.005],[.117,.085,.096,.003],
    [.137,.085,.095,.003],[.152,.084,.098,.003],[.177,.084,.094],[.199,.083,.089],
    [.216,.076,.085],[.233,.055,.072],[.245,.024,.04]],32,(p,a,j)=>{
    if(j<5&&cos(a)>.1)p[2]+=.006*sin(2*a)**2
    if(j===7&&cos(a)>.71)p[2]-=.004
  })
  shape(0xc18261,[[.078,.012,.007,.104],[.085,.019,.013,.106],[.093,.015,.02,.108],
    [.119,.009,.012,.101],[.14,.007,.006,.096]],14)
  oval(0x7b3c2e,0,.061,.104,.026,.004,.003)
  oval(0xaf614b,0,.057,.104,.021,.004,.004)
  oval(0x42302b,0,.04,.101,.011,.003,.002)
  for(const s of [-1,1]){
    const x=.034*s
    oval(skin,.085*s,.114,-.002,.017,.031,.014,-s*.15)
    oval(0x9b5a46,.095*s,.115,.004,.008,.021,.008)
    oval(0xd99a77,.093*s,.105,.012,.006,.009,.006)
    oval(0x613627,.012*s,.085,.117,.005,.0021,.003)
    oval(0x3b2722,.014*s,.071,.103,.017,.0049,.004,-s*.143)
    oval(0x412b25,.026*s,.065,.099,.007,.003,.003,-s*.57)
    oval(0x6d4335,x,.13,.091,.021,.008,.005,0,0,12)
    oval(skin,x,.124,.091,.022,.006,.005)
    eyes.oval(0xad9380,x,0,.094,.0155,.0052,.004,s*.061)
    eyes.oval(0x42291e,x,.0003,.098,.0067,.0054,.002)
    eyes.oval(0x201716,x,.0005,.1,.0033,.004,.001)
    eyes.oval(0xfff4ec,x-.001,.0025,.101,.0013,.0011,.0007)
    pipe(hair,[s*.011,.145,.1],[s*.042,.15,.091],.0036,.0042)
    pipe(hair,[s*.042,.15,.091],[s*.062,.142,.076],.004,.002)
  }
  shape(hair,[[.131,.076,.085,-.003],[.182,.086,.097,.001],[.21,.091,.107,.005],
    [.23,.092,.109,.008,-.006],[.247,.087,.105,.009,-.014],[.264,.071,.087,.012,-.019],
    [.276,.038,.055,.012,-.025],[.279,.01,.018,.015,-.027]],26,(p,a,j)=>{
    if(j<3)p[1]+=.064*cos(a)*(3-j)/3
    p[1]-=.007*sin(a)
  })
  oval(0x2c2020,-.009,.228,.078,.091,.041,.052,.093,0,18)
  for(let i=0;i<6;i++){
    const x=i*.019-.057
    oval(i%2?0x261d1c:hair,x,.241+.004*cos(i),.075,.036,.032,.053,.23,-.33,10)
  }
}

function shadows(parent){
  // Vertex alpha fades three contact footprints without a texture lookup.
  const points=[],colors=[],indices=[]
  for(const [z,w,d] of [[0,.53,.55],[.75,1.14,.62],[.47,.51,.58]]){
    const base=points.length/3
    points.push(0,.032,z);colors.push(.014,.008,.008,.38)
    for(let i=0;i<20;i++){
      const angle=i*PI/10
      points.push(w*sin(angle),.032,z+d*cos(angle));colors.push(.014,.008,.008,0)
      indices.push(base,base+1+i,base+1+(i+1)%20)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(indices)
  parent.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})))
}

export function createMurtadha(scene,{x,z,yaw=0},solid){
  const root=new T.Group()
  root.name='Campus · student help desk'
  root.position.set(x,0,z);root.rotation.y=yaw;scene.add(root)
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
  const glow=new T.MeshBasicMaterial({vertexColors:true})
  const furniture=batch(),lights=batch(),body=batch(),face=batch(),eyes=batch()
  chair(furniture);desk(furniture,lights);torso(body);portrait(face,eyes)
  furniture.build(root,surface);lights.build(root,glow,false);shadows(root)
  const trunk=body.build(root,surface),head=face.build(trunk,surface),look=eyes.build(head,surface,false)
  head.position.set(0,1.111,.074)
  look.position.set(0,.13,0)
  const dx=sin(yaw),dz=cos(yaw)
  solid(x,z,abs(dz)*.744+abs(dx)*.82,abs(dx)*.744+abs(dz)*.82)
  solid(x+dx*.755,z+dz*.755,abs(dz)*1.84+abs(dx)*.81,abs(dx)*1.84+abs(dz)*.81)
  function update(t){
    const breath=.003*sin(1.77*t)
    trunk.scale.y=1+breath
    trunk.position.y=-.792*breath
    const reading=(1+sin(.75*t-.8))*.5
    head.rotation.set(-.13+.48*reading+.017*sin(t*3),-.23*reading+.096*sin(.58*t),.024*sin(.92*t))
    look.scale.y=Math.min(1,.04+abs((t+.35)%4.35-2.175)*13)
    glow.color.setScalar(.91+.09*sin(2.8*t))
  }
  update(0)
  return update
}
