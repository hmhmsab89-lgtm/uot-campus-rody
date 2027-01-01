import * as THREE from 'three'

const PI = Math.PI, TAU = 2 * PI
const { sin, cos, atan2, acos, hypot } = Math
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const ease = x => x * x * (3 - 2 * x)
const clothes = [
  // Shirt, trousers, skin, hair or scarf, shoes, relative height
  [0xfaf9f3, 0x292831, 0xb77750, 0x241f1d, 0x292223, 1],
  [0xd7e4ef, 0x2c3645, 0xc58d65, 0x261f1c, 0x252531, 1.026],
  [0x272932, 0x47596b, 0xa06747, 0x1b1918, 0xeae5dc, .982],
  [0xeee7df, 0x312f35, 0xcf9575, 0x9f6460, 0x312a28, .927],
  [0x814b51, 0x392e36, 0xbb7e57, 0xe6dace, 0xe8e2d8, .959],
  [0xe6e2d7, 0x756c59, 0xc08560, 0x30221d, 0x4a362f, 1.006],
  [0x172b3c, 0x182638, 0xb67a56, 0xdbd8cb, 0x251e1d, .991],
  [0x302e34, 0x29282e, 0xb17556, 0x514849, 0x52312a, 1.067],
  [0x9ca7ad, 0x828e98, 0xbc815b, 0x403838, 0x2e2522, 1.012],
  [0xa2c7da, 0x2f3039, 0xd49b79, 0x1a2437, 0x3d3330, .949],
  [0x67bcbf, 0x22232d, 0xc58d6b, 0x5a362a, 0x36262b, .97],
  [0x576444, 0x344253, 0xaf714d, 0x271d19, 0xeae5dc, 1.021],
  [0xeeeae0, 0x434957, 0xbb805e, 0x211b1b, 0x3c2f2d, .998],
  [0xe1afa5, 0x403941, 0xe0ac91, 0x17243a, 0xeae5dc, .931],
  [0x212325, 0x343641, 0xad7353, 0x191615, 0xeae5dc, 1.015],
  [0x202e49, 0x97b5d1, 0xb87e62, 0x241e20, 0xeae5dc, 1.012],
  [0x202e49, 0x98b8d8, 0xe4a383, 0xb3b0bd, 0xeae5dc, .954],
  [0xdc3336, 0x233248, 0xbc835c, 0x37251e, 0xeae5dc, .984],
  [0x202e49, 0x91aece, 0x97553a, 0x24191a, 0xeae5dc, 1.018],
  [0x141518, 0x202124, 0xd39a79, 0x211a18, 0x17181b, .965] // Rody: black suit, wavy dark hair, full beard
]
const karrar=15, taiba=16, hoodie=17, ahmed=18, rody=19
export const studentLooks = Object.freeze({karrar,taiba,hoodie,ahmed,rody})
const veiled = [3,4,9,13,taiba]
const feminine = style => veiled.includes(style) || style===10
const geometries = new Map()
let sharedMaterial
// One atlas for the whole campus. Draw in millimetres relative to
// the eye line. The final tile holds the class sweater design and a small
// white swatch for all vertex-tinted garments.
const atlasRows=Math.ceil((clothes.length+1)/4)
function classEmblem(g){
  g.save()
  g.translate(768,(atlasRows-1)*256)
  g.fillStyle='#202e49';g.fillRect(0,0,256,256)
  g.fillStyle='#fff';g.fillRect(0,0,12,12)
  g.fillStyle='#fcf9f4'
  function polygon(points){
    g.beginPath()
    for(const [x,y] of points)g.lineTo(x,y)
    g.closePath();g.fill()
  }
  polygon([[72,86],[82,76],[115,76],[125,86],[125,103],[108,103],
    [108,92],[89,92],[89,139],[108,139],[108,128],[125,128],
    [125,145],[115,155],[82,155],[72,145]])
  polygon([[131,86],[141,76],[174,76],[184,86],[184,102],[167,102],
    [167,92],[148,92],[148,107],[174,107],[184,117],[184,145],
    [174,155],[141,155],[131,145],[131,129],[148,129],[148,139],
    [167,139],[167,123],[141,123],[131,113]])
  // Tilted mortarboard and tassel above the C.
  polygon([[56,64],[86,43],[118,44],[89,62]])
  polygon([[72,66],[90,64],[105,55],[109,72],[87,72],[76,80]])
  polygon([[59,64],[62,64],[62,83],[65,95],[56,95],[59,83]])
  g.textAlign='center'
  g.font='900 19px Arial';g.fillText('COMPUTER SCIENCE',128,178,212)
  g.font='bold 11px Arial';g.fillText('UNIVERSITY OF TECHNOLOGY',128,193,166)
  g.fillRect(23,188,18,2);g.fillRect(215,188,18,2)
  g.font='bold 10px Arial';g.fillText('C L A S S   O F   2 0 2 7',128,207)
  g.restore()
}
function characterMaterial(){
  if(sharedMaterial) return sharedMaterial
  const c=document.createElement('canvas')
  c.width=1024;c.height=256*atlasRows
  const g=c.getContext('2d')
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
  clothes.forEach(([, ,skin],style)=>{
    g.save()
    g.translate((style%4)*256+128,Math.floor(style/4)*256+128)
    g.fillStyle='#'+skin.toString(16);g.fillRect(-128,-128,256,256)
    const warm=feminine(style), elder=style>=6&&style<=8
    const beard=[1,5,11,14,karrar,ahmed,rody].includes(style)
    const brown=style===rody?'#261c1b':style===karrar?'#2c1e1c':warm?'#432721':'#392820'
    function glow(x,y,w,h,color){
      g.save();g.translate(x,y);g.scale(w,h)
      const grad=g.createRadialGradient(0,0,0,0,0,1)
      grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00')
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
    }
    function arc(x,y,cx,cy,u,v,color,width){
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,u,v)
      g.lineWidth=width;g.strokeStyle=color;g.stroke()
    }
    g.lineCap='round'
    glow(0,-36,85,75,style===ahmed?'#f2b18923':'#ffd6aa50')
    glow(0,74,86,40,'#61250d50')
    glow(0,82,18,12,style===ahmed?'#e0a58333':'#f5b18964')
    for(const s of [-1,1]){
      g.save();g.scale(s,1)
      glow(39,23,41,22,warm?'#b2414360':'#b8553538')
      glow(32,0,30,22,'#47201d84')
      glow(16,25,10,20,'#62302154')
      glow(9,37,6,3,'#461d16da')
      const slope=warm?4:2
      const w=warm?17:16
      // Almond-shaped eyelid, iris and catchlight.
      g.save();g.translate(32,0)
      g.beginPath();g.moveTo(-w,2)
      g.quadraticCurveTo(-1,-11,w,1-slope)
      g.quadraticCurveTo(1,11,-w,2)
      g.fillStyle='#e7dcd3';g.fill()
      g.save();g.clip()
      for(const [r,color] of [[6.6,'#39231a'],[5,style%2?'#613922':'#503221'],[3.7,'#1c1415']]){
        g.beginPath();g.arc(-1,-.6,r,0,TAU);g.fillStyle=color;g.fill()
      }
      glow(-1+s*2,-2,1.8,1.9,'#ffffffef')
      g.restore()
      arc(-w,2,-1,-11,w,1-slope,'#3a231e',warm?2.6:1.8)
      arc(-w,2,1,11,w,1-slope,'#613224a0',1)
      arc(-w,-4,0,-16,w,-5,'#652f2169',1.4)
      arc(-13,6,1,13,13,6,'#652f215f',1.3)
      if(elder) arc(-12,9,0,16,16,8,'#6b382641',1.5)
      g.restore()
      const arch=style===rody?12:warm?10:6+(style%3)
      g.beginPath();g.moveTo(12,-13)
      g.quadraticCurveTo(27,-17-arch,42,-17-arch*.43)
      g.lineTo(56,-11);g.quadraticCurveTo(44,-20,13,-10)
      g.closePath();g.fillStyle=style===6?'#776055':brown;g.fill()
      if(elder) arc(17,33,26,42,29,63,'#6f362855',1.7)
      if(beard){
        const shadow=g.createLinearGradient(0,28,0,96)
        shadow.addColorStop(0,'#271a1500');shadow.addColorStop(1,style===ahmed?'#261517ac':'#231a17ed')
        g.fillStyle=shadow;g.beginPath();g.moveTo(80,-14)
        g.quadraticCurveTo(58,40,34,46);g.quadraticCurveTo(29,72,-1,71)
        g.lineTo(-1,104);g.lineTo(100,105);g.fill()
      }
      g.restore()
    }
    if(elder)for(let i=0;i<2;i++)arc(-30,-40-i*6,0,-36-i*6,30,-40-i*6,'#7e473827',1)
    if(style===ahmed||style===taiba){
      // Open smile with a curved upper row of teeth.
      const w=style===ahmed?29:24
      g.fillStyle=warm?'#aa524f':'#804537'
      g.beginPath();g.moveTo(-w-3,52);g.quadraticCurveTo(0,53,w+3,52)
      g.quadraticCurveTo(0,89,-w-3,52);g.fill()
      g.fillStyle='#3e1d1b'
      g.beginPath();g.moveTo(-w,54);g.quadraticCurveTo(0,59,w,54)
      g.quadraticCurveTo(0,79,-w,54);g.fill()
      g.fillStyle='#fff4e1'
      g.beginPath();g.moveTo(-w+4,55);g.quadraticCurveTo(0,58,w-4,55)
      g.quadraticCurveTo(0,69,-w+4,55);g.fill()
      if(style===ahmed)arc(-44,47,-36,48,-31,58,'#603225',1.3)
    }else{
      const smile=warm?4:style%5
      arc(-21,60-smile,0,68,21,60-smile,warm?'#a94245':'#985442',warm?6:4)
      arc(-21,60-smile,0,62,21,60-smile,'#68362d',2.3)
    }
    if(beard||style===7||style===12){
      for(const s of [-1,1]){
        arc(2*s,51,15*s,50,24*s,56,style===7?'#553e34':brown,5)
        arc(4*s,48,20*s,47,25*s,60,'#41272185',2)
      }
    }
    g.restore()
  })
  classEmblem(g)
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  sharedMaterial=new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.82})
  return sharedMaterial
}

// A single, vertex-coloured skinned mesh per student. All dimensions in metres.
function buildStudent(style, material) {
  const [shirt, pants, skin, hair, shoe, scale] = clothes[style]
  const scarf = veiled.includes(style), woman = feminine(style)
  const suit = (style>=6 && style<=10)||style===rody
  const cs = style===karrar || style===taiba || style===ahmed
  const jacket = style===karrar || style===hoodie || style===ahmed
  const tee = style===11 || style===14 || jacket
  const long = scarf || style === 5 || suit || jacket
  const bag = style === 1 || style === 5
  const positions = [], colours = [], weights = [], joints = [], faces = [], uvs = []
  const bones = []
  function joint(parent, x, y, z = 0) {
    const bone = new THREE.Bone()
    bone.position.set(x, y, z)
    bone.num = bones.push(bone) - 1
    parent?.add(bone)
    return bone
  }
  const hip = joint(null, 0, .927), chest = joint(hip, 0, .105)
  const head = joint(chest, 0, .47)
  const limbs = [-1, 1].map(s => {
    const thigh = joint(hip, .097*s, 0)
    const calf = joint(thigh, 0, -.426)
    const foot = joint(calf, 0, -.415)
    const upper = joint(chest, .205*s, .39)
    const arm = joint(upper, .043*s, -.294)
    return {s, thigh, calf, foot, upper, arm}
  })
  function bind(geo){
    const mesh = new THREE.SkinnedMesh(geo,material)
    mesh.add(hip)
    mesh.bind(new THREE.Skeleton(bones))
    mesh.receiveShadow = true
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,.89,0),1.1)
    const width = woman ? .944 : style===7 ? 1.126 : suit ? 1.05 : style===11 ? 1.07 : 1
    mesh.scale.set(scale*width, scale, scale)
    return {mesh, hip, chest, head, limbs, scale}
  }
  if(geometries.has(style)) return bind(geometries.get(style))
  const rgb = new THREE.Color()
  // Each row describes a cross-section [height, half-width, half-depth, z, x, shade].
  // The joint may be a function returning the two bones and their blend.
  function form(bone, colour, rows, sides = 12, alter, portrait=false, emblem=false) {
    const base = positions.length / 3
    rgb.setHex(colour)
    rows.forEach(([y, w, d, z = 0, x = 0, shade = 1], i) => {
      const [a, b, mix] = typeof bone === 'function' ? bone(y) : [bone, bone, 0]
      for (let j = 0; j < sides; j++) {
        const t = TAU * j / sides
        const p = [x + w * sin(t), y, z + d * cos(t)]
        alter?.(p, t, i, w, d)
        positions.push(...p)
        if(portrait) {
          const angle=t-.45*sin(t)
          const u=clamp((angle>PI?angle-TAU:angle)*.32+.5,.05,.95)
          // The seam falls beneath the hair at the back of the neck.
          const v=cos(angle)<-.86?.06:clamp(.5+(1.623-p[1])/.256,.05,.95)
          uvs.push((style%4+u)/4,1-(Math.floor(style/4)+v)/atlasRows)
        } else if(emblem){
          const angle=t>PI?t-TAU:t
          const u=clamp(.5+angle*.49,.06,.94)
          // Pin the UV seam to a plain strip across the back of the shirt.
          const v=Math.abs(angle)>2?.06:clamp((1.401-y)/.36,.06,.94)
          uvs.push((3+u)/4,(1-v)/atlasRows)
        } else uvs.push(774/1024,250/(256*atlasRows))
        const drape = scarf && bone === trunk && y < .88
        joints.push(a.num, drape ? limbs[Number(p[0]>0)].thigh.num : b.num, 0, 0)
        const f = drape ? clamp((.88-y)*9) * clamp(Math.abs(p[0])*14) : mix
        weights.push(1-f, f, 0, 0)
        const light = shade * (.96 + .04 * cos(2*t))
        colours.push(rgb.r*light, rgb.g*light, rgb.b*light)
        if (i) {
          const u = base + (i-1)*sides + j, v = u-j + (j+1)%sides
          faces.push(u,v,u+sides, v,v+sides,u+sides)
        }
      }
    })
    const top = base + sides * (rows.length - 1)
    for (let j = 1; j < sides - 1; j++) {
      faces.push(base,base+j+1,base+j, top,top+j,top+j+1)
    }
  }
  function oval(bone, colour, x, y, z, w, h, d, n = 8) {
    form(bone, colour, [-1.48,-.79,0,.79,1.48].map(t =>
      [y+sin(t)*h, w*cos(t), d*cos(t), z, x]), n)
  }
  function piping(bone, colour, points, r){
    for(let i=1;i<points.length;i++){
      const start=points[i-1],end=points[i]
      const d=new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize()
      const u=new THREE.Vector3(Math.abs(d.y)>.98?1:0,Math.abs(d.y)>.98?0:1,0)
        .cross(d).normalize().multiplyScalar(r)
      const v=u.clone().cross(d)
      form(bone,colour,[[0,0,0],[1,0,0]],6,(p,t,j)=>{
        const c=j?end:start
        p[0]=c[0]+u.x*sin(t)+v.x*cos(t)
        p[1]=c[1]+u.y*sin(t)+v.y*cos(t)
        p[2]=c[2]+u.z*sin(t)+v.z*cos(t)
      })
    }
  }
  const trunk = y => [hip,chest,clamp((y-.965)*5)]
  const neck = y => [chest,head,clamp((y-1.48)*13)]

  for (const {s, thigh, calf, foot, upper, arm} of limbs) {
    const x = .097*s
    const leg = y => y > .785 ? [thigh, hip, clamp((y-.785)/.18)]
      : [calf, thigh, clamp((y-.426)/.15)]
    const wide = style===taiba ? .018 : scarf ? .011 : cs ? .01 : 0
    form(leg, pants, [
      [.088,.067+wide,.075,.002,x,.65], [.117,.072+wide,.089,.002,x],
      [.133,.065+wide,.074,.001,x,.75], [.171,.066+wide,.078,-.005,x],
      [.332,.071+wide,.086,-.007,x], [.452,.071,.077,-.002,x,.87],
      [.51,.075,.085,.004,x], [.562,.077,.084,.002,x,.85],
      [.71,.087,.096,0,x], [.801,.093,.106,0,.091*s],
      [.884,.099,.112,-.006,.083*s], [.962,.092,.105,0,.076*s]
    ],12,(p,t,i) => {
      if (scarf && i>=8) {
        const shrink = i===8 ? .96 : .67
        p[0]*=shrink
        p[2]*=shrink
      }
      if (!scarf && i>=8 && sin(t)*s<0) p[2]*=1-.55*sin(t)*s
    })
    const sole = shoe === 0xeae5dc || style === 4 ? 0xe9e6df : 0x18171b
    form(foot, sole, [[.004,.054,.128,.05,x],[.03,.057,.132,.05,x]], 12)
    form(foot, shoe, [
      [.027,.056,.13,.05,x,.8],[.053,.057,.128,.05,x],
      [.073,.053,.11,.034,x], [.112,.047,.071,.003,x],
      [.129,.042,.057,-.002,x,.42]
    ])
    for (let i = 0; i < 3; i++) {
      oval(foot, sole, x, .075+i*.009, .123-i*.017, .032, .0025, .005, 6)
    }

    const sleeve = y => [arm, upper, clamp((y-1.064)/.12)]
    const a = s*.252
    const forearm = [
      [.87,.031,.035,0,a], [.942,.036,.042,.004,a],
      [1.058,.046,.053,0,a], [1.124,.045,.05,0,a],
      [1.19,.05,.055,0,.24*s], [1.245,.052,.057,0,.234*s]
    ]
    if (!long) form(sleeve, skin, forearm)
    form(sleeve, shirt, [
      ...(long ? [[.86,.038,.045,.002,a,.77],[.897,.038,.046,.002,a],
        [.919,.047,.052,0,a,.8],[1.04,.052,.062,0,a],
        [1.093,.057,.059,-.005,a,.8],[1.145,.054,.058,0,.248*s]] :
        [[1.215,.06,.069,0,.24*s,.75],[1.247,.062,.069,0,.236*s]]),
      [1.359,.063,.078,0,.218*s],[1.408,.065,.082,0,.199*s],
      [1.449,.057,.069,.002,.185*s],[1.468,.034,.044,0,.17*s]
    ])
    form(arm, skin, [
      [.769,.016,.036,.003,a,.8],[.794,.021,.043,.004,a],
      [.815,.021,.041,.001,a],[.841,.023,.036,0,a],
      [.868,.029,.034,0,a],[.891,.031,.036,0,a]
    ], 8)
    for(let i=0;i<4;i++){
      const z = .031-i*.017, tip = [.733,.725,.73,.742][i]
      form(arm,skin,[[tip,.006,.007,z,a-.013*s,.77],
        [tip+.018,.01,.008,z,a-.004*s],[.798,.013,.01,z,a]],6)
    }
    oval(arm, skin, .239*s,.805,.04, .014,.033,.015)
    if(jacket || style===taiba){
      form(arm,cs?0x18243c:0xa71e2c,[[.85,.038,.045,0,a],[.909,.043,.049,0,a]])
      if(s===1&&(style===karrar||style===taiba)){
        const metal=style===karrar?0xc8cad4:0xe8c990
        form(arm,metal,[[.839,.035,.041,0,a],[.866,.039,.044,0,a]])
        oval(arm,metal,a+.032,.852,.016,.012,.026,.027)
        oval(arm,0x242332,a+.041,.852,.016,.007,.02,.021)
        oval(arm,metal,a+.047,.855,.016,.003,.01,.002)
      }
    }
    if(suit){
      form(arm,style===rody?0x1b1b1d:0xeeeae1,[[.846,.035,.039,0,a],[.87,.036,.042,0,a]],10)
      for(let i=0;i<3;i++)oval(arm,0x393539,a+.037*s,.874+.017*i,-.007,.003,.005,.005,6)
    }
    if (s === 1 && !long) {
      form(arm, 0x29282b, [[.879,.033,.039,0,a],[.902,.034,.04,0,a]], 10)
      oval(arm,0x858488,a+.032,.89,0,.006,.017,.017)
    }
  }
  // Waist, shirt, collar and placket.
  if(!scarf) {
    form(hip, pants, [[.848,.135,.069,0,0,.85],[.919,.176,.113],
      [.998,.16,.113]],16)
    if(!suit&&!tee){
      form(hip, 0x312621, [[.96,.172,.118],[1.004,.168,.115]],16)
      oval(hip,0x918474,0,.982,.117,.026,.016,.004)
    }
  }
  form(trunk, cs?0xffffff:shirt, [
    ...(suit ? [[.855,.193,.145,.004,0,.75],[.88,.193,.145,.004],[.966,.182,.123,.004]] :
      scarf ? [[.735,.211,.162,.004,0,.77],[.835,.202,.156],[.91,.191,.133]] :
      tee ? [[.915,.181,.138,0,0,.86],[.966,.179,.13]] : []),
    [1,suit||tee?.18:.164,suit||tee?.125:.115,0,0,suit||tee?.98:.75], [1.026,.176,.124],
    [1.068,.17,.12,0,0,.89],[1.155,.166,.116],
    [1.301,.192,.126,.005], [1.404,.218,.118],
    [1.449,.202,.099],[1.488,.089,.08,.004]
  ],cs?24:16,undefined,false,cs)
  form(neck, skin, [[1.435,.068,.069],[1.529,.058,.061,0,0,.63],[1.596,.066,.069]])
  const inset = style===rody?0x101112:style===8 ? 0x23242e : style===7 ? 0xf0dbbe : 0xf5f3ed
  if(!scarf&&!cs)form(chest, suit?inset:shirt, [[1.456,.084,.091],[tee?1.476:1.51,.079,.081]],16)
  if (suit) {
    const trim = new THREE.Color(shirt).multiplyScalar(1.37).getHex()
    const tie = style===6 ? 0x163855 : style===7 ? 0xb88860 : 0xbac0cd
    if(!scarf)form(chest,inset,[
      [1.146,.009,.006,.125],[1.293,.053,.011,.136],
      [1.401,.082,.015,.124],[1.464,.069,.023,.094],[1.492,.043,.014,.071]
    ],12,(p,t)=>{p[2]-=.019*sin(t)**2})
    if(!woman&&style!==rody){
      form(chest,tie,[[1.15,.006,.004,.135],[1.253,.023,.006,.149],
        [1.335,.022,.012,.149],[1.432,.013,.017,.134],[1.48,.014,.018,.099]],8)
      form(chest,tie,[[1.445,.012,.008,.13],[1.476,.022,.016,.115],
        [1.486,.017,.011,.109]],8)
      if(style===7)oval(chest,0xe4bf79,.006,1.297,.161,.022,.003,.003)
    }
    for(const s of [-1,1]){
      if(!scarf) form(chest,inset,[[1.411,.002,.006,.131,.05*s],
        [1.461,.025,.022,.106,.043*s],[1.504,.021,.017,.077,.039*s]],6)
      form(chest,trim,[
        [1.114,.003,.006,.121,.009*s,.68],[1.281,.031,.016,.123,.073*s],
        [1.39,.042,.022,.104,.117*s],[1.408,.023,.02,.103,.098*s,.72],
        [1.424,.041,.019,.092,.109*s],[1.458,.027,.015,.071,.089*s],
        [1.488,.015,.011,.051,.077*s]
      ],8,(p,t,j,w)=>{p[2]-=s*sin(t)*w*.52})
      form(trunk,trim,[[.998,.045,.006,.096,.112*s,.72],[1.024,.046,.007,.097,.111*s]],8,
        (p,t)=>{p[2]-=s*sin(t)*.038})
    }
    for(const y of [1.113,1.024])oval(trunk,0x242129,0,y,.13,.008,.008,.005)
    if(style!==rody)oval(chest,style===7?0xf1bf62:0xa2a29e,.115,1.427,.118,.011,.011,.004)
    if(style===8)form(chest,0x623533,[[1.338,.03,.008,.108,.14],
      [1.364,.025,.008,.106,.14],[1.377,.004,.006,.095,.151]],8)
    form(chest,trim,[[1.331,.035,.011,.094,.136],[1.343,.035,.014,.094,.136]],8,
      (p,t)=>{p[2]-=sin(t)*.019})
  } else if (!scarf && !tee) {
    for (const s of [-1,1]) {
      form(chest, shirt, [[1.403,.002,.003,.124,.065*s,.91],
        [1.464,.036,.018,.09,.048*s],[1.502,.023,.015,.063,.04*s]], 6)
    }
    for(let i=0;i<5;i++) {
      const z = [.122,.118,.129,.132,.117][i]
      oval(trunk, style === 2 ? 0x53525a : 0xa9a39b,0,1.052+.09*i,z,.005,.005,.003,6)
    }
    if(style===12){
      for(let i=0;i<46;i++){
        const t = i*TAU/46
        const line = [[1.026,.177,.125,0],[1.068,.171,.122,0],[1.155,.168,.118,0],
          [1.301,.194,.128,.005],[1.404,.22,.12,0],[1.449,.204,.101,0],[1.481,.09,.082,.004]]
        form(trunk,0x85796e,line.map(([y,w,d,z])=>[y,.001,.001,d*cos(t)+z,w*sin(t)]),4)
      }
    }
  } else if(cs){
    // White button-down collar and ribbed navy crew neckline.
    form(chest,0xf7f7fc,[[1.43,.066,.087,.015],[1.48,.084,.079,.011],
      [1.514,.067,.068,.002,0,.83]],16)
    form(chest,0x17233b,[[1.415,.103,.114,.004],[1.449,.108,.109]],16,
      (p,t)=>{p[1]+=.017*(1-Math.max(0,cos(t)))})
    oval(chest,0xe6d1ac,0,1.478,.094,.005,.005,.004)
    for(const s of [-1,1]){
      form(chest,0xfffbfa,[[1.394,.002,.004,.121,.086*s,.92],
        [1.449,.031,.012,.099,.07*s],[1.483,.041,.014,.081,.043*s],
        [1.514,.019,.009,.052,.047*s]],8,(p,t)=>{p[2]-=.022*s*sin(t)})
    }
    if(!scarf)form(hip,0x19263f,[[.894,.183,.14],[.937,.185,.138]],16)
  } else if(style===hoodie){
    // Folded hood behind the neck, drawstrings and pouch pocket.
    form(chest,0xb31f2d,[[1.242,.056,.033,-.115],[1.346,.137,.058,-.113],
      [1.439,.16,.073,-.081],[1.506,.122,.071,-.058],[1.522,.088,.051,-.054]],16)
    form(chest,shirt,[[1.404,.072,.087,.024],[1.451,.149,.122,.008],
      [1.503,.128,.106,-.008],[1.516,.074,.07,-.008]],16,
      (p,t)=>{p[1]-=.054*Math.max(0,cos(t))**3})
    form(trunk,0xb82430,[[.954,.127,.037,.106],[1.013,.13,.043,.096],
      [1.113,.074,.023,.108],[1.136,.07,.021,.105]],12)
    form(hip,0xa71e2c,[[.909,.178,.139],[.947,.183,.14]],16)
    for(const s of [-1,1]){
      const tip=1.258+.025*s
      oval(chest,0x84202b,.043*s,1.421,.129,.009,.009,.005)
      piping(chest,0xfff0df,[[.043*s,1.423,.132],[.047*s,1.333,.14],[.042*s,tip,.14]],.004)
      form(chest,0x282533,[[tip-.02,.005,.005,.14,.042*s],[tip,.005,.005,.14,.042*s]],6)
    }
  } else if(style===13){
    for(const s of [-1,1]) for(let i=0;i<4;i++){
      const x=s*(.056+.02*i), y=1.118+i*.047
      for(let j=0;j<5;j++)oval(chest,0xf4ded4,x+.021*cos(TAU*j/5),y+.021*sin(TAU*j/5),.124-.01*i,.007,.007,.005,6)
    }
  } else if(style===14) {
    // Small turquoise pocket print.
    form(chest,0x2b736c,[[1.275,.039,.004,.119,.092],[1.343,.039,.004,.117,.092]],8,
      (p,t)=>{p[2]-=.014*sin(t)})
  }
  if (style===0 || style===2) {
    // Blue lanyard and small visitor-size ID holder.
    for (const s of [-1,1]) {
      form(chest,0x203d64,[
        [1.232,.008,.004,.136,.002*s],[1.341,.008,.004,.137,.039*s],
        [1.435,.008,.004,.107,.079*s],[1.484,.008,.004,.026,.084*s]
      ],6)
    }
    form(chest,0xeae6dc,[[1.148,.034,.004,.135],[1.23,.034,.004,.135]],8)
    form(chest,0x234466,[[1.213,.034,.005,.136],[1.235,.034,.005,.136]],8)
    oval(chest,0x7394a9,-.01,1.191,.14,.012,.017,.002)
    oval(chest,0x485f70,0,1.16,.14,.023,.002,.002)
  }
  if (bag) {
    const pack = style === 1 ? 0x21283b : 0x543729
    form(chest,pack, [
      [.98,.102,.063,-.204,0,.6],[1.013,.153,.102,-.209],
      [1.153,.158,.107,-.203],[1.352,.15,.097,-.191],
      [1.42,.114,.077,-.166],[1.448,.072,.059,-.147]
    ],16)
    form(chest,pack, [[1.029,.101,.047,-.288],[1.07,.12,.061,-.28],
      [1.188,.121,.065,-.273],[1.211,.099,.051,-.268]])
    oval(chest,0xb29871,0,1.152,-.337,.028,.018,.005)
    for(const s of [-1,1]) {
      form(chest,pack,[
        [1.112,.015,.022,-.121,.139*s],[1.164,.02,.043,-.053,.174*s],
        [1.231,.021,.034,.018,.178*s],[1.323,.024,.018,.091,.133*s],
        [1.427,.024,.019,.083,.12*s],[1.471,.023,.069,.009,.123*s],
        [1.482,.018,.036,-.003,.123*s]
      ],8)
    }
  }

  // Increase tessellation toward the nose, and recess the eye sockets.
  // The arc-length mapping keeps the expressions stable as heads turn.
  const jaw=woman?.88:suit?1.09:1
  form(head, 0xffffff, [
    [1.518,.029*jaw,.032,.061,0,.69],[1.532,.047*jaw,.055,.048],
    [1.548,.064*jaw,.074,.029],[1.563,.071*jaw,.085,.023],
    [1.581,.077,.091,.014],[1.587,.079,.093,.012],
    [1.595,.08,.093,.013],[1.608,.083,.095,.013],
    [1.624,.083,.096,.01,0,.93],[1.637,.083,.099,.01],
    [1.647,.082,.1,.009],[1.679,.081,.096,.003],
    [1.709,.073,.086,.002],[1.728,.051,.065,.003],
    [1.737,.022,.034,.002]
  ],36,(p,t,i,extent,depth)=>{
    const angle=t-.45*sin(t)
    p[0]=extent*sin(angle)
    p[2]+=depth*(cos(angle)-cos(t))
    if(cos(angle)<=0)return
    const x=Math.abs(p[0])
    p[2]+=[0,0,0,0,.002,.014,.024,.016,.01,.006,0,0,0,0,0][i]
      * Math.exp(-((x/.012)**2)) * (woman?.83:1)
    if(i===8) p[2]-=.003*Math.exp(-(((x-.032)/.017)**2))
  },true)
  if(!scarf) for(const s of [-1,1]){
    oval(head,skin,.082*s,1.603,.002,.014,.028,.016)
    oval(head,style===ahmed?0x533126:0x965839,.092*s,1.605,.004,.004,.016,.011)
  }
  if(style===ahmed){
    // Thin gold frame with dark lenses, sweeping from the bridge to the temples.
    const brass=0xe1b874
    piping(head,brass,[[-.011,1.63,.126],[0,1.637,.127],[.011,1.63,.126]],.0017)
    for(const s of [-1,1]){
      const rim=[[.01,1.633,.126],[.019,1.638,.124],[.054,1.637,.112],
        [.069,1.632,.102],[.067,1.609,.103],[.058,1.601,.109],
        [.028,1.601,.121],[.014,1.608,.125],[.01,1.633,.126]]
      form(head,0x171824,[[1.601,.015,.004,.114,.043*s,.5],
        [1.608,.026,.005,.114,.04*s],[1.632,.029,.005,.114,.039*s],
        [1.638,.018,.004,.116,.037*s,1.7]],12,
        (p,t,i,w)=>{p[2]-=.39*w*sin(t)*s})
      piping(head,brass,rim.map(([x,y,z])=>[x*s,y,z]),.0014)
      piping(head,brass,[[.068*s,1.628,.104],[.081*s,1.627,.072]],.0031)
      piping(head,0x211a1a,[[.081*s,1.627,.072],[.089*s,1.62,.004]],.0024)
      piping(head,0x454558,[[.018*s,1.631,.126],[.031*s,1.633,.123]],.0014)
    }
  }else if([8,10,11,14].includes(style)){
    const tint=style===8?0x634f3d:0x241f24
    const rim=style===8?.0013:.0021
    piping(head,tint,[[-.013,1.63,.12],[0,1.633,.121],[.013,1.63,.12]],rim)
    for(const s of [-1,1]){
      const wire=[[.012,1.635,.121],[.032,1.638,.119],[.061,1.635,.103],
        [.058,1.611,.104],[.049,1.606,.109],[.026,1.606,.117],[.015,1.613,.12],[.012,1.635,.121]]
      piping(head,tint,wire.map(([x,y,z])=>[x*s,y,z]),rim)
      piping(head,tint,[[.061*s,1.632,.104],[.078*s,1.631,.072],[.089*s,1.628,.003]],rim)
      if(style===10) form(head,0x362c2a,[
        [1.604,.016,.004,.112,.038*s,.43],[1.612,.023,.004,.112,.037*s,.61],
        [1.635,.025,.005,.112,.036*s],[1.638,.017,.004,.112,.036*s,1.5]
      ],12,(p,t)=>{p[2]-=.009*sin(t)*s})
    }
  }
  if (scarf) {
    // Draped hood. Advance the lower border towards the chin at the front.
    form(head,hair, [
      [1.477,.088,.085,-.011,0,.71],[1.542,.103,.116,0],
      [1.64,.107,.126,0],[1.72,.094,.106,0],
      [1.767,.058,.065,0],[1.78,.012,.012]
    ],24,(p,t,i) => {
      if(i<3) p[1] += Math.pow(Math.max(0,cos(t)),4) * [.209,.15,.069][i]
      p[2]+=.0027*cos(9*t+i*.76)
    })
    if(style===taiba){
      // Narrow folds tucked under the chin and swept over the left shoulder.
      form(neck,hair,[[1.457,.096,.056,.067,.063,.79],
        [1.483,.137,.062,.057,.056],[1.51,.121,.08,.041,.028],
        [1.533,.093,.104,.012,0,.78],[1.555,.084,.106,.003]],20,
        (p,t,i)=>{p[1]-=.029*sin(t)+.008*sin(3*t+i*.22)})
      for(let i=0;i<3;i++){
        piping(chest,i===1?0x9b98aa:0xcac6d3,
          [[-.052,1.505+i*.011,.104],[-.01,1.473+i*.015,.117],
            [.081,1.448+i*.016,.126],[.173,1.432+i*.013,.086]],.006)
      }
    }else{
      const tail=style===13 || style===9
      form(neck,hair,[
      ...(tail?[[1.065,.041,.019,.128,-.074,.77],[1.213,.04,.025,.145,-.067]]:[]),
      [1.31,.028,.024,.14,tail?-.059:.046,.75],[1.397,.143,.137,.03],
      [1.455,.158,.14,.017],[1.488,.121,.114,.004,0,.78],
      [1.516,.101,.117,.003],[1.55,.086,.107,.001,0,.79]
    ],20,(p,t,i) => {
      p[2]+=.006*sin(6*t+i*.49)
      p[1] += i < 4 ? .025 * sin(2*t) : -.013*cos(t)
      })
    }
  } else if(style===ahmed){
    // Close-cropped hair with a high fade and a short goatee.
    form(head,0x53302b,[[1.625,.083,.097,-.002,0,1.95],
      [1.66,.085,.103,-.002,0,1.25],[1.696,.082,.096,0,0,.58],
      [1.723,.068,.076,0,0,.45],[1.74,.048,.055,0,0,.31],
      [1.746,.019,.024,0,0,.25]],28,(p,t,i)=>{
      if(i<3)p[1]+=Math.max(0,cos(t))*[.068,.046,.016][i]
    })
    form(head,hair,[[1.507,.024,.023,.067],[1.518,.038,.033,.066],
      [1.532,.046,.034,.067],[1.541,.037,.024,.08]],16)
  } else {
    const fade=style===11 || style===14 || style===karrar
    const comb=style===6||style===8
    const curls=style===1||style===12||style===karrar||style===rody
    form(head,hair, [
      [fade?1.595:1.565,.065,.081,-.007,0,fade?2.8:.72],[1.623,.086,.107,-.004,0,fade?2:1],
      [1.67,.09,.112,-.003],[1.725,.082,.101],
      [1.75,.062,.079,.012,.012],[1.765,.021,.032,.009,.015]
    ],24,(p,t,i) => {
      if (i<3) {
        const front = Math.pow(clamp(cos(t)+.06),.78)
        p[1] += front * [fade?.077:.113,.067,.031][i]
        if (!i) p[2]+=.027*front
      }
      if(i>1) p[1]+=.003*cos(7*t+style)+.007*cos(t+.9*style)
      if(i>2 && comb) p[1]-=.012
      if(i===0 && comb) p[1]+=.013*Math.sin(3*t)**2
      if (i>2 && style===2) p[1] -= .012
      if (i>1 && style===1) p[1] += .008*sin(3*t)+.011
      if (i>1 && style===5) p[1] += .01*sin(t-.56)
      if(style===rody&&i>1){p[1]+=.035*Math.max(0,1-i/7)+.012*sin(6*t+2*i);p[0]*=1.09;p[2]*=1.06}
    })
    if(style===10){
      for(let i=-6;i<=6;i++){
        const t=i*.286
        const x=.085*sin(t),z=-.091*cos(t)
        const tint = i%3===0?0x744934:hair
        form(head,tint,[
          [1.371+.035*cos(5*t),.013,.023,z*1.49,x*1.46,.61],
          [1.442,.027,.054,z*1.39,x*1.33],
          [1.51,.034,.037,z*1.27,x*1.18,.81],
          [1.575,.026,.043,z*1.16,x*1.22],
          [1.646,.027,.035,z,x,.76],
          [1.705,.026,.034,z*.84,x*.83],
          [1.751,.031,.02,z*.61,x*.47]
        ],7)
      }
    } else {
      // Short, swept strands break the hairline and the silhouette at the temples.
      for(let i=-4;i<=4;i++){
        const x=i*.017, lift=1-(i/5)**2
        const h=comb?-.012:curls?.013+.006*sin(i*4):0
        const tint = new THREE.Color(hair).multiplyScalar(.85+.087*((i+style+5)%4)).getHex()
        form(head,tint,[
          [1.686+.007*sin(i+style),.006,.012,.098*lift,x,.78],
          [1.718,.016,.028,.079*lift,x],
          [1.743+h,.019,.038,.068*lift,x*.93+.006],
          [1.76+h,.017,.038,.034*lift,x*.8+.013],
          [1.767+h,.006,.014,-.008,x*.68+.013]
        ],7,(p,t,j)=>{
          p[1]-=.029*(1-lift)
          if(comb) p[0]+=.009*(2-j)
          if(curls)p[2]+=.009*sin(i*3+j)
        })
      }
    }
    if(style===rody){
      for(let i=0;i<13;i++){const t=TAU*i/13;oval(head,i%3===0?0x292120:hair,.070*sin(t),1.751+.014*cos(3*t),.061*cos(t),.041,.034,.045,10)}
    }
    if(style===1 || style===5 || style===11 || style===14 || style===karrar || style===rody) {
      form(head,hair,[[1.509,.039,.04,.062],[1.525,.056,.066,.043],
        [1.55,.069,.081,.029],[1.593,.079,.077,.01]],18,(p,t,i) => {
        if(i===3) p[1]-=.05*Math.max(0,cos(t))
      })
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours,3))
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  geometries.set(style,geo)
  return bind(geo)
}

// Reuse generic university student rigs for online avatars; no named NPC likenesses.
export function onlineAvatarYaw(yaw){return Math.PI-yaw}
function onlineStyle(styleIndex,avatar='auto'){
 const styles=avatar==='male'?[0,1,2,5,11,12,14]:avatar==='female'?[3,4,9,10,13]:[0,1,2,3,4,5,9,10,11,12,13,14]
 return styles[Math.abs(styleIndex)%styles.length]
}
export function createOnlineStudent(styleIndex,avatar='auto'){
 const style=onlineStyle(styleIndex,avatar),person=buildStudent(style,characterMaterial())
 const {mesh,hip,chest,head,limbs}=person
 mesh.castShadow=false
 let phase=0,phoneAmount=0,phoneProp=null,sitAmount=0,mouseAmount=0,mouseProp=null
 // Only a generic handset is shown: no personal screen pixels or content.
 function makePhone(){
  const prop=new THREE.Group();prop.name='OnlinePhone';prop.visible=false
  const body=new THREE.Mesh(new THREE.BoxGeometry(.083,.155,.015),new THREE.MeshStandardMaterial({color:0x26333c,roughness:.42,metalness:.25}))
  const screen=new THREE.Mesh(new THREE.BoxGeometry(.071,.139,.002),new THREE.MeshStandardMaterial({color:0x27424e,emissive:0x102c38,emissiveIntensity:.35,roughness:.35}))
  screen.position.z=-.0085
  const lens=new THREE.Mesh(new THREE.SphereGeometry(.009,8,6),new THREE.MeshStandardMaterial({color:0x0d151b,roughness:.3}))
  lens.scale.z=.32;lens.position.set(-.024,.052,.009)
  prop.add(body,screen,lens);prop.position.set(.035,.223,.395);prop.rotation.x=.32;chest.add(prop)
  return prop
 }
 const target=new THREE.Vector3(),dir=new THREE.Vector3(),bend=new THREE.Vector3(),elbow=new THREE.Vector3(),armDir=new THREE.Vector3(),qUpper=new THREE.Quaternion(),qArm=new THREE.Quaternion(),baseArm=new THREE.Vector3(),baseForearm=new THREE.Vector3()
 function update(dt,speed,gesture=null,usingPhone=false,sitting=false,usingMouse=false){
  const working=usingMouse&&sitting&&!gesture&&!usingPhone
  mouseAmount+=(Number(working)-mouseAmount)*(1-Math.exp(-10*dt))
  if(working&&!mouseProp){
   mouseProp=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:0x252a2d,roughness:.72}))
   mouseProp.name='LecturerMouse';mouseProp.scale.set(.036,.016,.057);chest.add(mouseProp)
  }
  if(mouseProp)mouseProp.visible=mouseAmount>.12
  sitAmount+=(Number(sitting===true)-sitAmount)*(1-Math.exp(-12*dt));if(sitting)speed=0
  const moving=clamp(speed/1.5,0,1), pace=Math.min(2.3,Math.max(.8,speed))*3.1
  phase+=dt*pace
  const wave=sin(phase)
  hip.position.y=.927-.385*sitAmount+.022*Math.abs(wave)*moving
  chest.rotation.y=.08*wave*moving
  phoneAmount+=(Number(usingPhone===true)-phoneAmount)*(1-Math.exp(-10*dt))
  if(usingPhone&&!phoneProp)phoneProp=makePhone()
  if(phoneProp)phoneProp.visible=phoneAmount>.18
  head.rotation.x=.015*sin(phase*.5)+.42*phoneAmount
  for(const {s,thigh,calf,foot,upper,arm} of limbs){
   const swing=s*wave*moving
   thigh.rotation.x=.30*swing-1.52*sitAmount;calf.rotation.x=.33*Math.max(0,-swing)+1.52*sitAmount;foot.rotation.x=-.14*swing
   upper.rotation.set(-.31*swing,0,.04*s);arm.rotation.set(-.12-.15*Math.max(0,-swing),0,0)
   if(gesture&&['wave','clap'].includes(gesture.kind)){
    const t=clamp(gesture.progress,0,1),b=ease(clamp(Math.min(t*6,(1-t)*6)))
    if(gesture.kind==='wave'&&s===1){
     upper.rotation.x+=(-.30-upper.rotation.x)*b;upper.rotation.z+=(1.65-upper.rotation.z)*b
     arm.rotation.x+=(-.50-arm.rotation.x)*b;arm.rotation.z=(.45+.42*sin(t*TAU*4))*b
    }else if(gesture.kind==='clap'){
     // Solve each arm toward symmetric hand targets in chest space. Open and
     // close along X instead of rotating through the other hand.
     const close=.5+.5*cos(t*TAU*7),gap=.03+(1-close)*.15
     target.set(s*gap,.20,.40);dir.copy(target).sub(upper.position)
     const l1=arm.position.length(),l2=.286,d=clamp(dir.length(),.11,l1+l2-.003)
     dir.normalize();const along=(l1*l1+d*d-l2*l2)/(2*d)
     bend.set(s*.82,-.55,-.18).addScaledVector(dir,-bend.dot(dir)).normalize()
     elbow.copy(upper.position).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)))
     qUpper.setFromUnitVectors(baseArm.copy(arm.position).normalize(),armDir.copy(elbow).sub(upper.position).normalize())
     armDir.copy(target).sub(elbow).normalize().applyQuaternion(qArm.copy(qUpper).invert())
     qArm.setFromUnitVectors(baseForearm.set(s*.004,-.286,.008).normalize(),armDir)
     upper.quaternion.slerp(qUpper,b);arm.quaternion.slerp(qArm,b)
    }
   }
   if(mouseAmount>.002&&s===1){
    // Procedural mouse motions, not actual cursor coordinates or input telemetry.
    target.set(.26+.025*sin(phase*1.35),-.10+.005*sin(phase*7),.40+.016*cos(phase*1.8))
    dir.copy(target).sub(upper.position)
    const l1=arm.position.length(),l2=.286,d=clamp(dir.length(),.11,l1+l2-.003)
    dir.normalize();const along=(l1*l1+d*d-l2*l2)/(2*d)
    bend.set(.82,-.55,-.18).addScaledVector(dir,-bend.dot(dir)).normalize()
    elbow.copy(upper.position).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)))
    qUpper.setFromUnitVectors(baseArm.copy(arm.position).normalize(),armDir.copy(elbow).sub(upper.position).normalize())
    armDir.copy(target).sub(elbow).normalize().applyQuaternion(qArm.copy(qUpper).invert())
    qArm.setFromUnitVectors(baseForearm.set(.004,-.286,.008).normalize(),armDir)
    upper.quaternion.slerp(qUpper,mouseAmount);arm.quaternion.slerp(qArm,mouseAmount)
    if(mouseProp)mouseProp.position.copy(target).add(new THREE.Vector3(0,-.034,.018))
   }
   if(phoneAmount>.002){
    // Hold the handset near chest height, with a small second-hand tapping motion.
    // Both hand targets are solved in chest space using the same two-bone IK as clapping.
    target.set(s===1?.12:-.045,.16+(s===-1?.014*sin(phase*4):0),.335+(s===-1?.012*sin(phase*4):0))
    dir.copy(target).sub(upper.position)
    const l1=arm.position.length(),l2=.286,d=clamp(dir.length(),.11,l1+l2-.003)
    dir.normalize();const along=(l1*l1+d*d-l2*l2)/(2*d)
    bend.set(s*.82,-.55,-.18).addScaledVector(dir,-bend.dot(dir)).normalize()
    elbow.copy(upper.position).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)))
    qUpper.setFromUnitVectors(baseArm.copy(arm.position).normalize(),armDir.copy(elbow).sub(upper.position).normalize())
    armDir.copy(target).sub(elbow).normalize().applyQuaternion(qArm.copy(qUpper).invert())
    qArm.setFromUnitVectors(baseForearm.set(s*.004,-.286,.008).normalize(),armDir)
    upper.quaternion.slerp(qUpper,phoneAmount);arm.quaternion.slerp(qArm,phoneAmount)
   }
  }
 }
 return {mesh,style,update,dispose(){if(mouseProp){mouseProp.geometry.dispose();mouseProp.material.dispose();mouseProp.removeFromParent()}if(phoneProp){phoneProp.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});phoneProp.removeFromParent()}mesh.skeleton.dispose();mesh.removeFromParent()}}
}

// Original Rody likeness uses the game's own procedural rig and atlas; no portrait is stored.
export function createRodyPianist(style=rody){
 const person=buildStudent(style,characterMaterial()),{mesh,hip,chest,head,limbs}=person;
 mesh.name=style===rody?'Rody | رودي':'Online pianist';mesh.castShadow=true;hip.position.y=.545;
 const worldTarget=new THREE.Vector3(),target=new THREE.Vector3(),dir=new THREE.Vector3(),bend=new THREE.Vector3(),elbow=new THREE.Vector3(),armDir=new THREE.Vector3();
 for(const {s,thigh,calf,foot} of limbs){thigh.rotation.set(-1.47,-s*.08,0);calf.rotation.x=1.57;foot.rotation.x=-thigh.rotation.x-calf.rotation.x;foot.rotation.y=s*.12}
 function update(t,playing,beat=0,pulse=0){
  const phase=playing?beat:t*.3;chest.rotation.set(.06+.018*sin(phase*2.4),.026*sin(phase*.9),.014*cos(phase*1.2));head.rotation.set(.23+.026*sin(phase*2.0),.11*sin(phase*.67),.019*cos(phase));mesh.parent?.updateMatrixWorld(true);mesh.updateMatrixWorld(true);
  for(const {s,upper,arm} of limbs){
   const px=s*(.18+.075*sin(phase*2.1+s)),py=.837+(playing?.025*(.25+.75*pulse)*Math.max(0,sin(phase*PI*3+s)):0),pz=.435+.025*cos(phase*1.6+s);
   worldTarget.set(px,py,pz);mesh.parent?mesh.parent.localToWorld(worldTarget):mesh.localToWorld(worldTarget);target.copy(worldTarget);chest.worldToLocal(target);
   dir.copy(target).sub(upper.position);const l1=arm.position.length(),l2=.286,d=clamp(dir.length(),.11,l1+l2-.003);dir.normalize();const along=(l1*l1+d*d-l2*l2)/(2*d);bend.set(s*.32,-.92,-.27).addScaledVector(dir,-bend.dot(dir)).normalize();elbow.copy(upper.position).addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
   upper.quaternion.setFromUnitVectors(arm.position.clone().normalize(),elbow.clone().sub(upper.position).normalize());armDir.copy(target).sub(elbow).normalize().applyQuaternion(upper.quaternion.clone().invert());arm.quaternion.setFromUnitVectors(new THREE.Vector3(s*.004,-.286,.008).normalize(),armDir);
  }
 }
 return {mesh,update,dispose(){mesh.skeleton.dispose();mesh.removeFromParent()}};
}
export function createOnlinePianist(id,avatar){let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))|0;return createRodyPianist(onlineStyle(hash,avatar))}

// Bend the existing character rig into a study pose, then bake it only once
// per outfit. A seated classmate needs no per-frame bone matrices or skinning.
const seated = new Map()
export function seatedStudent(style) {
  if (seated.has(style)) return seated.get(style).clone()
  const seatedMaterial = characterMaterial()
  const {mesh, hip, chest, head, limbs} = buildStudent(style,seatedMaterial)
  mesh.scale.set(1,1,1)
  hip.position.y = .551
  chest.rotation.x = .105 + .036*sin(style*5)
  head.rotation.set(.11 + .16*cos(style*4), .092*sin(style*2), .025*cos(style))
  for (const {s,thigh,calf,foot,upper,arm} of limbs) {
    thigh.rotation.set(-1.46,-s*.09,0)
    calf.rotation.x = 1.59 + .115*s
    foot.rotation.x = -thigh.rotation.x - calf.rotation.x
    foot.rotation.y = s*.17
    upper.rotation.set(-.54,-s*.055,s*.04)
    arm.rotation.set(-1.205,-s*.44,0,'YXZ')
  }
  mesh.updateMatrixWorld(true)
  const geometry = mesh.geometry.clone(), p = geometry.attributes.position
  const point = new THREE.Vector3()
  for(let i=0;i<p.count;i++){
    mesh.applyBoneTransform(i,point.fromBufferAttribute(p,i))
    p.setXYZ(i,point.x,point.y,point.z)
  }
  geometry.deleteAttribute('skinWeight')
  geometry.deleteAttribute('skinIndex')
  geometry.computeVertexNormals()
  const model = new THREE.Mesh(geometry,seatedMaterial)
  model.receiveShadow = true
  seated.set(style,model)
  return model.clone()
}

// Round corners with a quadratic arc, rotating through 180° at a turnaround.
function makeRoute(points) {
  const lines = []
  let length = 0
  points.forEach(([x,z],i) => {
    const [u,v] = points[(i+1)%points.length]
    const d = hypot(u-x,v-z)
    if (d < .001) return
    lines.push({x,z, start:length, d, dx:(u-x)/d, dz:(v-z)/d,
      yaw:atan2(u-x,v-z)})
    length += d
  })
  return {length, place(mesh,s) {
    s %= length
    const i = lines.findIndex(l => l.start + l.d > s)
    const line = lines[i]
    const local = s-line.start
    const index = local < line.d/2 ? i : (i+1)%lines.length
    const next = lines[index], prev = lines[(index+lines.length-1)%lines.length]
    const h = Math.min(.56, prev.d*.5, next.d*.5)
    const delta = index === i ? local : local-line.d
    if(Math.abs(delta) >= h) {
      mesh.position.set(line.x + local*line.dx,0,line.z + local*line.dz)
      mesh.rotation.y = line.yaw
      return 1
    }
    const t = (delta + h)/(2*h)
    const a = -(1-t)*(1-t)*h, b = t*t*h
    mesh.position.set(next.x+prev.dx*a+next.dx*b,0,next.z+prev.dz*a+next.dz*b)
    const turn = next.yaw-prev.yaw
    mesh.rotation.y = prev.yaw + ease(t)*atan2(sin(turn),cos(turn))
    return hypot(prev.dx*(1-t)+next.dx*t, prev.dz*(1-t)+next.dz*t)
  }}
}

function pose(person,time) {
  const {mesh, hip, chest, head, limbs, route, scale, speed, phase, offset} = person
  const distance = route ? time * speed + route.length * offset : 0
  const motion = route ? route.place(mesh,distance) : 0
  const idle = time*1.8+phase
  const stride = clamp(.88 + speed*.32, .9, 1.48)
  const cycle = (distance/(stride*scale) + phase)%1
  const step = stride*.25*motion
  const sway = sin(cycle*TAU)
  const stationary = (1-motion)*sin(idle*.51)
  const gesture = route ? 0 : ease(clamp(.8*sin(idle*.64)+.25))
  const rise = (.916-Math.sqrt(.84**2-step**2)-.096)*motion
  hip.position.y = .916-rise*(1-sway*sway) + .002*sin(idle)
  hip.position.x = -.021*motion*sway + .013*stationary
  hip.rotation.y = .065*cos(cycle*TAU)*motion
  chest.rotation.set(.034*motion+.012*sin(idle), -.17*cos(cycle*TAU)*motion+.049*stationary, .015*sway*motion)
  head.rotation.set(.028*sin(2.23*idle) + .038 + .04*gesture*sin(3*idle),
    .19*sin(idle*.64)+.062*cos(cycle*TAU)*motion, .017*sin(idle))
  for(const {s, thigh, calf, foot, upper, arm} of limbs) {
    const t = (cycle+(s>0?.5:0))%1
    const f = cos(t*TAU)*motion
    const flight = Math.max(0,t*2-1)
    const z = step*(t<.5 ? 1-4*t : 2*ease(flight)-1) + (1-motion)*s*.045
    // Pitch about heel and toe whilst the supporting foot stays planted.
    const pitch = motion * (t<.5
      ? -.19*clamp(1-t*9) + .5*ease(clamp((t-.35)/.15))
      : .5-.69*ease(flight) + .32*sin(TAU*flight))
    const y = .084*cos(pitch) + Math.max(-.078*sin(pitch), .174*sin(pitch)) +
      .065*sin(PI*flight)**2*motion
    const down = hip.position.y-y
    const d = Math.min(.841,hypot(down,z))
    // Knee and hip angles from a two-segment leg, keeping foot pitch independent.
    thigh.rotation.x = -atan2(z,down)-acos(clamp((.426**2+d*d-.415**2)/(.852*d),-1,1))
    thigh.rotation.z = -.014*s*(1-motion)
    calf.rotation.x = acos(clamp((d*d-.426**2-.415**2)/(.852*.415),-1,1))
    foot.rotation.x = pitch - calf.rotation.x - thigh.rotation.x
    foot.rotation.y = .085*s
    const talk = s>0 ? 0 : gesture
    upper.rotation.x = .09 + .33*f + (1-motion)*.044*sin(idle+s) - .17*talk
    upper.rotation.y = .36*talk
    upper.rotation.z = s*(.032 + .018*sin(idle))
    arm.rotation.x = -.19+.12*f-(1-motion)*(.12+.08*sin(idle*.93)) - talk*(1+.15*sin(idle*2.5))
    arm.rotation.z = s*(-.075+.02*sin(idle))
    if(person.style===taiba&&!route){
      const lift=.02*sin(idle)+.05*gesture
      upper.rotation.set(-.215-lift,0,.022*s)
      arm.rotation.set(-.55-.112*s,-.05*s,-.89*s)
    }
  }
}

export function createPeople(scene) {
  const material = characterMaterial()
  const people = []
  function add(x,z,yaw,style,route=null,speed=0,offset=0) {
    const person = buildStudent(style,material)
    person.mesh.position.set(x,0,z)
    person.mesh.rotation.y = yaw
    const phase = people.length * .618 + style*.23
    Object.assign(person,{route,speed,phase,offset,style})
    people.push(person)
    scene.add(person.mesh)
    pose(person,0)
    return person.mesh
  }
  return {
    walk(path,speed,style,offset=0) {
      const route = makeRoute(path)
      if (!route.length) return add(...path[0],0,style)
      return add(0,0,0,style,route,speed,offset)
    },
    stand(x,z,yaw,style) { return add(x,z,yaw,style) },
    guided(x,z,yaw,style,place) {
      return add(x,z,yaw,style,{length:0,place},1.03)
    },
    update(time) { for(const person of people) pose(person,time) }
  }
}
