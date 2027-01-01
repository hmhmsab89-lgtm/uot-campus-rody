import * as T from 'three'
import {surface,seeded} from './kit.js'

// Soft sky occlusion from the buildings, curbs, trees and railings is static.
// Project it on the courtyard in one pass rather than running SSAO every frame.
export function bakeCourtyard(scene,objects){
  const map=surface(1024,2048,(g,w,h)=>{
    for(const [reach,alpha] of [[14,.24],[5,.34],[1.8,.39]]){
      g.shadowBlur=reach
      g.shadowColor='rgba(39,29,22,'+alpha+')'
      g.shadowOffsetX=w
      g.fillStyle='#241e1b'
      for(const o of objects){
        if(o.x>24.5||o.z>69||o.z< -21)continue
        const x=(o.x+16-o.w*.5)*25-w,y=(o.z+12-o.d*.5)*25
        g.fillRect(x,y,o.w*25,o.d*25)
      }
    }
    g.shadowColor='transparent'
    const rng=seeded(2430)
    for(let i=0;i<700;i++){
      const x=(2.75+rng()*20.5+16)*25,y=(5+rng()*22+12)*25
      g.fillStyle=rng()>.5?'#5634146b':'#73571845'
      g.fillRect(x,y,rng()*2.3,rng()*1.7)
    }
  })
  const ground=new T.Mesh(new T.PlaneGeometry(1024/25,2048/25),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false
  }))
  ground.rotation.x=-Math.PI/2
  ground.position.set(1024/50-16,.026,2048/50-12)
  scene.add(ground)
}

export function skyDome(scene){
  // Paint a fine, feathered cloud layer once. No per-pixel fractal noise in play.
  const rng=seeded(448)
  const clouds=surface(1024,1024,(g,w,h)=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h)
    g.globalCompositeOperation='lighter'
    for(let i=0;i<84;i++){
      const x=rng()*w,y=rng()*h
      for(let j=0;j<50;j++){
        const u=x+(rng()-.5)*195,v=y+(rng()-.5)*72,r=rng()*29+5
        const grad=g.createRadialGradient(u,v,0,u,v,r)
        grad.addColorStop(0,'rgba(255,255,255,'+(.009+rng()*.079)+')')
        grad.addColorStop(1,'#ffffff00');g.fillStyle=grad
        g.fillRect(u-r,v-r,2*r,2*r)
      }
    }
  })
  clouds.wrapS=clouds.wrapT=T.MirroredRepeatWrapping
  const sky=new T.Mesh(new T.SphereGeometry(186,32,16),new T.ShaderMaterial({
    uniforms:{clouds:{value:clouds},night:{value:0},twilight:{value:0}},side:T.BackSide,depthWrite:false,depthTest:true,
    vertexShader:`varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=(projectionMatrix * vec4(mat3(viewMatrix)*dir,1.)).xyww;
      }`,
    fragmentShader:`varying vec3 dir;uniform sampler2D clouds;uniform float night;uniform float twilight;
      void main(){
        vec3 d=normalize(dir);
        vec3 c=mix(vec3(.97,.873,.728),vec3(.117,.398,.775),smoothstep(-.05,.53,d.y));
        c=mix(c,vec3(.054,.196,.48),smoothstep(.49,1.,d.y));
        vec2 uv=d.xz/(.22+max(0.,d.y))*.42;
        float wisps=sqrt(texture2D(clouds,uv).r)*smoothstep(0.,.29,d.y);
        c=mix(c,vec3(.98,.976,.94),wisps*.53);
        float k=max(0.,dot(d,normalize(vec3(.59,1.,.65))));
        c+=vec3(1.,.78,.5)*(.47*pow(k,10.)+1.6*pow(k,1250.));
        c=mix(c,vec3(.88,.32,.15),twilight*.38*(1.-smoothstep(0.,.55,d.y)));
        vec3 n=mix(vec3(.045,.075,.125),vec3(.005,.011,.034),smoothstep(-.05,.8,d.y));
        n+=wisps*vec3(.04,.052,.08);
        vec2 cell=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)))*130.;
        float rnd=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
        n+=vec3(.36,.44,.66)*step(.982,rnd)*(1.-smoothstep(.06,.23,length(fract(cell)-.5)))*smoothstep(.08,.28,d.y);
        float moon=max(0.,dot(d,normalize(vec3(-.55,.8,-.2))));
        n+=vec3(.57,.70,.93)*(.12*pow(moon,90.)+.82*smoothstep(.99965,.99986,moon));
        c=mix(c,n,night);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=9
  sky.frustumCulled=false
  scene.add(sky)
  return sky
}
