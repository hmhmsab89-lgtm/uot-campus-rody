import * as THREE from 'three'

const V = THREE.Vector3
const up = new V(0, 1, 0)
const tau = 2 * Math.PI
const golden = Math.PI * (3 - Math.sqrt(5))
const radial = (a, r = 1, h = 0) => new V(Math.cos(a) * r, h, Math.sin(a) * r)
const lerp = (a, b, t) => a + (b - a) * t
const tint = (gray, color) => color ? new THREE.Color(color).multiplyScalar(gray) : new THREE.Color(gray, gray, gray)

function paint(w, h, draw, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 2
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
  return map
}

function stroke(g, x, y, X, Y, width, color) {
  g.strokeStyle = color
  g.lineWidth = width
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(X, Y)
  g.stroke()
}

// Broad bases, pale central veins and narrow tips. Leaves grow in opposed
// pairs on upward reaching shoots. This also supplies stamps for the dense
// interior of the shrub, so the fine edge and the solid mass match.
function privet(g, rand) {
  const tones = ['#1c2d0c','#2e4811','#3c5b19','#45741d','#618720','#70932f','#93ad34','#a8bd4d']
  for (let i = 0; i < 14; i++) {
    const root = rand(-115,115), tip = i < 2 ? rand(-75,75) : rand(-193,193)
    const y = rand(-221,45) + .46 * Math.abs(tip)
    const bend = rand(-24,24)
    const light = rand(-1,1.4)
    let x0 = root, y0 = 251
    for (let j = 1; j <= 12; j++) {
      const u = j/12
      const x1 = lerp(root,tip,u) + bend*Math.sin(u*Math.PI)
      const y1 = lerp(251,y,u)
      stroke(g,x0,y0,x1,y1,4.7-3.2*u,u>.6?'#779038':'#65531d')
      for (const side of [-1,1]) {
        const len = rand(22,49)*(1.27-.55*u), w = len*rand(.115,.235)
        const tone = Math.max(0,Math.min(7, Math.floor(.64+u*4+light+rand(-1.4,1.9))))
        g.save()
        g.translate(x1,y1)
        g.rotate(Math.atan2(y1-y0,x1-x0) + (j===12 ? .31 : rand(.44,1.47))*side)
        g.fillStyle=tones[tone]
        g.beginPath()
        g.moveTo(0,0)
        g.quadraticCurveTo(len*.43,-w*2.2,len,-w*.4)
        g.quadraticCurveTo(len*.48,w*2,0,0)
        g.fill()
        g.fillStyle='rgba(243,255,214,.15)'
        g.beginPath()
        g.moveTo(0,0)
        g.quadraticCurveTo(len*.43,-w*2.2,len,-w*.4)
        g.fill()
        stroke(g,0,0,len*.89,-w*.31,.8,'rgba(231,244,161,.38)')
        g.restore()
      }
      x0=x1; y0=y1
    }
  }
}

function hedgeMap(atlas,rand) {
  return paint(1024,1024,(g,w,h)=>{
    g.fillStyle='#2a4812'
    g.fillRect(0,0,w,h)
    // Overlap the edges explicitly to keep the leaf texture seamless.
    for(let j=0;j<318;j++) {
      const x=rand(0,w), y=rand(0,h), a=rand(-1.4,1.4)
      const stamp=Math.floor(rand(0,4)),size=rand(193,296)
      for(const dx of [-w,0,w])for(const dy of [-h,0,h]) {
        if(x+dx< -208||x+dx>w+208||y+dy< -208||y+dy>h+208)continue
        g.save()
        g.translate(x+dx,y+dy)
        g.rotate(a)
        g.drawImage(atlas.image,512*stamp,0,512,512,-size/2,-size/2,size,size)
        g.restore()
      }
      if(j===174 || j===268) {
        g.fillStyle='rgba(5,13,2,.16)'
        g.fillRect(0,0,w,h)
      }
    }
  },true)
}

// Four variations per row for privet, broad-leaved trees and eucalyptus.
function foliageMap(rand) {
  const colors = [
    null,
    ['#172b12', '#2a471a', '#356018', '#447122', '#61902b', '#7e9b3d', '#a9bf57'],
    ['#25362b', '#374e3e', '#445e48', '#59705b', '#70836b', '#919b7e', '#aeb099']
  ]
  return paint(2048, 1536, g => {
    for (let i = 0; i < 12; i++) {
      const species = Math.floor(i / 4)
      const eucalyptus = species === 2
      const palette = colors[species]
      g.save()
      g.translate((i % 4) * 512 + 256, species * 512 + 256)
      g.beginPath()
      g.rect(-246, -246, 492, 492)
      g.clip()
      if (species===0) { privet(g,rand); g.restore(); continue }
      const stem = rand(-35, 35)
      const count = eucalyptus?29:32
      for (let j = 0; j < count; j++) {
        const a = j * golden + rand(-.2, .2)
        const radius = Math.sqrt((j + 1) / count) * (eucalyptus ? 162 : 174)
        const x = Math.cos(a) * radius, y = Math.sin(a) * radius
        const sx = x * .52, sy = y * .52 + 34
        stroke(g, stem, 157, sx, sy, 2.2, '#57482a')
        stroke(g, sx, sy, x, y, 1.6, '#595326')
        const base = rand(0, 3)
        for (let k = 0; k < 4; k++) {
          const phi = a + k * 1.7
          const dx = Math.cos(phi) * rand(28, 46), dy = Math.sin(phi) * rand(28, 46)
          stroke(g, x, y, x + dx, y + dy, 1.5, '#71712e')
          for (let l = 0; l < 6; l++) {
            const t = (l + 1) / 6
            const length = (eucalyptus?40:26) * rand(.65, 1.15)
            const half = length * (eucalyptus ? rand(.056, .109) : rand(.15, .28))
            const tone = Math.min(6, Math.floor(base + rand(0, 2.7) + (t - .5) + j / count))
            g.save()
            g.translate(x + dx * t, y + dy * t)
            g.rotate(eucalyptus ? 1.42 + rand(-1.2, 1.2) : phi + (l % 2 ? 1 : -1) * rand(.4, 1.6))
            g.fillStyle = palette[tone]
            g.beginPath()
            g.moveTo(0, 0)
            g.quadraticCurveTo(length * .44, -2 * half, length, half * .31)
            g.quadraticCurveTo(length * .55, 2 * half, 0, 0)
            g.fill()
            g.fillStyle = 'rgba(230,249,176,.14)'
            g.beginPath()
            g.moveTo(0, 0)
            g.quadraticCurveTo(length * .44, -2 * half, length, half * .31)
            g.fill()
            g.restore()
          }
        }
      }
      g.restore()
    }
  })
}

function frondMap(rand) {
  return paint(512, 1536, (g, w, h) => {
    const blades = ['#617e57', '#749062', '#527554', '#3f5c4d', '#517363', '#64816d', '#809b72']
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 90; i++) {
        const t = i / 90, y = h - i * 15.52 + rand(-7,7)
        const x = w / 2 + dir * rand(185, 253) * Math.min(1, .15 + t * 5.8)
        const tip = y - rand(55, 135)
        const mx = lerp(w / 2, x, .51), my = lerp(y, tip, .24)
        g.fillStyle = blades[Math.floor(rand(0, blades.length))]
        g.beginPath()
        g.moveTo(w / 2, y)
        g.quadraticCurveTo(mx, my - rand(8, 19), x, tip)
        g.quadraticCurveTo(mx, my + rand(6, 15), w / 2, y + rand(6, 12))
        g.fill()
        g.strokeStyle = 'rgba(207,220,157,.5)'
        g.lineWidth = rand(.8, 2.1)
        g.beginPath()
        g.moveTo(w / 2, y + 2)
        g.quadraticCurveTo(mx, my - 5, x, tip)
        g.stroke()
      }
    }
    g.fillStyle = '#9a9c5a'
    g.beginPath()
    g.moveTo(241, h)
    g.lineTo(256, 18)
    g.lineTo(271, h)
    g.fill()
  })
}

function barkMap(rand, palm) {
  return paint(512, 1024, (g, w, h) => {
    g.fillStyle = palm ? '#433129' : '#806c5a'
    g.fillRect(0, 0, w, h)
    if (palm) {
      // Staggered bases of pruned fronds, overlapping from bottom to top.
      for (let j = 17; j >= -1; j--) {
        for (let i = -1; i <= 8; i++) {
          const x = i * 64 + (j % 2) * 32, y = j * 64 + rand(-6, 6)
          const shade = g.createLinearGradient(x, y - 26, x + 12, y + 55)
          shade.addColorStop(0, '#3e3530')
          shade.addColorStop(.48, '#725b4d')
          shade.addColorStop(.9, '#a38569')
          shade.addColorStop(1, '#543c2a')
          g.fillStyle = shade
          g.beginPath()
          g.moveTo(x - 33, y - 5)
          g.lineTo(x, y - 45)
          g.lineTo(x + 33, y - 5)
          g.lineTo(x + 26, y + 35)
          g.lineTo(x + rand(-11, 11), y + rand(41, 61))
          g.lineTo(x - 26, y + 33)
          g.fill()
          g.lineWidth = 3
          g.strokeStyle = '#3e3027'
          g.stroke()
          for (let j = 0; j < 36; j++) {
            const dx = rand(-26, 26)
            const edge = y + 42 - .3 * Math.abs(dx) + rand(-5, 9)
            stroke(g, x + dx, edge, x + dx * 1.2, edge - rand(5, 34), rand(.5, 3.5),
              j % 2 ? 'rgba(40,25,16,.44)' : 'rgba(215,182,145,.38)')
          }
        }
      }
    }
    for (let i = 0; i < 5500; i++) {
      const x = rand(0, w), y = rand(-100, h)
      const width = palm ? rand(.5, 2.6) : rand(.5, 7)
      const sy = rand(2, palm ? 30 : 108)
      const tone = rand(0, 1) < .5 ? 'rgba(28,19,10,.23)' : 'rgba(235,218,182,.16)'
      stroke(g, x, y, x + Math.sin(y * .03 + x * .04) * sy * .1, y + sy, width, tone)
    }
  }, true)
}

// Group nearby plants so the street, garden and entrance can be culled
// independently. Avoid a separate set of draws for each individual shrub.
function patches() {
  const regions = new Map()
  return {
    at(x,z){
      const id=(x>10?1:0)+(z<9?0:z<24?2:4)
      if(!regions.has(id))regions.set(id,new Batch())
      return regions.get(id)
    },
    submit(...args) { for(const batch of regions.values())batch.submit(...args) }
  }
}
class Batch {
  positions = []
  uv = []
  normals = []
  colors = []
  indices = []

  vertex(p, n, color, u, v) {
    this.positions.push(p.x, p.y, p.z)
    this.normals.push(n.x, n.y, n.z)
    this.colors.push(color.r, color.g, color.b)
    this.uv.push(u, v)
  }

  quad(a, b, c, d) {
    this.indices.push(a, b, c, a, c, d)
  }

  submit(scene, name, material, shadows = true) {
    if (!this.indices.length) return
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.indices)
    const mesh = new THREE.Mesh(geo, material)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = shadows
    geo.computeBoundingSphere()
    scene.add(mesh)
    this.positions = []; this.normals = []; this.colors = []; this.uv = []; this.indices = []
  }
}

function limb(batch, path, radii, sides, color, textureHeight) {
  let offset = 0
  let side = Math.abs(path[1].y - path[0].y) > .01 ? new V(1, 0, 0) : up.clone()
  for (let j = 0; j < path.length; j++) {
    const p = path[j]
    const dir = (path[j + 1] ?? p).clone().sub(path[j - 1] ?? p).normalize()
    if (Math.abs(side.dot(dir)) > .99) side = new V(0, 0, 1)
    const across = dir.clone().cross(side).normalize()
    side = across.clone().cross(dir).normalize()
    if (j > 0) offset += p.distanceTo(path[j - 1])
    const shade = j === 0 ? color.clone().multiplyScalar(.58) : color
    for (let i = 0; i <= sides; i++) {
      const a = i * tau / sides
      const normal = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
      const k = batch.positions.length / 3
      batch.vertex(p.clone().addScaledVector(normal, radii[j]), normal, shade, i / sides, offset / textureHeight)
      if (j && i) batch.quad(k - sides - 2, k - sides - 1, k, k - 1)
    }
  }
}

function leafMaterial(map) {
  const mat = new THREE.MeshLambertMaterial({
    map, side: THREE.DoubleSide, vertexColors: true, alphaTest: .31
  })
  // The normals describe the volume of foliage, independent of the cutout's facing.
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal *= faceDirection;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.12,.14,.07);')
  }
  return mat
}

export function createBotany(scene) {
  let seed = 37041
  const rand = (a, b) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return lerp(a, b, seed / 4294967296)
  }
  const branches = patches(), canopies = patches(), shrubs = patches(), shoots = patches()
  const trunks = patches(), fans = patches(), contact = new Batch()

  function shade(x, z, width, depth, strength) {
    // Stretch the center, keeping a soft perimeter even under long hedges.
    const pad = Math.min(width, depth) * .47
    const start = contact.positions.length / 3
    const xs = [-width / 2 - pad, -width / 2 + pad, width / 2 - pad, width / 2 + pad]
    const zs = [-depth / 2 - pad, -depth / 2 + pad, depth / 2 - pad, depth / 2 + pad]
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const k = start + 4 * j + i
        contact.vertex(new V(x + xs[i], .05, z + zs[j]), up, tint(strength), Math.ceil(i / 2) / 2, Math.ceil(j / 2) / 2)
        if (i && j) contact.quad(k - 5, k - 1, k, k - 4)
      }
    }
  }

  function spray(batch, type, p, right, rise, normal, level) {
    const k = batch.positions.length / 3
    const u = Math.floor(rand(0, 4)) / 4
    const v = (2 - type) / 3
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const offset = right.clone().multiplyScalar(i * .5).addScaledVector(rise, j * .5)
      const n = normal.clone().addScaledVector(offset.clone().normalize(), .56).normalize()
      batch.vertex(offset.add(p), n, tint(level * (j > 0 ? 1.14 : .77)), u + (i + 1) / 8, v + (j + 1) / 6)
    }
    if (type === 0) {
      batch.quad(k, k + 1, k + 2, k + 3)
    } else {
      // A gentle fold in the center prevents edge-on branches looking like thin lines.
      const crest = right.clone().cross(rise).normalize().multiplyScalar(right.length() * .2)
      batch.vertex(crest.add(p), normal, tint(level), u + .125, v + 1 / 6)
      for (let i = 0; i < 4; i++) batch.indices.push(k + i, k + ((i + 1) % 4), k + 4)
    }
  }

  function hedge(x, z, width, depth, h) {
    shade(x,z,width*1.07,depth*1.07,.86)
    // Closed, rounded core. The opaque centre writes to depth before the
    // cutout leaves so neither the far side nor dozens of layers overdraw.
    const mass=shrubs.at(x,z), fringe=shoots.at(x,z)
    const radius=Math.min(width,depth,h)*.23
    const ext=[width/2-.045, h*.455, depth/2-.045]
    const shift=rand(0,9),plantSpan=rand(1.19,1.74)
    const sample=(a,b,c)=>{
      const q=[a,b,c].map((v,j)=>v*ext[j])
      const inner=q.map((v,j)=>THREE.MathUtils.clamp(v,-ext[j]+radius,ext[j]-radius))
      const n=new V(...q).sub(new V(...inner)).normalize()
      const u=(b+1)*.5
      const s=width>depth?q[0]:q[2]
      const tufts=Math.cos(shift+s*tau/plantSpan)
      const notch=Math.pow((tufts+1)*.5,4)
      const rough=Math.sin(shift+q[0]*13.57+q[2]*17.6+b*8)*.022+Math.sin(q[0]*6.+q[2]*4.7+b*7)*.016
      const offset=rough*.77-.062*notch-(1-u)**5*.035
      const p=new V(...inner).addScaledVector(n,radius+offset)
      p.x+=x; p.z+=z
      p.y=u<.05?-.018:p.y+ext[1]+.016+u*(.032*Math.sin(s*2.31+shift)+.019*Math.sin(s*8))
      const val=(.16+1.15*Math.sqrt(u))*(1-.38*notch+rough*3.5)
      n.y+=.20
      return {p,n:n.normalize(),val}
    }
    function panel(i,j,k,side){
      const nx=Math.ceil(ext[i]*2/.235), ny=Math.ceil(ext[j]*2/.225)
      const u0=rand(0,1),v0=rand(0,1),pt=[0,0,0]
      pt[k]=side
      for(let row=0;row<=ny;row++)for(let col=0;col<=nx;col++){
        pt[i]=2*col/nx-1;pt[j]=2*row/ny-1
        const {p,n,val}=sample(...pt)
        const idx=mass.positions.length/3
        mass.vertex(p,n,tint(val), u0+pt[i]*ext[i]/1.76,v0+pt[j]*ext[j]/1.76)
        if(col&&row){
          if(side>0) mass.quad(idx-nx-2,idx-nx-1,idx,idx-1)
          else mass.quad(idx-1,idx,idx-nx-1,idx-nx-2)
        }
      }
      // Seed independent terminal shoots on the surface, especially
      // along the upper silhouette and the rounded ends.
      const density=k===1?.215:.26
      const cols=Math.ceil(ext[i]*2/density), rows=Math.ceil(ext[j]*2/density)
      for(let l=0;l<cols*rows;l++){
        pt[i]=(l%cols+rand(.02,.98))*2/cols-1
        pt[j]=(Math.floor(l/cols)+rand(.02,.98))*2/rows-1
        if(k!==1&&pt[1]<-.36)pt[1]=l%2===0?.68-pt[1]*.26:-.57+pt[1]*.14
        const {p,n,val}=sample(...pt)
        const a=k===1?rand(0,tau):Math.atan2(n.z,n.x)+rand(-1.07,1.07)
        const height=rand(.22,.39)
        const right=radial(a+Math.PI/2,height*rand(.72,1.12),rand(-.042,.042))
        const rise=radial(a,rand(.23,.72),1).addScaledVector(n,.32).normalize().multiplyScalar(height)
        const normal=n.clone().addScaledVector(up,.22).normalize()
        const center=p.addScaledVector(rise,rand(-.17,.045)).addScaledVector(n,k===1?.022:.052)
        spray(fringe,0,center,right,rise,normal,val*rand(.91,1.41))
      }
    }
    for(const side of [-1,1]){panel(0,1,2,side);panel(1,2,0,side)}
    panel(2,0,1,1)
  }

  function tree(x, z, h, radius = h * .39) {
    const wood=branches.at(x,z),crowns=canopies.at(x,z)
    const tall = h >= 10
    const base = new V(x, -.04, z)
    const r = Math.min(.43, h * rand(.019, .029))
    shade(x, z, r * 6, r * 6, .75)
    const path = [base], radii = [r * 1.5]
    const color = tint(rand(.89, 1.17) * (tall ? 1.65 : 1), tall ? '#fbfeff' : '#d8d2cc')
    for (let i = 0; i < 10; i++) {
      const rise = h * [.035, .135, .25, .34, .41, .5, .58, .66, .76, .85][i]
      const next = path[i].clone().add(radial(rand(0, tau), r * rand(.13, .78)))
      next.y = rise
      path.push(next)
      radii.push(r * (1.1 - i * .113))
    }
    limb(wood, path, radii, 9, color, 2.6)
    const start = rand(0, tau)
    for (let j = 0; j < 14; j++) {
      const a = start + j * golden + rand(-.24, .24)
      const t = j / 13
      const reach = radius * (1 - .57 * t ** 2) * rand(.58, .86)
      const root = path[Math.floor(3 + t * 6)]
      const end = base.clone().add(radial(a, reach, h * (lerp(tall ? .44 : .51, .87, t) + rand(-.055, .035))))
      const bend = root.clone().lerp(end, .43).add(radial(a + 1.57, reach * rand(-.16, .16), h * rand(-.04, .03)))
      const thick = r * (.54 - .26 * t)
      limb(wood, [root, bend, end], [thick, thick * .67, thick * .24], 5, color, 1.8)
      for (let m = 0; m < 4; m++) {
        const fork = a + rand(-1.65, 1.65)
        const from = bend.clone().lerp(end, m / 3)
        const tip = from.clone().add(radial(fork, radius * rand(.14, .34), h * rand(-.02, .084)))
        const mid = from.clone().lerp(tip, .45).add(radial(fork + 1.57, radius * .038, -.012 * h))
        limb(wood, [from, mid, tip], [thick * .4, thick * .2, thick * .051], 3, color, .95)
        const normal = tip.clone().sub(base).addScaledVector(up, -.52 * h).normalize()
        const lum = rand(.82, 1.19) * (.78+.38*t) * (tall ? 1.2 : 1)
        const size = radius * rand(.46, .69)
        for (let i = 0; i < 3; i++) {
          const yaw = fork + i * 1.85 + rand(-.3, .3)
          const right = radial(yaw, size, size * rand(-.24, .24))
          const angle = i === 2 ? rand(.7, 1.86) : rand(-.9, .81)
          const rise = radial(yaw + 1.57, size * Math.sin(angle), size * Math.cos(angle))
          const center = tip.clone().addScaledVector(rise, .21).addScaledVector(right, rand(-.21, .21))
          spray(crowns, tall ? 2 : 1, center, right, rise, normal, lum * rand(.76, 1.17))
        }
      }
    }
  }

  function palm(x, z, h) {
    const palmTrunks=trunks.at(x,z), fronds=fans.at(x,z)
    const r = Math.min(.36, h * .031)
    const bole = .7 * h, yaw = rand(0, tau)
    const path = [], radii = []
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      path.push(new V(x, -.05, z).add(radial(yaw, h * .038 * t * t, bole * t)))
      radii.push(r * (1 + .27 * (1 - t) ** 8 - .16 * t + .46 * t ** 9 + rand(-.052, .052)))
    }
    limb(palmTrunks, path, radii, 12, tint(rand(.7, .96)), r * 6.9)
    shade(x, z, r * 5, r * 5, .85)
    const heart = path[16]
    // Old frond bases ring the crownshaft.
    for (let j = 0; j < 22; j++) {
      const a = yaw + j * golden
      const base = heart.clone().add(radial(a, .74 * r, r * (-2.4 + j / 11)))
      const tip = base.clone().add(radial(a, rand(.68, 1.1) * r, rand(.66, 1.35) * r))
      const end = tip.clone().add(radial(a, .07 * r, .11 * r))
      limb(palmTrunks, [base, tip, end], [r * .37, r * .24, .003], 4, tint(rand(1, 1.7), '#ffdb8d'), r * 5)
    }
    for (let j = 0; j < 39; j++) {
      const a = yaw + golden * j + rand(-.09, .09)
      const t = (j + .5) / 39
      const reach = h * (.097 + .32 * Math.sin(t * 2.65)) * rand(.84, 1.09)
      const slope = h * (.317 - .59 * t + rand(-.054, .054))
      const arch = h * rand(.084, .146)
      const twist = rand(-.36, .36)
      const roll=rand(-.47,.47)
      const color = tint(rand(.78, 1.13) * (1.22 - .44 * t), t > .91 ? '#efc183' : '#e2f8ff')
      const length = Math.hypot(reach, slope)
      for (let k = 0; k <= 9; k++) {
        const u = k / 9
        const height = u * slope + 4 * u * (1 - u) * arch
        const b = a + twist * u
        const center = heart.clone().add(radial(b, reach * u, height))
        const half = length * (.019 + .121 * Math.sin(Math.PI * u ** .81) ** .64)
        const normal = radial(b, -(slope + 4 * (1 - 2 * u) * arch), reach).normalize()
        for (let side = -1; side <= 1; side++) {
          const droop = (roll*side*u - .67*Math.abs(side)) * half
          const p = center.clone().add(radial(b + 1.57, side * half, droop))
          const n = normal.clone().add(radial(b + 1.57, side * .68)).normalize()
          const index = fronds.positions.length / 3
          const lit=color.clone().multiplyScalar((.62+.54*Math.sqrt(u))*(side===0?1.08:.94))
          fronds.vertex(p, n, lit, (side + 1) * .5, u)
          if (k > 0 && side >= 0) fronds.quad(index - 4, index - 3, index, index - 1)
        }
      }
    }
  }

  function finish() {
    const bark = map => new THREE.MeshLambertMaterial({ map, vertexColors: true })
    const atlas=foliageMap(rand), core=hedgeMap(atlas,rand), leaves=leafMaterial(atlas)
    branches.submit(scene, 'Tree branches', bark(barkMap(rand, false)))
    trunks.submit(scene, 'Date palm trunks', bark(barkMap(rand, true)))
    shrubs.submit(scene, 'Hedges', bark(core))
    canopies.submit(scene, 'Tree canopies', leaves)
    shoots.submit(scene, 'Young shoots', leaves)
    fans.submit(scene, 'Date palm fronds', leafMaterial(frondMap(rand)))
    const map = paint(128, 128, g => {
      const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      gradient.addColorStop(0, 'rgba(20,15,3,.72)')
      gradient.addColorStop(.56, 'rgba(22,19,5,.35)')
      gradient.addColorStop(1, 'rgba(23,18,5,0)')
      g.fillStyle = gradient
      g.fillRect(0, 0, 128, 128)
    })
    contact.submit(scene, 'Plant contact shadows', new THREE.MeshBasicMaterial({
      map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1
    }), false)
  }

  return { palm, tree, hedge, finish }
}
