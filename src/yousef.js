import * as T from 'three'

const {PI,sin,cos,abs}=Math
const black=0x171820,red=0xc82334,denim=0x647182,skin=0xc48763,ivory=0xf4e6d3
const guitarAngle=.273, wood=0xd28a48, rosewood=0x492819, gold=0xffcf88
const instrument=(x,y,z)=>[-.104+cos(guitarAngle)*x-sin(guitarAngle)*y,
  1.129+sin(guitarAngle)*x+cos(guitarAngle)*y,.269+z]

// One vertex-coloured mesh per moving part, with a common local rest pose.
function part(parent,material,pivot=[0,0,0]){
  const verts=[],indices=[],rgb=[],c=new T.Color()
  let place=null
  function vertex(x,y,z,color,light=1){
    const i=verts.length/3
    if(place)verts.push(...place(x,y,z))
    else verts.push(x,y,z)
    c.set(color)
    rgb.push(c.r*light,c.g*light,c.b*light)
    return i
  }
  function bands(n,rows,offset=0){
    for(let j=1;j<rows;j++)for(let i=0;i<n;i++){
      const a=offset+n*(j-1)+i,b=offset+n*(j-1)+(i+1)%n
      indices.push(a,b,b+n,a,b+n,a+n)
    }
  }
  function caps(n,rows,offset){
    const k=offset+(rows-1)*n
    for(let i=1;i<n-1;i++)indices.push(offset,offset+i+1,offset+i,k,k+i,k+i+1)
  }
  function loft(color,rows,n=16,tweak){
    const k=verts.length/3
    rows.forEach(([y,w,d,z=0,x=0,l=1],j)=>{
      for(let i=0;i<n;i++){
        const a=i*2*PI/n
        const p=[x+w*sin(a),y,z+d*cos(a),color,l]
        tweak?.(p,a,j)
        vertex(...p)
      }
    })
    bands(n,rows.length,k)
    caps(n,rows.length,k)
  }
  function egg(color,x,y,z,w,h,d,n=9,spin=0){
    loft(color,[-1.485,-.77,0,.77,1.485].map(a=>[y+h*sin(a),w*cos(a),d*cos(a),z,x]),n,
      spin?(p)=>{
        const u=p[0]-x,v=p[1]-y
        p[0]=x+u*cos(spin)-v*sin(spin);p[1]=y+u*sin(spin)+v*cos(spin)
      }:null)
  }
  function tube(color,a,b,r,r2=r,n=6){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u=new T.Vector3().crossVectors(axis,abs(axis.x)<.84?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const k=verts.length/3
    for(const end of [a,b])for(let j=0;j<n;j++){
      const angle=j*2*PI/n,s=cos(angle)*(end===a?r:r2),t=sin(angle)*(end===a?r:r2)
      vertex(end[0]+u.x*s+v.x*t,end[1]+u.y*s+v.y*t,end[2]+u.z*s+v.z*t,color)
    }
    bands(n,2,k);caps(n,2,k)
  }
  function panel(color,points){
    const k=verts.length/3
    for(const p of points)vertex(...p,color)
    for(let i=1;i<points.length-1;i++)indices.push(k,k+i,k+i+1)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(indices);g.translate(-pivot[0],-pivot[1],-pivot[2]);g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.position.set(...pivot)
    parent.add(mesh)
    return mesh
  }
  return {loft,egg,tube,panel,finish,frame:transform=>{place=transform}}
}

function jeans({loft,tube}){
  for(const s of [-1,1]){
    const x=s*.119,z=-s*.043
    const foot=(p,a)=>{p[0]+=.023*s*cos(a)}
    loft(ivory,[[.008,.065,.146,z+.053,x],[.039,.07,.152,z+.053,x]],16,foot)
    loft(black,[[.037,.069,.15,z+.053,x],[.07,.067,.149,z+.053,x],[.106,.065,.113,z+.026,x],[.15,.06,.08,z,x]],16,foot)
    for(let i=0;i<3;i++)tube(ivory,[x-.025+s*.016,.093+i*.01,z+.143-i*.014],[x+.025+s*.016,.093+i*.01,z+.143-i*.014],.003)
    loft(denim,[
      [.084,.085,.096,z,x,.55],[.103,.093,.113,z,x],[.14,.086,.095,z,x,.71],
      [.18,.08,.1,z,x],[.295,.08,.087,z*.92,x],[.415,.088,.084,.01+z*.76,x],
      [.456,.088,.094,.013+z*.76,x,.92],[.478,.084,.094,.01+z*.75,x,1.13],
      [.525,.083,.099,.007+z*.65,s*.112],[.67,.098,.114,z*.5,s*.104],
      [.8,.102,.118,z*.29,s*.094],[.93,.097,.113,0,s*.085,.78],
      [.98,.087,.108,0,s*.083,.5]
    ],16,(p,a,j)=>{
      p[2]+=.0035*sin(5*a+j*.63)
      p[4]*=.9+.13*cos(a)+.06*sin(5*a+j*.31)
      if(j<4||j===7)p[1]+=.012*cos(a+1.7*j)
    })
    tube(0x3b495c,[x+s*.073,.115,z+.047],[x+s*.077,.485,z*.75+.048],.002)
    tube(0x3b495c,[x+s*.077,.485,z*.75+.048],[s*.17,.917,.067],.002)
  }
  loft(denim,[[.765,.116,.076],[.837,.17,.113],[.974,.166,.103]])
}

function jacket({loft,tube,egg,panel}){
  loft(black,[
    [.896,.176,.126],[.935,.195,.137],[.96,.196,.139],[.985,.206,.143],
    [1.058,.199,.137],[1.18,.184,.125],[1.235,.193,.132],[1.262,.203,.138],
    [1.37,.208,.133],[1.403,.223,.136],[1.452,.226,.123],[1.49,.174,.112],
    [1.516,.12,.095],[1.532,.095,.082]
  ],32,(p,a,j)=>{
    const f=cos(a),zip=abs(sin(a))
    p[4]*=.92+.15*sin(5*a+j*.7)+.22*sin(11*a-j*.37)
    if(j===1||j===2)p[4]*=.61
    if(f>0&&zip<.33){p[3]=0x111016;p[2]-=.008}
    else if(j===7||j===8)p[3]=red
    if(j>1&&j<13)p[2]+=.004*sin(a*12+.49*j)
  })
  loft(0x100f15,[[1.435,.127,.107,.003],[1.49,.116,.104,.008],[1.552,.092,.082,.007]])
  loft(skin,[[1.488,.068,.068],[1.54,.059,.062,.016],[1.614,.056,.059,.023]])
  for(const s of [-1,1]){
    const a=s*.079
    tube(0x0e0e13,[a,.936,.14],[a,1.367,.137],.012)
    tube(0x0e0e13,[a,1.367,.137],[s*.104,1.504,.064],.011)
    tube(0x999392,[a,.948,.151],[a,1.368,.149],.0018)
    tube(ivory,[s*.136,1.482,.081],[s*.219,1.436,.068],.0032)
    for(const y of [1.254,1.377]){
      tube(ivory,[s*.09,y,.128],[s*.164,y-.008,.086],.0024)
      tube(ivory,[s*.164,y-.008,.086],[s*.199,y-.006,.04],.0024)
    }
    // Embroidered chevrons above the red racing bands.
    panel(ivory,[[s*.114,1.403,.121],[s*.121,1.444,.121],[s*.175,1.422,.085],[s*.155,1.386,.097]])
    tube(s===1?red:0xf7bc38,[s*.129,1.433,.119],[s*.158,1.401,.101],.008)
    tube(black,[s*.101,1.31,.13],[s*.155,1.308,.1],.006)
  }
  for(const [x,y] of [[-.061,.686],[.038,.766]]){
    panel(0x0f1013,[[x-.038,.959,.153],[x-.044,y,.153],[x+.036,y-.008,.151],[x+.046,.968,.152]])
    for(let i=0;i<8;i++)tube(0x131219,[x-.039+i*.01,y+.006,.152],[x-.039+i*.01,y-.019+.003*sin(3*i),.15],.0025)
  }
  // Sleeves, folded up over the player's forearms.
  const elbow=[-.346,1.218,.263]
  for(const s of [-1,1]){
    const shoulder=[s*.191,1.419,0],tip=s===1?[.241,1.097,.053]:elbow
    egg(black,...shoulder,.072,.068,.089,12)
    tube(black,shoulder,tip,.08,.062,16)
    egg(black,...tip,.065,.063,.065,10)
    const at=t=>shoulder.map((v,i)=>v+(tip[i]-v)*t)
    tube(red,at(.28),at(.38),.077,.076,12)
    for(const t of [.57,.7,.83])tube(0x24232c,at(t),at(t+.046),.074,.065,12)
  }
  tube(black,[.241,1.094,.055],[.276,1.147,.182],.067,.052,12)
  tube(0x0f1014,[.267,1.141,.159],[.282,1.153,.19],.055,.054,12)
  tube(skin,[.274,1.146,.183],[.282,1.176,.261],.042,.033,12)
  tube(0x594037,[.281,1.162,.22],[.282,1.167,.24],.041,.041,12)
  egg(0xd0b68d,.312,1.173,.223,.013,.016,.014)
  // Woven strap from the upper bout over the shoulder to the end pin.
  const strap=[[.065,1.203,.217],[.089,1.311,.166],[.12,1.472,.123],
    [.127,1.506,0],[.112,1.464,-.121],[0,1.343,-.148],[-.16,1.205,-.109],
    [-.237,1.145,-.052],[-.313,1.093,.041],[-.382,1.045,.177]]
  for(let j=1;j<strap.length;j++){
    const [a,b]=[strap[j-1],strap[j]]
    const offset=(p,s)=>{
      const turn=Math.min(1,Math.max(0,(.01-p[0])*4.5))*PI*.5
      return [p[0]+s*.023*cos(turn),p[1]-s*.023*sin(turn),p[2]]
    }
    panel(0x642e45,[offset(a,-1),offset(a,1),offset(b,1),offset(b,-1)])
    for(const s of [-1,1])tube(0xb98483,offset(a,s),offset(b,s),.002)
    if(j<=2)for(let i=1;i<=3;i++){
      const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*(i-.5)/3)
      panel(gold,[[x-.011,y,z+.003],[x,y+.015,z+.001],[x+.011,y,z+.003],[x,y-.015,z+.009]])
    }
  }
}

function face({loft,tube,egg,panel}){
  const skinTone=0xcb8b66,hair=0x201918
  loft(skinTone,[
    [.009,.025,.035,.053,0,.68],[.02,.045,.062,.033,0,.79],[.036,.059,.077,.021,0,.91],
    [.059,.071,.087,.012],[.081,.079,.096,.008],[.108,.086,.099,.006],
    [.13,.086,.097,.001],[.149,.087,.102,0],[.168,.086,.098,0],
    [.188,.081,.091,0],[.21,.064,.074,0],[.225,.046,.057],[.236,.014,.022]
  ],24,(p,a,j)=>{
    const f=cos(a)
    if(j<4)p[4]*=.78+.12*f
    if(j===5)p[2]+=.004*sin(a*4)**2
    if(f<.39&&j>4)p[3]=hair
  })
  loft(hair,[
    [.117,.085,.094],[.15,.087,.1],[.19,.088,.096],[.215,.077,.09],[.233,.055,.067],[.242,.026,.042]
  ],20,(p,a,j)=>{
    const f=cos(a)
    if(j<3)p[1]+=(j===0?.071:j===1?.046:.015)*f
    p[4]*=1+.22*cos(a*4+j)
  })
  for(let i=-3;i<=3;i++){
    egg(i%2?0x161314:hair,i*.019,.217-.0015*i*i,.047,.029,.026,.046,8,.38)
  }
  for(const s of [-1,1]){
    egg(0xb87350,s*.084,.104,-.003,.014,.026,.017)
    egg(0x874a39,s*.093,.106,.007,.006,.018,.011)
    tube(black,[s*.074,.134,.082],[s*.091,.126,-.014],.0037)
    tube(0xd39859,[s*.083,.134,.076],[s*.087,.132,.044],.003)
    tube(hair,[s*.012,.146,.105],[s*.056,.151,.087],.0052)
    // Each lens follows the cheek instead of sitting in a flat plane.
    for(const [r,depth,color] of [[1,0,black],[.85,.002,0x322534]]){
      const points=[[-.031,.017],[-.024,.024],[.025,.024],[.035,.018],[.034,-.009],[.023,-.022],[.003,-.025],[-.02,-.02],[-.03,-.007]]
      panel(color,points.map(([x,y])=>[s*(.04+x*r),.121+y*r,.110+depth-x*r*.39]))
    }
    tube(0x786476,[s*.05,.137,.11],[s*.063,.129,.105],.0012)
    egg(0xf5d69d,s*.073,.137,.1,.0026,.0026,.0026,6)
  }
  tube(black,[-.014,.129,.12],[.014,.129,.12],.0044)
  egg(0xbf7c56,0,.1,.107,.012,.031,.015,9)
  egg(skinTone,0,.086,.116,.014,.011,.012)
  for(const s of [-1,1]){
    egg(0x854434,s*.011,.081,.114,.006,.004,.004,7)
    tube(0x6a3d34,[0,.059,.104],[s*.023,.061,.099],.0024)
    tube(0xa65b46,[0,.055,.104],[s*.018,.058,.101],.003)
  }
}

function guitar({panel,egg,tube,frame}){
  frame(instrument)
  const path=new T.Shape()
  path.moveTo(-.299,0)
  path.bezierCurveTo(-.299,.204,-.194,.228,-.085,.174)
  path.bezierCurveTo(.017,.126,.048,.173,.116,.148)
  path.bezierCurveTo(.182,.122,.18,.055,.18,0)
  path.bezierCurveTo(.18,-.055,.182,-.122,.116,-.148)
  path.bezierCurveTo(.048,-.173,.017,-.126,-.085,-.174)
  path.bezierCurveTo(-.194,-.228,-.299,-.204,-.299,0)
  const profile=path.getPoints(10)
  const plate=profile.map(p=>p.toArray()),under=-.113
  for(const tri of T.ShapeUtils.triangulateShape(profile,[])){
    panel(wood,tri.map(i=>[...plate[i],0]))
    panel(rosewood,tri.map(i=>[...plate[i],under]))
  }
  for(let i=1;i<plate.length;i++){
    const a=plate[i-1],b=plate[i]
    panel(0x522718,[[...a,under],[...b,under],[...b,0],[...a,0]])
    tube(ivory,[...a,.0004],[...b,.0004],.0022,.0022,4)
  }
  // Fine spruce grain, inlaid rosette, pickguard and mahogany bridge.
  for(let j=-23;j<=23;j++){
    const y=j*.007+.001*sin(j*2.35)
    const l=-.283+3.2*y*y,r=.163-2.7*y*y
    panel(j%2?0xc88044:0xe39854,[[l,y,.0004],[r,y,.0004],[r,y+.0011,.0004],[l,y+.002,.0004]])
  }
  panel(black,[[-.1,-.052,.001],[-.062,-.033,.001],[.064,-.013,.001],[.05,-.061,.001],[.014,-.092,.001],[-.062,-.12,.001],[-.091,-.098,.001]])
  const disk=(color,r,z)=>panel(color,Array.from({length:36},(_,i)=>[r*sin(i*PI/18),r*cos(i*PI/18),z]))
  disk(rosewood,.067,.0018);disk(gold,.064,.0022);disk(rosewood,.061,.0025)
  disk(ivory,.059,.0028);disk(0x201515,.054,.0031)
  panel(rosewood,[[-.16,-.073,.002],[-.132,-.07,.002],[-.118,0,.002],[-.132,.07,.002],[-.16,.073,.002]])
  tube(rosewood,[.08,0,-.033],[.467,0,-.022],.036,.022,14)
  panel(rosewood,[[.042,-.03,.004],[.49,-.023,.004],[.49,.023,.004],[.042,.03,.004]])
  tube(ivory,[-.131,-.035,.006],[-.131,.035,.006],.0023)
  tube(ivory,[.47,-.024,.007],[.47,.024,.007],.003)
  for(let i=1;i<=19;i++){
    const x=.47-.601*(1-2**(-i/12)),w=.023+.00034*i
    tube(0xb9a599,[x,w,.005],[x,-w,.005],.0011,.0011,4)
    if([3,5,7,9,12,15,17].includes(i))egg(ivory,x+.009,0,.005,.003,.003,.002,6)
  }
  panel(0x3a2220,[[.47,-.024,.004],[.52,-.042,.004],[.644,-.037,.004],[.655,0,.004],[.644,.037,.004],[.52,.042,.004],[.47,.024,.004]])
  tube(rosewood,[.482,0,-.021],[.636,0,-.021],.022,.023,10)
  for(let i=0;i<6;i++){
    const s=i<3?-1:1,x=.523+.044*Math.min(i,5-i),y=(i-2.5)*.009
    egg(ivory,-.143,y,.006,.003,.003,.003,6)
    tube(ivory,[-.143,y,.009],[.47,y*.72,.009],.00072,.00062,4)
    tube(0xc3b8ac,[.47,y*.72,.009],[x,s*.024,.009],.00064,.00064,4)
    tube(0xb6b1ac,[x,s*.024,-.004],[x,s*.048,-.004],.0035)
    egg(ivory,x,s*.024,.008,.005,.005,.005,7)
    egg(0xe7ded1,x,s*.049,-.004,.009,.006,.005,7)
  }
  frame(null)
}

function pickHand({tube,egg,panel}){
  tube(black,[-.345,1.218,.266],[-.306,1.192,.292],.064,.056,12)
  tube(0x111219,[-.326,1.205,.281],[-.302,1.19,.295],.064,.057,12)
  tube(skin,[-.306,1.19,.295],[-.212,1.146,.318],.047,.031,12)
  egg(skin,-.18,1.131,.317,.061,.04,.028,12,-.41)
  for(let i=0;i<4;i++){
    const y=1.093+i*.014,x=-.166+i*.007
    tube(skin,[x-.015,y+.016,.323],[x+.014,y,.33],.011,.009,8)
    tube(skin,[x+.014,y,.33],[x+.022,y-.004,.3],.009,.008,8)
    egg(skin,x+.022,y-.004,.299,.008,.008,.009,7)
  }
  tube(0xd7956a,[-.176,1.156,.332],[-.12,1.126,.311],.015,.011,9)
  egg(skin,-.12,1.126,.311,.012,.013,.013,7)
  panel(0x9d2224,[[-.135,1.116,.318],[-.116,1.136,.319],[-.108,1.112,.28]])
}

function fretHand({tube,egg,frame}){
  frame(instrument)
  egg(skin,.362,-.051,-.008,.046,.042,.04,10)
  tube(skin,[.355,-.037,-.03],[.386,.032,-.018],.016,.012,9)
  egg(skin,.386,.028,-.012,.013,.016,.014,8)
  for(let i=0;i<4;i++){
    const x=.336+i*.017,y=.009+.016*(i%2)
    tube(skin,[x,-.059,.012],[x-.006,-.028,.032],.012,.009,8)
    tube(skin,[x-.006,-.028,.032],[x-.011,y,.015],.01,.008,8)
    egg(skin,x-.011,y,.015,.009,.01,.009,7)
  }
}

function footShadow(root){
  const geometry=new T.CircleGeometry(1,20)
  const count=geometry.attributes.position.count
  const colors=new Float32Array(count*4)
  colors[3]=.55
  geometry.setAttribute('color',new T.BufferAttribute(colors,4))
  const shade=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  shade.rotation.x=-PI/2;shade.scale.set(.5,.33,1);shade.position.set(0,.046,.034)
  root.add(shade)
}

export function createYousef(scene,{x,z,yaw=0}){
  const root=new T.Group()
  root.name='يوسف · عزف حي'
  root.position.set(x,0,z);root.rotation.y=yaw
  scene.add(root)
  footShadow(root)
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const legs=part(root,material)
  jeans(legs);legs.finish()
  const hips=new T.Group(),top=new T.Group()
  hips.position.y=.924;top.position.y=-.924;root.add(hips);hips.add(top)
  const chest=part(top,material)
  jacket(chest);guitar(chest);chest.finish()
  const head=part(top,material)
  face(head)
  const neck=head.finish()
  neck.position.set(-.016,1.508,.035)
  const forearm=part(top,material,[-.346,1.218,.268])
  pickHand(forearm)
  const picking=forearm.finish()
  const hand=part(top,material)
  fretHand(hand)
  const chord=hand.finish()
  return function update(time,playing){
    const beat=time*PI*2*88/60
    const sway=sin(time*.89),breath=sin(time*1.79)
    hips.rotation.z=.013*sway+(playing?.014*sin(beat*.5):0)
    hips.rotation.y=.024*sin(time*.61)
    hips.scale.y=1+.004*breath
    neck.rotation.set(.09+.025*breath+(playing?.073*sin(beat-.44):0),
      -.102+.135*sin(time*.7),.178+.036*sway)
    picking.rotation.z=playing?.208*cos(beat)+.04*cos(beat*2+.67):.031*breath
    const shift=playing?.017*Math.tanh(5*sin(beat*.25)):0
    chord.position.set(shift*cos(guitarAngle),shift*sin(guitarAngle),0)
  }
}
