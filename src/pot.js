import * as T from 'three'
import {seeded,surface} from './kit.js'

// A single indexed mesh per planter. The blank end of the leaf texture is
// also the glaze and soil swatch, so all the surfaces share one draw call.
export function createPlant(){
  const rand=seeded(8391),tau=Math.PI*2
  const map=surface(128,256,(g,w,h)=>{
    g.fillStyle='#fff';g.fillRect(0,0,w,h)
    const grad=g.createLinearGradient(0,0,w,0)
    for(const [t,c] of [[0,'#fffbac'],[.05,'#d9eca5'],[.15,'#adbb98'],[.38,'#e4efca'],[.5,'#ffeda0'],[.53,'#d7e4af'],[.86,'#a2b785'],[1,'#fff2a6']])grad.addColorStop(t,c)
    g.fillStyle=grad;g.fillRect(0,0,w,216)
    for(let n=0;n<126;n++){
      const x=rand()*w
      g.strokeStyle=n%3?'#4865282a':'#fffcd744'
      g.beginPath();g.moveTo(x,216);g.quadraticCurveTo(x+8*rand()-4,90,x,0);g.stroke()
    }
    g.fillStyle='#fff9c7b0';g.fillRect(63,0,2,216)
  })
  const p=[],colors=[],uv=[],idx=[],tone=new T.Color()
  function vertex(x,y,z,c,level=1,u=.5,v=.053){
    p.push(x,y,z);tone.set(c).multiplyScalar(level)
    colors.push(tone.r,tone.g,tone.b);uv.push(u,v)
  }
  function join(i,n){
    idx.push(i,i+n,i+1,i+1,i+n,i+n+1)
  }
  function turn(x,z,rings,sides){
    for(const [j,[r,y,c]] of rings.entries()){
      for(let i=0;i<=sides;i++){
        const angle=tau*(i%sides)/sides
        if(j&&i)join(p.length/3-sides-2,sides+1)
        vertex(x+Math.cos(angle)*r,y,z+Math.sin(angle)*r,c)
      }
    }
  }
  turn(0,0,[
    [.154,.004,0x675648],[.156,.025,0xaa9076],[.177,.032,0xdfc8ab],
    [.182,.047,0xe9d9be],[.221,.394,0xd8c5ac],[.221,.4,0x937550],
    [.226,.404,0xc69e5c],[.227,.418,0xecd197],[.23,.423,0xe4d4bb],
    [.23,.458,0xc7b79f],[.225,.464,0xeee5cf],[.203,.464,0xe7dcc6],
    [.2,.452,0xa08a6b],[.2,.422,0x423326],[.001,.427,0x2c2519]
  ],32)
  for(const [x,z,top,count,length] of [[0,0,1.23,22,.43],[-.092,.063,.89,15,.335],[.099,-.04,.757,13,.313]]){
    turn(x,z,[[.019,.425,0x534126],[.017,top-.31,0x887144],[.009,top,0x719142]],7)
    for(let n=0;n<count;n++){
      const t=n/(count-1),angle=n*2.4+z*11+rand()*.42
      const reach=(.84+.16*rand())*length*(1-.83*t*t*t)
      const height=top-.34*(1-t),rise=.15+.25*t+.075*rand()
      const fall=.4*(1-t)+rand()*.11+.05
      const width=.035+.034*rand(),twist=rand()-.5
      const leaf=[0x619335,0x567e2f,0x7da434,0x417035,0x76a74b][n%5]
      for(let j=0;j<=8;j++){
        const s=j/8,dist=reach*s*(1.55-.55*s)
        const y=height+rise*s-fall*s*s
        const span=.001+width*Math.pow(Math.sin(Math.PI*s),.66)
        const a=angle+s*twist*.43
        for(let i=0;i<=4;i++){
          const side=(i-2)/2,w=side*span
          if(j&&i)join(p.length/3-6,5)
          vertex(x+Math.cos(a)*dist-Math.sin(a)*w,
            y+span*(.29*Math.abs(side)+side*twist*s),
            z+Math.sin(a)*dist+Math.cos(a)*w,
            leaf,(.27+.66*s+.2*t)*(side<0?.84:1),.01+.245*i,.19+.8*s)
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(idx)
  for(const [name,data,size] of [['position',p,3],['color',colors,3],['uv',uv,2]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  geo.computeVertexNormals()
  const group=new T.Group()
  group.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map,side:T.DoubleSide,roughness:.64})))
  return group
}
