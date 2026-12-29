import * as T from 'three'

const {sin,cos,atan2,hypot,PI}=Math
const tau=PI*2
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b))
const wrap=a=>atan2(sin(a),cos(a))
const ivory=0xfff4df,ink=0x191821,rose=0xf39e98
// Coat, markings, bib, eyes. Kittens use the same rig with larger heads.
const coats=[
  [0xf59b46,0xad4f25,ivory,0xb4d779],
  [0xa1a7b4,0x535967,0xfdf9ed,0x90d0bf],
  [0x302f3a,0x201d27,0xfff6eb,0xffc250],
  [0xfff8eb,0xedede8,0xfffefa,0x79cff7],
  [0xe4cdb0,0x503d39,0xf8e9cd,0x81d2ff],
  [0xe08138,0x3b343a,ivory,0xa4d675],
  [0x34303c,0x211f28,0x494352,0xffcf50],
  [0xaf8871,0x6e4f42,0xffedcc,0x92ddb3]
]

// Each animal has a home and a second resting place along a clear path.
// The cats on seats stay above the collision box of their respective bench.
const homes=[
  // Students' garden
  ['مشمش',0,11.06,37.72,PI,1.12],
  ['سمسمة',2,10.43,38.28,2.79,.73],
  ['لوزة',3,11.61,38.34,-2.81,.78],
  ['غيمة',1,13.16,37.06,-2.22,.93,14.4,34.39],
  ['كشمش',5,15.02,40.48,-2.73,.99,'seat'],
  ['كاكاو',4,9.08,35.14,1.3,.86,8.23,33.54],
  ['وردة',3,7.19,37.55,.76,1.03,'seat'],
  ['بندق',7,12.64,43.11,-1.78,1.03,14.23,44.03],
  ['زنجبيل',0,16.06,36.8,-.8,.74,16.86,34.54],
  // First garden and fountain
  ['زعتر',7,6.26,18.88,-1.94,1.02,4.82,16.63],
  ['قطن',3,9.91,17.16,-2.82,.97,8.58,14.38],
  ['رمانة',5,10.01,19.17,1.97,.83,10.87,21.84],
  ['توتة',1,13.79,17.47,-.93,1.04,15.16,15.93],
  ['زيتونة',2,15.84,22.44,-2.25,.97,18.72,21.51],
  ['عسل',0,11.82,13.16,-2.83,.86,13.17,13.51],
  // Campus, porches, café
  ['فلفل',2,1.69,7.85,-.78,1,1.82,5.04],
  ['شعلة',0,-1.46,8.75,.52,.93,-2.82,9.72],
  ['بسكوت',4,6.1,10.53,2.72,.99,'seat'],
  ['نسمة',1,15.23,10.52,2.74,.89,'seat'],
  ['قشطة',3,18.72,7.89,-.58,1.02,18.39,9.33],
  ['تمر',7,22.33,-17.53,-.67,.87,22.24,-16.26],
  ['زوزو',5,21.16,8.88,-.13,.91,21.34,12.81],
  ['فستق',4,-1.87,21.18,1.18,.97,-1.3,24.84],
  ['شمسة',0,.11,24.16,2.37,.84,-1.67,22.18],
  ['حبّة',5,15.28,31.28,2.87,.85,'seat'],
  ['موزة',1,5.72,31.27,2.29,.78,'seat'],
  // Side entrance, main gate and sports field
  ['مشمشة',0,21.54,24.96,-.29,1.02,22.68,27.24],
  ['بوظة',3,20.74,30.57,1.61,.87,18.41,29.96],
  ['عنبر',7,2.89,45.51,-.69,.93,2.95,48.23],
  ['فحمة',6,6.34,52.02,.16,.99,8.7,50.09],
  ['فطيرة',0,10.51,55.69,1.33,.94,12.68,54.86],
  ['زبدة',4,17.03,58.97,1.18,.96,19.91,58.74],
  ['لبلبي',1,20.93,56.38,1.01,.77,19.28,55.31],
  ['فلافل',5,8.88,60.69,-2.55,1.05,5.44,60.57]
]

// An outer ear, an inset pink triangle and a small folded rim.
function ear(){
  const v=[[-.055,0,.005],[.049,0,.003],[.047,.106,-.012],[.017,.04,-.037],
    [-.031,.011,.009],[.036,.012,.007],[.038,.088,-.005]]
  const pos=[],colors=[]
  for(const [i,j,k,c] of [[0,1,2,1],[0,3,1,.7],[1,3,2,.83],[2,3,0,.94],[4,5,6,1]]){
    for(const n of [i,j,k]){
      pos.push(...v[n])
      if(i===4)colors.push(1,.42,.52)
      else colors.push(c,c,c)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

function softShadow(){
  const g=new T.PlaneGeometry(1,1,10,10).rotateX(-PI/2)
  const {position:p}=g.attributes,colors=[]
  for(let i=0;i<p.count;i++){
    const r=4*(p.getX(i)**2+p.getZ(i)**2)
    colors.push(1,1,1,.55*clamp(1-r)**2)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  return g
}

function renderer(scene){
  const batches=[],mat=new T.MeshLambertMaterial(),rgb=new T.Color()
  const root=new T.Matrix4(),head=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4()
  const v=new T.Vector3(),size=new T.Vector3(),q=new T.Quaternion(),angles=new T.Euler()
  const dir=new T.Vector3(),up=new T.Vector3(0,1,0)
  const batch=(shape,capacity,surface=mat)=>{
    const mesh=new T.InstancedMesh(shape,surface,capacity*homes.length)
    mesh.frustumCulled=false;mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,rgb);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.name='Campus cats · '+shape.type
    scene.add(mesh);batches.push(mesh)
    return mesh
  }
  // A fixed six draws, regardless of the number of visible cats.
  const body=batch(new T.SphereGeometry(1,14,10),8)
  const detail=batch(new T.SphereGeometry(1,8,6),46)
  const low=batch(new T.SphereGeometry(1,7,4),32)
  const tube=batch(new T.CylinderGeometry(.91,1,1,7,1,true),32)
  const ears=batch(ear(),2,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  const shade=batch(softShadow(),1,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  let base,fur,fine
  function stamp(pool,color){
    world.multiplyMatrices(base,local)
    pool.setMatrixAt(pool.count,world)
    pool.setColorAt(pool.count++,rgb.set(color))
  }
  function shape(pool,color,x,y,z,w,h,d,a=0,b=0,c=0){
    q.setFromEuler(angles.set(a,b,c,'YXZ'))
    local.compose(v.set(x,y,z),q,size.set(w,h,d))
    stamp(pool,color)
  }
  function line(color,x,y,z,X,Y,Z,r){
    dir.set(X-x,Y-y,Z-z)
    const len=dir.length()
    q.setFromUnitVectors(up,dir.normalize())
    local.compose(v.set((x+X)/2,(y+Y)/2,(z+Z)/2),q,size.set(r,len,r))
    stamp(tube,color)
  }
  function draw(cat,t,distance,dx,dz){
    const {x,z,scale,angle,phase,coat,seat}=cat
    const [color,dark,bib,iris]=coats[coat]
    const close=distance<6.2,near=distance<10
    fur=near?body:low; fine=near?detail:low
    const floor=seat?.538:z>31.9&&z<46.1&&x>4&&x<18?.03:
      z>11&&z<25&&x>3&&x<21?.021:z>47&&z<53&&x>3?.033:z>54?.023:.012
    root.makeRotationY(angle).scale(size.setScalar(scale)).setPosition(x,floor,z)
    base=root
    const walk=cat.walk,step=cat.step,happy=cat.happy
    const rest=cat.rest,prone=cat.nap,stretch=cat.stretch,wash=cat.wash
    const breathe=.004*sin(3*t+phase)
    const lift=happy*.036+.011*walk*sin(2*step)
    const hipY=.202-.096*rest-.009*prone+lift+.044*stretch
    const chestY=.219+.047*rest-.148*prone+lift+breathe-.127*stretch
    const backZ=-.119+.033*rest,frontZ=.112-.047*rest+.026*stretch
    const slope=-atan2(chestY-hipY,frontZ-backZ)
    shape(shade,0x18131e,0,seat?.003:.007,.021,.62,.9,.93)
    shape(fur,color,0,(hipY+chestY)*.5,(backZ+frontZ)*.5,.108,.106,.214,slope)
    shape(fur,coat===5?dark:color,0,hipY,backZ,.109,.104,.113)
    shape(fur,bib,0,chestY-.012,frontZ+.022,.095,.11,.085)
    if(near&&coat!==3&&coat!==4){
      // Tapered stripes across the spine follow the torso as it sits.
      for(let i=-1;i<=1;i++){
        const n=i*.063,ratio=1-n*n*12
        shape(detail,dark,0,(hipY+chestY)*.5-n*sin(slope)+.027*cos(slope),
          (backZ+frontZ)*.5+n*cos(slope)+.027*sin(slope),.108*ratio,.084*ratio,.017,slope,0,.12*i)
      }
    }
    // Walking cats make opposite pairs of strides. Tuck the hind legs
    // beneath the pelvis when sitting, extend the front paws for a stretch.
    for(const s of [-1,1])for(const front of [false,true]){
      const h=front?chestY:hipY,anchor=front?frontZ:backZ
      const gait=(front?s:-s)*walk
      const X=s*(front?.056:.075),Z=anchor+gait*.091*sin(step)+(front?.026+.119*stretch:.081*rest)
      const Y=.024+.042*Math.max(0,gait*cos(step))+(front&&s===1?wash*.21:0)
      const knee=anchor+(front?-.025:.032)+sin(step)*gait*.042
      const bend=(Y+h)*.5
      if(!front||near)shape(fine,front?bib:color,X,h-.032,anchor,.046,.073,.065)
      if(near){
        line(front?bib:color,X,h,anchor,X,bend,knee,.038)
        line(front||coat===2?bib:color,X,bend,knee,X,Y,Z,.032)
        shape(detail,front?bib:color,X,bend,knee,.032,.036,.033)
      }else line(front?bib:color,X,h,anchor,X,Y,Z,.034)
      shape(fine,coat===4?dark:bib,X,Y,Z+.014,.037,.026,.045)
    }
    // A relaxed tail curves round the haunches, lifting into a hook on greeting.
    const upTail=clamp(1-rest+.83*happy),segments=near?9:5
    let tx=0,ty=hipY,tz=backZ-.063
    for(let i=1;i<=segments;i++){
      const u=i/segments
      const theta=u*3.84
      const X=(1-upTail)*.114*(1-cos(theta))+upTail*u*u*(.104*sin(t*2+phase)+.071)
      const Y=(1-upTail)*Math.max(.032,hipY*(1-u*2.4)) + upTail*(hipY+.386*u-.094*u**7)
      const Z=backZ-.063-(1-upTail)*.19*sin(theta)-upTail*(.173*sin(PI*.82*u)+.018*sin(7*u+t))
      const tone=i===segments?bib:coat===4||i%3===0?dark:color
      const r=.027-.008*u
      line(tone,tx,ty,tz,X,Y,Z,r)
      shape(fine,tone,X,Y,Z,r,r,r)
      tx=X;ty=Y;tz=Z
    }
    const nod=sin(phase+t*1.85)*.062+wash*(.42+.16*sin(t*8))
    const pitch=nod-.12*walk-.5*cat.watch-.17*happy+.18*prone
    const look=wrap(atan2(dx,dz)-angle)
    const turn=.23*sin(phase+t*.94)*(1-cat.watch)+cat.watch*clamp(look,-.82,.82)+.35*wash
    const k=scale<.85?1.1:1
    q.setFromEuler(angles.set(pitch,turn,.06*sin(phase+t*1.32)+happy*.24*sin(t*9),'YXZ'))
    head.compose(v.set(0,chestY+.086-.07*prone-.046*wash,frontZ+.056+.033*prone),q,size.setScalar(k))
    head.premultiply(root);base=head
    shape(fur,coat===4?dark:color,0,0,0,.125,.108,.106)
    const blink=clamp(1-3*prone-2*happy-8*Math.max(0,sin(t*1.62+phase)-.88),.09,1)
    for(const s of [-1,1]){
      const trim=coat===4||coat===5&&s===1?dark:color
      shape(ears,trim,.068*s,.064,.004,s,1,1,0,.16*s,-.04*s)
      shape(fine,bib,s*.029,-.034,.087,.042,.031,.03)
      if(!near)continue
      if(coat===5&&s===1)shape(detail,dark,.06,.039,.046,.058,.059,.046)
      shape(detail,ink,s*.053,.009,.095,.024,.026*blink,.011)
      if(blink>.26){
        shape(detail,iris,s*.053,.009,.098,.021,.022*blink,.011)
        shape(detail,0x0e1220,s*.052,.009,.104,.012,.019*blink,.007)
        shape(detail,0xffffff,s*.052-.005,.017,.111,.0046,.005,.0028)
      }
      if(close){
        for(let n=-1;n<=1;n++)line(0xfff8ea,s*.041,-.033+n*.008,.112,s*(.159-.008*n*n),-.044+n*.029,.113,.00128)
        line(0x563f3b,0,-.042,.113,s*.018,-.047,.117,.0026)
        if(coat!==3&&coat!==4)shape(detail,dark,s*.03,.067,.076,.009,.029,.007,-.66,0,-.23*s)
      }
    }
    if(near){
      shape(detail,rose,0,-.019,.116,.016,.011,.009)
      line(ink,0,-.028,.116,0,-.042,.114,.002)
      if(coat!==3&&coat!==4)shape(detail,dark,0,.071,.08,.009,.031,.008,-.64)
    }
  }
  return {
    draw,
    begin(){for(const mesh of batches)mesh.count=0},
    end(){for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(mesh.visible)for(const buffer of [mesh.instanceMatrix,mesh.instanceColor]){
        buffer.clearUpdateRanges()
        buffer.addUpdateRange(0,mesh.count*buffer.itemSize)
        buffer.needsUpdate=true
      }
    }}
  }
}

// Clip movement and interaction rays against the same static walls and
// hedges as the walking controller. Only consider this cat's neighbourhood.
function open(cat,x,z,r=.238){
  const dx=x-cat.x,dz=z-cat.z
  for(const b of cat.walls){
    const w=b.w/2+r,d=b.d/2+r
    const ox=b.x-cat.x,oz=b.z-cat.z
    if(Math.abs(ox)>w+Math.abs(dx)||Math.abs(oz)>d+Math.abs(dz))continue
    if(Math.abs(ox)<w&&Math.abs(oz)<d)continue
    const a=dx?(ox-w)/dx:-Infinity,c=dx?(ox+w)/dx:Infinity
    const e=dz?(oz-d)/dz:-Infinity,f=dz?(oz+d)/dz:Infinity
    if(Math.max(0,Math.min(a,c),Math.min(e,f))<Math.min(1,Math.max(a,c),Math.max(e,f)))return false
  }
  return true
}

export function createCats(scene,blocks){
  const rig=renderer(scene)
  const cats=homes.map(([name,coat,x,z,angle,scale,X,Z],id)=>{
    const moving=typeof X==='number',phase=id*2.39996
    return {id,name,coat,scale,x,z,angle,phase,homeX:x,homeZ:z,seat:X==='seat',
      walls:blocks.filter(b=>Math.abs(b.x-x)<b.w*.5+9&&Math.abs(b.z-z)<b.d*.5+9),
      route:moving?[[x,z],[X,Z]]:null,next:1,goal:null,wait:1.5+id%8,
      happy:0,pet:0,step:phase,watch:0,walk:0,rest:1,nap:0,wash:0,stretch:0}
  })
  function update(time,dt,p){
    rig.begin()
    dt=clamp(dt,0,.09)
    const fast=1-Math.exp(-dt*10),slow=1-Math.exp(-dt*4)
    const fx=sin(p.yaw),fz=-cos(p.yaw)
    for(const c of cats){
      c.pet=Math.max(0,c.pet-dt)
      const dx=p.x-c.x,dz=p.z-c.z,d2=dx*dx+dz*dz
      if(d2>21*21)continue
      const dist=Math.sqrt(d2),t=time+c.phase
      const attention=dist<3.5&&open(c,p.x,p.z,.025)
      const cycle=(t*.068)%1
      if(c.route&&!c.pet){
        c.wait-=dt
        if(attention&&dist>1.5&&c.id%3!==0&&!c.goal&&c.wait<1.2){
          const x=p.x-dx/dist*1.1,z=p.z-dz/dist*1.1
          if(hypot(x-c.homeX,z-c.homeZ)<3.5&&open(c,x,z)&&open(c,c.homeX,c.homeZ)){
            c.goal=[x,z];c.next=0
          }
        }
        if(!c.goal&&c.wait<=0){
          const goal=c.route[c.next]
          if(open(c,...goal))c.goal=goal
          c.next=1-c.next
          c.wait=4+3*cos(t)
        }
      }
      let target=c.angle,moved=0
      if(c.goal){
        const x=c.goal[0]-c.x,z=c.goal[1]-c.z,d=hypot(x,z)
        target=atan2(x,z)
        if(d<.025||attention&&dist<.88){
          c.goal=null;c.wait=5.7+2.5*sin(t)
        }else if(Math.abs(wrap(target-c.angle))<.6){
          const stride=c.id%4===0?1.17:.52
          moved=Math.min(d,stride*dt)
          c.x+=moved*x/d;c.z+=moved*z/d
          c.step+=moved*15/c.scale
        }
      }else if(attention&&!c.seat)target=atan2(dx,dz)
      c.angle+=wrap(target-c.angle)*fast*.58
      c.walk+=((moved>0?1:0)-c.walk)*fast
      c.rest+=((c.goal?0:1)-c.rest)*slow
      c.watch+=((attention?1:0)-c.watch)*slow
      c.happy+=((c.pet>0?1:0)-c.happy)*fast
      const idle=!attention&&!c.goal&&!c.pet
      c.nap+=((idle&&cycle<.31&&c.id%3!==0?1:0)-c.nap)*slow
      c.wash+=((idle&&cycle>.68&&cycle<.85?1:0)-c.wash)*slow
      c.stretch+=((idle&&!c.seat&&cycle>.38&&cycle<.47?1:0)-c.stretch)*slow
      if(dx*fx+dz*fz<.81)rig.draw(c,time,dist,dx,dz)
    }
    rig.end()
  }
  function nearest(p){
    const x=sin(p.yaw),z=-cos(p.yaw)
    let choice=null,best=Infinity
    for(const c of cats){
      const dx=c.x-p.x,dz=c.z-p.z,d=hypot(dx,dz)
      if(!d||d>2.4)continue
      const aim=(dx*x+dz*z)/d
      if(aim<.51||!open(c,p.x,p.z,.018))continue
      const score=d+(1-aim)*4
      if(score<best){choice=c;best=score}
    }
    return choice
  }
  function pet(cat){
    if(!cat)return
    cat.pet=1.38;cat.wait=4;cat.goal=null
  }
  return {update,nearest,pet,cats,get count(){return cats.length}}
}
