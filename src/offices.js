import * as T from 'three'
import {kit, seeded, surface} from './kit.js'
import {createPeople} from './people.js'
import emblem from './assets/emblem.jpg'

let medallion
function mountEmblem(group) {
  if(!medallion){
    const map = new T.TextureLoader().load(emblem)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    medallion = new T.Mesh(new T.CircleGeometry(.302,48),new T.MeshBasicMaterial({map}))
    medallion.position.set(0,.505,-.096)
  }
  group.add(medallion.clone())
}

// The reception area of each office is a ten metre bay. Keep the approach
// through the centre clear for the player and the route to the counter.
export function furnishOffice(group, materials, solid, kind) {
  const {box, beam, cyl, flat, face, shadow, done, origin} = kit(group, materials)
  const {wood, metal, lit, ao} = materials
  const finance = kind === 'finance'
  const random = seeded(finance ? 86 : 44)
  const side = finance ? 1 : -1
  const ink = finance ? 0x143e3d : 0x1b354f
  const deep = finance ? '#113634' : '#192e45'
  const accent = finance ? '#277c71' : '#326593'
  const brass = 0xd8ae6b, walnut = 0xaf8365, paper = 0xfaf8ef
  const chrome = 0xd2d0c6, steel = 0x53554f, black = 0x21252b
  const title = finance ? 'الشعبة المالية' : 'شعبة التسجيل'
  const english = finance ? 'FINANCE OFFICE' : 'STUDENT REGISTRATION'
  const sign = (w, h, paint) => new T.MeshBasicMaterial({map:surface(w,h,paint)})
  const nameplate = sign(1024,256,(g,w,h)=>{
    const grad = g.createLinearGradient(0,0,w,h)
    grad.addColorStop(0,deep)
    grad.addColorStop(.45,accent)
    grad.addColorStop(1,deep)
    g.fillStyle = grad
    g.fillRect(0,0,w,h)
    g.strokeStyle = '#ebcb8d'
    g.lineWidth = 4
    g.strokeRect(11,11,w-22,h-22)
    g.textAlign = 'center'
    g.font = 'bold 104px Vazirmatn, Tahoma, sans-serif'
    g.fillStyle = '#fff9e8'
    g.fillText(title,w/2,130)
    g.font = 'bold 44px Arial'
    g.fillStyle = '#f8d99e'
    g.fillText(english,w/2,207)
    for(const s of [-1,1]){
      g.beginPath()
      g.arc(w/2+437*s,h/2,7,0,Math.PI*2)
      g.fill()
    }
  })
  const guide = sign(512,704,(g,w,h)=>{
    g.fillStyle = '#f6f1e4'
    g.fillRect(0,0,w,h)
    g.fillStyle = deep
    g.fillRect(0,0,w,179)
    g.fillStyle = '#ddb273'
    g.fillRect(0,179,w,7)
    g.fillRect(0,674,w,30)
    g.textAlign = 'center'
    g.font = 'bold 29px Vazirmatn, Tahoma, sans-serif'
    g.fillText('كلية علوم الحاسوب',w/2,56)
    g.font = 'bold 52px Vazirmatn, Tahoma, sans-serif'
    g.fillStyle = '#fff'
    g.fillText(finance?'تسديد الرسوم':'تسجيل الطلبة',w/2,128)
    const steps = finance ? ['قدّم أمر الدفع','سدّد المبلغ المطلوب','استلم الوصل','سَلّمه لشعبة التسجيل']
                          : ['اختر الفرع الدراسي','قدّم المستمسكات','استلم أمر الدفع','راجع الشعبة المالية']
    steps.forEach((line,i)=>{
      const y = 267 + 106*i
      g.fillStyle = accent
      g.beginPath()
      g.arc(448,y,27,0,2*Math.PI)
      g.fill()
      g.fillStyle = '#fff'
      g.font = 'bold 28px Arial'
      g.fillText(String(i+1),448,y+10)
      g.font = 'bold 34px Vazirmatn, Tahoma, sans-serif'
      g.textAlign = 'right'
      g.fillStyle = deep
      g.fillText(line,392,y+10)
      g.textAlign = 'center'
      g.fillStyle = '#d2ccb9'
      if(i<3) g.fillRect(39,y+51,434,2)
    })
  })

  // A warm timber backdrop and a slim recessed name board.
  box(0,1.64,-4.83,4.75,3.28,.09,0x322621)
  for(let i=-22;i<=22;i++)
    box(i*.104,1.64,-4.759,.071,3.27,.061,i%3===0?walnut:0xbc9471,wood)
  for(const s of [-1,1]){
    box(2.397*s,1.64,-4.786,.062,3.28,.19,brass,metal)
    box(2.323*s,1.7,-4.71,.023,3.07,.02,0xffe3a6,lit)
  }
  face(0,2.26,-4.717,5.2,2.1,ao)
  box(0,2.39,-4.65,3.62,.94,.14,brass,metal)
  face(0,2.39,-4.578,3.56,.89,nameplate)
  box(0,.42,-4.42,4.74,.84,.73,0x634637,wood)
  box(0,.852,-4.42,4.81,.046,.77,0xd7a57a,wood)
  for(let i=-3;i<3;i++){
    const x = (i+.5)*.79
    box(x,.456,-4.037,.778,.72,.039,walnut,wood)
    box(x,.68,-4.002,.184,.023,.04,brass,metal)
  }
  solid(0,-4.45,4.8,.84)
  shadow(0,-4.09,6.7,1.47)

  function archive(x) {
    box(x,1.25,-4.48,1.6,2.5,.7,walnut,wood)
    box(x,1.524,-4.128,1.48,1.86,.016,0x382d24)
    const spines = [ink,0x6c3635,0x456264,0x4d5d6e,0x383837]
    for(let j=0;j<4;j++){
      const y = .587 + .469*j
      box(x,y,-4.022,1.51,.034,.263,0xcba77f,wood)
      const count = 9 + Math.floor(random()*6)
      for(let i=0;i<count;i++){
        const a = x-.658+i*.097
        const h = .33+.019*random()
        const spine = spines[(j+Math.floor(i/5))%spines.length]
        box(a,y+.017+h*.5,-4.014,.089,h,.205,spine)
        box(a,y+.241,-3.909,.064,.119,.009,paper)
        box(a,y+.203,-3.903,.064,.017,.005,j%2 ? brass : 0xc6ccce)
      }
    }
    shadow(x,-4.03,2.66,1.35)
    solid(x,-4.42,1.61,1)
  }
  archive(3.46*side)
  if(!finance) archive(-3.46*side)
  else {
    // Locking archive drawers distinguish the cashier's office.
    box(-3.5,.86,-4.36,1.32,1.72,.88,0x575e5f,metal)
    for(const x of [-3.811,-3.189]) for(let i=0;i<4;i++){
      const y = .28+.393*i
      box(x,y,-3.91,.597,.374,.039,0x979e9d,metal)
      box(x,y,-3.881,.218,.054,.039,0x303b41,metal)
      box(x,y+.101,-3.881,.153,.055,.029,paper)
    }
    shadow(-3.5,-4,2.36,1.37)
    solid(-3.5,-4.36,1.32,.98)
  }

  // Venetian zebra blinds filter the outside view. Fade the light cast onto
  // the floor in a single textured plane per window, no point lights needed.
  const lightPool = new T.MeshBasicMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    map:surface(192,256,(g,w,h)=>{
      const fade = g.createLinearGradient(0,0,0,h)
      fade.addColorStop(0,'#ffdda44a')
      fade.addColorStop(1,'#ffdda400')
      g.fillStyle = fade
      for(let i=0;i<15;i++) g.fillRect(20+i*1.3,i*18,147,11)
    })
  })
  origin(side*4.872,0,-side*Math.PI/2)
  for(const x of [-2.47,.13,2.73]){
    box(x,1.905,.021,2.27,2.055,.044,0xb7aba0)
    box(x,1.905,.059,2.17,1.967,.038,0xfff1cf,lit)
    box(x,1.9,.086,.041,1.97,.024,0xc2b29c)
    for(let j=0;j<11;j++){
      const y = 2.855-j*.179
      box(x,y,.112,2.254,.112,.021,j%3===0?0xa88661:0xb19570)
      box(x,y-.052,.125,2.254,.012,.012,0x836746)
    }
    box(x,2.951,.111,2.37,.111,.148,0xdfd6c5)
    box(x,.871,.123,2.37,.048,.24,0xf1e8df)
    flat(x,1.896,2.72,3.76,lightPool,.014)
  }
  origin()

  // Three suspended strips, ceiling trim, and a split unit over the queue.
  for(const z of [-2.68,.26,3.2]){
    box(0,3.318,z,9.7,.136,.466,0xe7e2d8)
    for(const x of [-2.32,2.32]){
      box(x,3.233,z,2.19,.075,.306,0xc3c1ba)
      box(x,3.187,z,2.13,.029,.265,0xfff9e9,lit)
    }
  }
  origin(-side*4.872,0,side*Math.PI/2)
  box(2.64,2.72,.136,1.63,.386,.262,0xe8e7db)
  box(2.64,2.628,.272,1.51,.095,.022,0x545454)
  for(const y of [2.596,2.63,2.663]) box(2.64,y,.293,1.49,.012,.036,0xd3cfc3)
  box(3.21,2.782,.272,.094,.03,.01,0x70d599,lit)
  box(1.354,2.754,.023,.99,.067,.044,0xe0ded5)
  box(.864,1.429,.023,.068,2.7,.044,0xe0ded5)
  box(-side*1.82,1.55,.038,1.298,1.773,.062,walnut,wood)
  face(-side*1.82,1.55,.072,1.23,1.691,guide)
  origin()

  // At the desk level a raised writing edge leaves a recessed work surface
  // on the other side. Keep the monitor beside the clerk's face in the FPS.
  const width = finance ? 4.14 : 4.68
  box(0,.445,-.258,width-.09,.89,.232,ink)
  box(0,.933,-.245,width,.079,.31,0xe1c5a2,wood)
  box(0,.796,-.67,width-.12,.051,.555,0xf4d6a8,wood)
  for(const s of [-1,1]){
    const x = s*(width/2-.42)
    box(x,.445,-.567,.747,.89,.76,walnut,wood)
    box(x,.455,-.125,.727,.88,.057,0xe3ba8b,wood)
    for(let i=-3;i<=3;i++) box(x+i*.097,.46,-.089,.034,.849,.019,walnut,wood)
    box(x-.38*s,.455,-.127,.028,.88,.047,brass,metal)
    box(x,.838,-.666,.79,.05,.551,0xe1c5a2,wood)
    for(const y of [.224,.471,.718]){
      box(x,y,-.957,.718,.22,.031,0xc49c77,wood)
      box(x,y,-.986,.196,.021,.061,chrome,metal)
    }
  }
  box(0,.104,-.133,width-.1,.071,.028,brass,metal)
  for(const s of [-1,1]) for(const i of [-1,0,1]){
    const length = i===0 ? .752 : .573
    box(s*(.36+length*.5),.505+i*.067,-.124,length,.014,.017,brass,metal)
  }
  mountEmblem(group)
  face(0,.482,-.123,1.07,1,ao)
  shadow(0,-.54,width*1.39,2.24)
  solid(0,-.52,width,.9)

  const monitorX = -.694*side
  box(monitorX,.835,-.593,.276,.023,.173,black)
  box(monitorX,.977,-.568,.074,.26,.045,steel,metal)
  box(monitorX,1.128,-.628,.61,.354,.058,black)
  box(monitorX,1.128,-.59,.345,.196,.046,0x34373a)
  for(let i=0;i<9;i++) box(monitorX+.027*i-.105,1.191,-.566,.013,.038,.006,black)
  box(monitorX,1.106,-.564,.058,.018,.006,chrome,metal)
  beam([monitorX-.12,1.051,-.566],[monitorX-.12,.82,-.474],.009,black,metal,true)
  box(monitorX,1.128,-.661,.576,.322,.012,ink,lit)
  box(monitorX,1.148,-.669,.315,.178,.006,0xa4babd,lit)
  for(let i=0;i<4;i++)
    box(monitorX,1.189-i*.031,-.675,.263,.012,.007,accent,lit)
  box(monitorX,.834,-.844,.425,.026,.142,black)
  for(let i=0;i<4;i++) box(monitorX,.849,-.896+i*.032,.407,.008,.021,steel)
  box(monitorX+.291,.845,-.827,.061,.042,.099,black)
  for(let i=0;i<2;i++){
    const x = side*(.59+i*.071)
    box(x,.843+i*.031,-.661,.315,.031,.22,paper)
    box(x,.859+i*.031,-.661,.322,.005,.227,i?0xc58e50:0x365c65)
  }
  cyl(.999*side,1.037,-.208,.054,.129,ink)
  for(let i=-1;i<=1;i++)
    beam([.999*side+i*.019,1.047,-.204],[.999*side+i*.053,1.199-i*.017,-.208],.011,i?black:brass,metal)
  // Receipt printer and stamp at finance, registration forms at intake.
  if(finance) {
    box(.49,1.038,-.205,.205,.13,.181,black)
    box(.49,1.108,-.2,.117,.012,.034,steel)
    box(.49,1.165,-.203,.09,.113,.004,paper)
    box(.42,1.06,-.11,.022,.009,.012,0x90e299,lit)
    cyl(.763,.994,-.22,.053,.045,0xb2271d)
    cyl(.763,1.059,-.22,.023,.09,black)
    cyl(.763,1.107,-.22,.04,.036,black)
  } else {
    box(.482,.987,-.238,.316,.029,.22,0x4f5356)
    box(.482,1.006,-.238,.296,.012,.209,paper)
    for(let i=0;i<4;i++)
      box(.5,1.014,-.274+i*.031,.198,.003,.004,0xacaa9f)
    box(.633,1.024,-.235,.009,.016,.178,ink)
  }

  // Lightweight forms for a bank of metal waiting seats.
  const benchZ = finance ? 2.36 : 2.64
  origin(-side*4.793,benchZ,side*Math.PI/2)
  for(const s of [-1,1]){
    box(s*1.12,.199,.403,.05,.39,.075,steel,metal)
    box(s*1.12,.045,.412,.095,.087,.532,chrome,metal)
  }
  box(0,.385,.381,2.933,.096,.091,steel,metal)
  for(let i=-2;i<=2;i++){
    const x = i*.604
    box(x,.445,.385,.576,.055,.482,chrome,metal)
    box(x,.476,.39,.533,.031,.437,ink)
    box(x,.706,.119,.571,.512,.058,chrome,metal)
    box(x,.719,.154,.515,.427,.039,ink)
    for(const s of [-1,1])
      beam([x+s*.211,.402,.373],[x+s*.211,.714,.079],.037,steel,metal)
  }
  shadow(0,.38,4.5,1.47)
  solid(-side*4.465,benchZ,.804,3.15)
  origin()

  // Tapered foliage shares one mesh and one material across both planters.
  const vertices = [], colors = [], leaves = new T.BufferGeometry()
  function plant(x,z,height) {
    shadow(x,z,1.32,1.32)
    solid(x,z,.5,.5)
    cyl(x,.23,z,.213,.46,0xc49b66)
    cyl(x,.438,z,.242,.085,0xf0dec6)
    cyl(x,.482,z,.21,.018,0x463829)
    for(let i=0;i<30;i++){
      const angle = i*2.4
      const dx = Math.sin(angle), dz = Math.cos(angle)
      const rise = height*(.5+random()*.5)
      const spread = .66-.46*rise/height+random()*.092
      const color = new T.Color([0x40714a,0x749346,0x425c36,0x749151][i%4])
      const point = (t,s) => {
        const radius = spread*t*t
        const w = .061*Math.sin(t*Math.PI)
        const y = .49+rise*Math.sin(t*1.78)-spread*t*t*.31
        colors.push(color.r*(t+.45),color.g*(t+.45),color.b*(t+.45))
        vertices.push(x+dx*radius+dz*w*s,y,z+dz*radius-dx*w*s)
      }
      for(let j=0;j<6;j++){
        const a = j/6, b = (j+1)/6
        point(a,-1); point(a,1); point(b,1)
        point(b,1); point(b,-1); point(a,-1)
      }
    }
  }
  plant(3.888*side,3.923,1.329)
  plant(-3.81*side,-2.831,1.17)
  leaves.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  leaves.computeVertexNormals()
  group.add(new T.Mesh(leaves,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})))

  const staff = createPeople(group)
  staff.stand(0,-1.35,0,finance?0:3)
  solid(0,-1.35,.56,.48)
  shadow(0,-1.35,1.13,.9)
  done()
  return time => staff.update(time)
}
