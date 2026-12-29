import * as T from 'three'

const tau = Math.PI * 2

// Radius, height, surface brightness and optional depth of the carved flutes.
// The two rows of rolled stone lips turn back down into the bowls.
const profile = [
  [0,.012,.28],[.49,.012,.34],[.5,.074,.7],[.493,.097,.96],[.46,.113,1],
  [.452,.123,.48],[.46,.146,.78],[.442,.178,1],[.328,.206,.87],[.311,.217,.57],
  [.315,.24,.91],[.28,.256,1],[.205,.342,.94,.018],[.178,.416,.85,.015],
  [.178,.457,.58],[.217,.472,.99],[.22,.5,.98],[.196,.519,.57],
  [.223,.545,.73],[.306,.565,.84],[.317,.59,.65],[.442,.628,.96,.035],
  [.559,.688,1,.043],[.619,.753,1,.025],[.65,.824,.9],[.65,.842,.6],
  [.681,.853,.85],[.69,.87,1],[.668,.891,.68],[.67,.919,.8],
  [.705,.932,1],[.708,.961,.96],[.681,.977,1.08],[.626,.974,1],
  [.608,.947,.71],[.608,.88,.44],[.53,.789,.5],[.239,.736,.39],
  [.155,.859,.53],[.15,.942,.58],[.188,.969,.91],[.191,.99,.99],
  [.154,1.015,.7],[.109,1.114,.94,.011],[.097,1.206,.88,.01],
  [.115,1.272,.78],[.136,1.286,.97],[.14,1.309,.67],[.206,1.321,.69],
  [.284,1.343,.88,.019],[.347,1.394,1,.022],[.39,1.464,.95],
  [.39,1.48,.57],[.404,1.49,.95],[.412,1.52,.87],[.397,1.535,.62],
  [.424,1.555,.97],[.424,1.576,1.04],[.404,1.588,1],[.361,1.585,.96],
  [.351,1.517,.57],[.27,1.439,.45],[.089,1.411,.38],[.073,1.59,.74],
  [.104,1.609,1],[.108,1.632,.87],[.074,1.661,.64],[.06,1.746,.88],
  [.114,1.802,.87,.012],[.115,1.85,.99,.011],[.082,1.89,1],
  [.04,1.906,.61],[.05,1.951,.96],[.04,1.968,.99],[0,1.968,.34]
]

function carvedStone(map) {
  const segments=48
  const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments)
  const {position,uv}=geo.attributes, colors=[]
  for(let i=0;i<=segments;i++) {
    const a=i*tau/segments, rib=.5+.5*Math.cos(12*a)
    let v=0
    for(let j=0;j<profile.length;j++){
      const [radius,y,light,groove=0]=profile[j]
      const idx=i*profile.length+j
      if(j)v+=Math.hypot(y-profile[j-1][1],radius-profile[j-1][0])
      const r=radius-groove*rib
      position.setXYZ(idx,r*Math.sin(a),y,r*Math.cos(a))
      uv.setXY(idx,i*3/segments,v)
      const aged=1-.16*Math.pow(.5+.5*Math.cos(6*a),10)
      const level=light*aged*(1-6.8*groove*rib)
      colors.push(level,.84*level,.65*level)
    }
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.84})
  const mesh=new T.Mesh(geo,mat)
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}

// Each jet follows a ballistic arc. Pool and stream surfaces share a draw.
function flowingWater(time) {
  const pos=[],uv=[],indices=[]
  function strip(n,m,vertex) {
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=pos.length/3
      vertex(i/n,j/m)
      if(i&&j)indices.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
    }
  }
  for(const [y,inner,outer] of [[.915,.142,.611],[1.566,.067,.365]]){
    strip(48,1,(u,v)=>{
      const r=v?outer:inner
      pos.push(r*Math.cos(u*tau),y,r*Math.sin(u*tau))
      uv.push(1,v)
    })
  }
  for(let i=0;i<6;i++) {
    const a=i*tau/6
    for(const upper of [false,true]){
      strip(8,4,(t,s)=>{
        const r=upper?.028+.218*t:.399+.137*t
        const bend=upper?.24:.26
        const y=(upper?1.964:1.581)+bend*t-(bend+(upper?.398:.666))*t*t
        const radius=(upper?.008:.014)*(1-.6*t)
        pos.push(r*Math.cos(a)+radius*Math.cos(tau*s),y,r*Math.sin(a)+radius*Math.sin(tau*s))
        uv.push(s-2,t)
      })
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec3 p;
      varying vec2 coords;
      void main(){
        p=position;
        coords=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      varying vec2 coords;
      uniform float time;
      void main(){
        if(coords.x<0.){
          float beam=sin(coords.x*15.+sin(coords.y*31.-time*19.)*.8);
          float bead=.5+.5*sin(coords.y*53.-time*32.);
          gl_FragColor=vec4(vec3(.48,.72,.78)+.28*beam,.39+.16*bead+.11*beam);
        }else{
          float a=floor(atan(p.z,p.x)*.95492966+.5)*1.04719755;
          float d=length(p.xz-vec2(cos(a),sin(a))*(p.y>1.? .246:.536));
          float ripples=sin(138.*d-time*15.)*exp(-13.*d);
          float light=.5+.24*sin(46.*p.x+time*1.5+1.9*sin(p.z*32.+time))+.26*cos(p.z*63.-time*2.+sin(p.x*14.+time)*3.);
          vec3 c=mix(vec3(.046,.118,.13),vec3(.19,.34,.36),light*.71);
          c+=max(.0,ripples)*.57+.43*exp(-85.*d);
          gl_FragColor=vec4(c,.89);
        }
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(geometry,material)
}

export function fountain(scene,solid,m) {
  const x=11.67,z=18.01
  const group=new T.Group()
  group.position.set(x,0,z)
  const time={value:0}
  const shadow=new T.Mesh(new T.PlaneGeometry(3.04,3.04),new T.MeshBasicMaterial({
    map:m.ao.map,transparent:true,depthWrite:false
  }))
  shadow.position.y=.032;shadow.rotation.x=-Math.PI/2
  group.add(carvedStone(m.cement.map),flowingWater(time),shadow)
  solid(x,z,1.32,1.32)
  const drops=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array(72*3),3)
  positions.setUsage(T.DynamicDrawUsage)
  drops.setAttribute('position',positions)
  drops.boundingSphere=new T.Sphere(new T.Vector3(0,1.24,0),.86)
  group.add(new T.Points(drops,new T.PointsMaterial({
    color:0xdaf6ff,size:.013,transparent:true,opacity:.73,depthWrite:false
  })))
  scene.add(group)

  // The red garden hose loops around the right half of the grass in clip 0005.
  const path=new T.CatmullRomCurve3([
    [19.95,21.8],[18.6,21.48],[16.8,21.2],[15.32,20.8],[14.24,20.1],
    [13.42,18.28],[12.76,16.94],[12.91,15.91],[13.84,15.23],[15.66,15.01],
    [17.23,15.33],[18.5,16.04],[18.75,16.62],[18.38,16.83],[17,16.12],[15.43,15.63]
  ].map(([x,z])=>new T.Vector3(x,.043,z)))
  const hose=new T.Mesh(new T.TubeGeometry(path,84,.019,6,false),new T.MeshStandardMaterial({
    color:0xcf615c,roughness:.59
  }))
  hose.castShadow=hose.receiveShadow=true
  scene.add(hose)

  return t=>{
    time.value=t
    for(let i=0;i<positions.count;i++){
      const upper=i>=36
      const angle=i*tau/6,phase=(t*(3.3+i%5*.27)+i*.618)%1
      const r=upper?.246:.536
      const w=phase*(upper?.051:.069)
      const y=(upper?1.566:.915)+4*phase*(1-phase)*(.019+.01*(i%4))
      positions.setXYZ(i,r*Math.cos(angle)+w*Math.cos(i*1.85),y,r*Math.sin(angle)+w*Math.sin(i*1.85))
    }
    positions.needsUpdate=true
  }
}
