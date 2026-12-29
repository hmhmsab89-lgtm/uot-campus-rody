import * as T from 'three'

// Each part is built once, with colour and small contact shadows baked into
// the vertex stream. The separate pivots are for the idle animation.
const {PI,cos,sin,abs}=Math,turn=PI*2
const skin=0xd69b78, tee=0xce7747, pants=0x343644
function batch(parent,material){
  const p=[],colors=[],idx=[]
  const c=new T.Color()
  function v(x,y,z,color,light=1){
    c.set(color)
    p.push(x,y,z)
    colors.push(c.r*light,c.g*light,c.b*light)
  }
  // Horizontal cross-sections, ordered from the bottom to the top.
  function form(tint,rows,n=16,deform){
    rows.forEach(([y,rx,rz,z=0,x=0,shade=1],r)=>{
      const k=p.length/3
      for(let i=0;i<n;i++){
        const a=i*turn/n
        const q=[x+rx*sin(a),y,z+rz*cos(a),tint,shade]
        deform?.(q,a,r)
        v(...q)
        if(r){
          const a=k+i,b=k+(i+1)%n
          idx.push(a-n,b-n,a,b-n,b,a)
        }
      }
      if(!r||r===rows.length-1){
        for(let j=1;j<n-1;j++)idx.push(k,k+j+(r?0:1),k+j+(r?1:0))
      }
    })
  }
  function oval(tint,x,y,z,w,h,d,n=10,rot=0){
    form(tint,[-1.49,-.84,-.38,0,.49,1.04,1.49].map(a=>
      [y+h*sin(a),w*cos(a),d*cos(a),z,x]),n,rot?q=>{
        const b=q[1]-y,l=q[0]-x
        q[0]=x+l*cos(rot)-b*sin(rot);q[1]=y+b*cos(rot)+l*sin(rot)
      }:null)
  }
  function pipe(tint,from,to,r,n=7){
    const a=new T.Vector3(...from),b=new T.Vector3(...to)
    const dir=b.clone().sub(a).normalize()
    const axis=new T.Vector3().crossVectors(dir,abs(dir.y)>.85?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
    const side=new T.Vector3().crossVectors(dir,axis)
    const k=p.length/3
    for(let i=0;i<n;i++){
      const angle=i*turn/n
      const offset=axis.clone().multiplyScalar(r*cos(angle)).addScaledVector(side,r*sin(angle))
      for(const pt of [a,b])v(...pt.clone().add(offset).toArray(),tint)
      const u=k+i*2,w=k+2*((i+1)%n)
      idx.push(u,w,u+1,w,w+1,u+1)
    }
  }
  function finish(){
    const meshGeo=new T.BufferGeometry()
    meshGeo.setIndex(idx)
    meshGeo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    meshGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    meshGeo.computeVertexNormals()
    const mesh=new T.Mesh(meshGeo,material)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  return {oval,pipe,form,finish,v,idx,count:()=>p.length/3}
}

function trousers(b){
  const {form,pipe}=b
  for(const s of [-1,1]){
    const x=.133*s,z=s*.049
    const foot=(q,a)=>{q[0]+=s*.027*cos(a)}
    form(0x222329,[[.004,.071,.152,.058+z,x],[.029,.073,.154,.058+z,x]],16,foot)
    form(0x4c4747,[[.03,.071,.152,.058+z,x],[.04,.072,.154,.058+z,x]],16,foot)
    form(0x29272a,[
      [.04,.072,.155,.058+z,x],[.067,.072,.152,.058+z,x],
      [.084,.067,.143,.052+z,x],[.107,.062,.111,.026+z,x],
      [.141,.057,.079,z,x,.5]
    ],16,foot)
    for(let i=0;i<4;i++)pipe(0x777070,[x-.018,.099+i*.009,z+.139-i*.018],[x+.032,.099+i*.009,z+.139-i*.018],.0028)
    form(pants,[
      [.098,.083,.097,.003+z,x,.72],[.132,.088,.105,z,x,1.03],[.148,.082,.092,-.004+z,x,.74],
      [.173,.085,.091,.003+z,x],[.24,.078,.081,z,x],[.38,.079,.093,z*.89,x],
      [.44,.081,.091,z*.89,x,.92],[.485,.084,.097,.014+z*.91,x],[.513,.084,.101,.006+z*.91,x,.95],
      [.54,.084,.092,.001+z*.87,x,.82],[.61,.095,.115,z*.66,s*.12],
      [.725,.115,.139,z*.4,s*.111],[.8,.121,.161,.003+z*.3,s*.103],
      [.866,.126,.168,.012,s*.099],[.942,.105,.152,.024,s*.092,.66]
    ],18,(q,a,i)=>{
      const f=sin(5*a+.29*i)
      q[2]+=.003*f
      q[4]*=.96+.04*f
      if(i<4||i===7||i===9)q[1]+=.014*cos(a+.57*i)
      if(i>=11&&sin(a)*s<0)q[2]*=1-.11*sin(a)*s
    })
    pipe(0x262938,[s*.188,.912,.125],[s*.22,.811,.029],.004)
  }
  form(pants,[[.758,.105,.087,.004,0,.83],[.814,.209,.143,.005],[.91,.209,.165,.021],[.98,.191,.17,.024]],24)
}

function shirt(b){
  const {form}=b
  form(tee,[
    [.9,.228,.198,.024,0,.74],[.905,.237,.205,.024,0,.9],[.919,.24,.207,.024],
    [.931,.241,.207,.025,0,.92],[.94,.242,.208,.026],[.99,.253,.23,.031],
    [1.045,.257,.24,.029],[1.095,.253,.243,.025],[1.14,.253,.239,.023],
    [1.175,.245,.226,.015,0,.94],[1.213,.244,.218,.014],[1.244,.248,.21,.01,0,.94],
    [1.269,.253,.211,.005],[1.29,.259,.21,.003],[1.321,.259,.21,.003],
    [1.36,.262,.198],[1.393,.27,.185],[1.433,.269,.164,-.003],
    [1.475,.247,.141,-.003],[1.502,.202,.138,-.002],[1.521,.145,.129],
    [1.537,.099,.116,.001]
  ],40,(q,a,r)=>{
    const front=Math.max(0,cos(a))
    const side=sin(a)**4
    const fold=sin(33*q[1]+sin(a)*3+cos(a)*5)*sin(11*q[1]+a)
    if(r<6)q[1]-=.041*front+.004*sin(5*a)
    if(r>17)q[1]-=.086*front*(r-17)/4
    if(r>3&&r<17){
      const squash=sin((q[1]-.88)*7)
      q[0]+=side*fold*.007
      q[2]+=.009*side*fold+.005*sin(a*13+.8*q[1])*squash
      q[4]*=1+.1*side*fold-.2*side*side
      if(r>=11&&r<=15)q[2]+=.011*front*sin(a*3)**2
    }
    if(r===1)q[4]*=.73+.13*sin(3*a)
  })
  form(0xbd6d42,[[1.526,.124,.127,.006],[1.538,.119,.122,.006],[1.54,.096,.095,.006]],28,
    (q,a)=>{q[1]-=.086*Math.max(0,cos(a))})
  form(0xdc8c55,[[1.533,.12,.124,.006],[1.535,.12,.124,.006]],28,
    (q,a)=>{q[1]-=.086*Math.max(0,cos(a))})
  form(skin,[[1.414,.105,.105,.005],[1.489,.098,.099,.011,0,.8],[1.515,.088,.094,.02,0,.73],[1.558,.082,.092,.022,0,.8],[1.59,.077,.085,.026,0,.74],[1.627,.07,.073,.035,0,.7]],24)
}

function arm(b,s){
  const {form,oval}=b
  const x=.33*s
  form(tee,[
    [1.221,.092,.111,-.001,.3*s,.87],[1.226,.095,.112,-.001,.3*s],
    [1.235,.094,.111,-.001,.3*s,1.03],[1.241,.093,.111,-.001,.3*s,.92],
    [1.27,.096,.116,-.002,.292*s],[1.36,.102,.129,0,.276*s],
    [1.408,.105,.12,0,.246*s],[1.456,.093,.105,0,.225*s],
    [1.481,.064,.089,0,.198*s],[1.5,.043,.078,0,.151*s]
  ],20,(q,a,i)=>{
    q[1]+=sin(a)*s*(i<5?.011:-.008)
    q[4]*=.91+.09*sin(a)*s+.033*cos(a*7)
  })
  const grip=s===1
  form(skin,[
    [grip?.713:.739,.023,.048,.084,x,.9],
    [.765,.033,.058,.083,x],[.806,.036,.051,.076,x],
    [.831,.039,.043,.073,x,.94],[.854,.042,.046,.068,x],[.917,.054,.062,.048,x],
    [.989,.063,.072,.023,x],[1.063,.067,.082,.002,x],[1.108,.064,.077,-.01,x,.92],
    [1.136,.07,.084,-.01,.325*s],[1.18,.075,.093,-.009,.315*s],
    [1.224,.08,.096,-.002,.305*s,.84],[1.281,.079,.097,-.002,.297*s,.6]
  ],20,(q,a,i)=>{
    q[4]*=.91+.078*sin(a)*s+.03*cos(a*4+i*.28)
    if(i===8)q[2]-=.003*cos(a)
  })
  for(let i=0;i<4;i++){
    const z=.046+i*.025
    const h=grip?.706:.672+.004*(i-2)**2
    form(skin,[
      [h,.005,.006,z,x+s*(grip?-.001:-.023),.81],
      [h+.007,.012,.012,z,x+s*(grip?.012:-.021),.92],
      [grip?.729:.717,.015,.013,z,x+s*(grip?.024:-.004)],
      [.749,.016,.013,z,x+s*.017,1.13],[.772,.016,.013,z,x+s*.014]
    ],8)
  }
  oval(skin,x-s*.024,.76,.127,.017,.047,.021,10,-s*.16)
  oval(0xe7b497,x-s*.023,.733,.144,.009,.012,.003)
}

// Contour, cheekbones and hairline are shaped in one continuous surface.
function features(face,eyes){
  const {oval,form,pipe}=face
  form(skin,[
    [.016,.029,.042,.045,0,.7],[.025,.052,.066,.032,0,.8],
    [.036,.069,.085,.024,0,.83],[.047,.079,.096,.018,0,.92],
    [.059,.088,.101,.011],[.075,.092,.106,.006],[.091,.094,.108,.004],
    [.102,.095,.11,.002],[.112,.096,.11,.002],[.123,.096,.111,.002],
    [.137,.094,.109,.001],[.148,.093,.108,0,0,.86],
    [.155,.093,.109,0,0,.85],[.164,.094,.112,0,0,.95],[.175,.094,.111],
    [.193,.091,.107],[.207,.086,.102],[.221,.077,.092],
    [.234,.063,.078],[.245,.046,.06],[.252,.027,.041],
    [.255,.014,.023],[.256,.002,.004]
  ],52,(q,a,i)=>{
    const front=cos(a),x=abs(q[0])
    const noise=sin(a*773+i*751)*.05
    if(front>0){
      const cheeks=Math.exp(-(((x-.052)/.024)**2))
      q[2]+=.008*cheeks*Math.exp(-(((q[1]-.112)/.026)**2))
      if(i>=10&&i<=12&&x<.071)q[2]-=.006*Math.exp(-(((x-.036)/.028)**2))
      if(i===13&&x<.048)q[2]+=.0025
    }
    const beardTop=.085+.056*(1-front)+.011*sin(a*4)**2
    if(q[1]<beardTop&&front>-.14){
      const density=Math.min(1,(beardTop-q[1])/.047)
      q[4]*=1-(.66+noise)*density
      if(density>.28)q[3]=0xbe8e76
      if(front>.96&&(i===2||i===3))q[4]*=.65
    }
    if(front<.7&&q[1]>.126+.126*Math.max(0,front-.14)){
      const density=Math.min(1,(.73-front)*1.72)
      q[3]=0xb28971
      q[4]*=1-(.63+noise)*density
    }
    if(i>=16&&front>.04)q[4]*=.98+noise
  })
  form(0xc88e6c,[
    [.093,.013,.004,.113,0,.77],[.1,.022,.009,.116,0,.89],
    [.106,.021,.015,.12],[.114,.014,.018,.117],[.128,.012,.015,.112],
    [.15,.008,.012,.105],[.163,.011,.007,.101]
  ],14)
  oval(0xd6a17f,0,.109,.128,.012,.01,.009)
  oval(0x884437,0,.076,.112,.027,.0045,.004)
  oval(0xb86552,0,.071,.112,.022,.005,.005)
  oval(0x552e24,0,.075,.116,.024,.0017,.001)
  oval(0x52352b,0,.057,.112,.011,.0041,.0025)
  for(const s of [-1,1]){
    oval(skin,.094*s,.118,-.002,.019,.032,.017,12,-s*.13)
    oval(0xad6e59,.106*s,.12,.005,.006,.019,.009)
    oval(0xd89873,.1*s,.105,.012,.008,.009,.008)
    oval(0xc07d62,.015*s,.104,.12,.009,.006,.009)
    oval(0x653a31,.014*s,.1,.128,.005,.0018,.002)
    oval(0x684030,.012*s,.087,.111,.016,.0054,.003,12,-s*.16)
    oval(0x79503c,.025*s,.082,.108,.007,.003,.003,10,-s*.58)
    const x=.034*s
    oval(0x87503e,x,.145,.099,.021,.007,.004,14)
    oval(0xd29672,x,.138,.1,.022,.005,.005,14,s*.04)
    oval(0xd69b78,x,.154,.099,.023,.0085,.007,14,-s*.05)
    eyes.oval(0xe5d5bd,x,0,.101,.017,.005,.004,12)
    eyes.oval(0x5b3522,x,.0002,.104,.006,.0051,.0025,10)
    eyes.oval(0x231918,x,.0005,.106,.0035,.00375,.0015)
    eyes.oval(0xfff6e3,x-.001,.0022,.1075,.00095,.00095,.00048,6)
    const brow=[.012*s,.162,.109]
    const peak=[.036*s,.165,.104]
    const tail=[.057*s,.158,.09]
    pipe(0x513123,brow,peak,.0028)
    pipe(0x543328,peak,tail,.0024)
    oval(0x513123,...peak,.005,.0028,.0029,8)
    pipe(0x985d47,[.016*s,.147,.105],[.037*s,.15,.104],.0015)
    pipe(0x774733,[.037*s,.15,.104],[.051*s,.146,.101],.0014)
  }
}

// The casing is a pierced sheet of steel around a recessed propeller.
function fanHousing(b){
  const {v,idx,oval,pipe}=b
  const steel=0x89929c,dark=0x313642,light=0xbec8d0
  function ring(radius,z,radius2,z2,tint,square=false,n=48){
    for(let j=0;j<n;j++){
      const k=b.count()
      for(let i=0;i<2;i++){
        const a=turn*(i+j)/n,u=sin(a),w=cos(a)
        const r=square?radius2/Math.max(abs(u),abs(w)):radius2
        v(u*radius,w*radius,z,tint)
        v(u*r,w*r,z2,tint)
      }
      idx.push(k,k+2,k+1,k+1,k+2,k+3)
    }
  }
  ring(.166,.026,.198,.026,steel,true)
  ring(.166,-.029,.198,-.029,0x555b64,true)
  ring(.166,.026,.158,.037,light)
  ring(.16,.037,.153,.037,steel)
  ring(.153,.037,.15,.027,0x737b85)
  ring(.15,.027,.15,-.04,dark)
  for(const s of [-1,1]){
    const start=b.count()
    for(const t of [-1,1])for(const z of [-.029,.026])v(s*.198,t*.198,z,0x636871)
    for(const t of [-1,1])for(const z of [-.029,.026])v(t*.198,s*.198,z,0x737c85)
    for(const k of [start,start+4])idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=s*.198,y=t*.198
    pipe(steel,[x,y,-.029],[x,y,.026],.005)
    oval(dark,x*.9,y*.9,.027,.009,.009,.0025)
    oval(light,x*.9,y*.9,.028,.006,.006,.003,6)
  }
  for(let j=0;j<6;j++){
    const a=turn*j/6
    pipe(0x3b3e42,[0,0,-.027],[.163*sin(a),.163*cos(a),-.027],.005)
    const blade=[[.028,0],[.066,-.06],[.118,-.06],[.145,.035],[.145,.29],[.133,.58],[.11,.68],[.085,.53],[.05,.38],[.028,.35]]
    for(const [r,d] of blade)v(r*sin(a+d),r*cos(a+d),.032*d-.007,dark,.88+d)
    const k=b.count()-blade.length
    for(let i=1;i<blade.length-1;i++)idx.push(k,k+i,k+i+1)
  }
  oval(0x3e4148,0,0,.001,.053,.053,.021,18)
  oval(steel,0,0,.01,.039,.039,.021,16)
  oval(light,0,0,.031,.011,.011,.004,10)
}

export function createTechnician(scene,x,z,yaw=0){
  const model=new T.Group()
  model.position.set(x,0,z);model.rotation.y=yaw
  scene.add(model)
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
  const hardware=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.28})
  function joint(parent,x=0,y=0,z=0){
    const node=new T.Group()
    node.position.set(x,y,z);parent.add(node)
    return node
  }
  const trunk=joint(model,0,.9,0)
  const top=joint(trunk,0,-.9,0)
  const neck=joint(top,0,1.5,.045),lids=joint(neck,0,.145)
  const left=joint(top,.3,1.326,0),right=joint(top,-.3,1.326,0)
  const cooling=joint(left,.037,-.8,.086)
  cooling.rotation.y=1.17
  const legs=batch(model,cloth)
  trousers(legs);legs.finish()
  const chest=batch(top,cloth)
  shirt(chest);chest.finish()
  const head=batch(neck,cloth),eyes=batch(lids,cloth)
  features(head,eyes);head.finish();eyes.finish()
  for(const s of [-1,1]){
    const b=batch(s===1?left:right,cloth)
    arm(b,s);b.finish().position.set(-s*.3,-1.326,0)
  }
  const fan=batch(cooling,hardware)
  fanHousing(fan);fan.finish()
  function update(t){
    const breath=sin(t*1.83),shift=sin(t*.69+.37)
    trunk.rotation.z=shift*.015
    trunk.rotation.y=.026*sin(.6*t)
    trunk.scale.y=1+breath*.004
    neck.rotation.set(-.04+.017*sin(t*1.53),-.125+.19*sin(t*.66)+.04*sin(t*2.1),-.012+.02*shift)
    left.rotation.x=.012*cos(t*.79)
    right.rotation.x=.055*sin(t*.93)
    right.rotation.z=.027*sin(t*1.29)
    cooling.rotation.z=.031*sin(t*.79)
    lids.scale.y=Math.min(1,abs(((t+.9)%4.7)-2.35)*12+.04)
  }
  update(0)
  return {model,update}
}
