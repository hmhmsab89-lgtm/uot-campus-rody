// Project a rectangular HTML player onto the visible virtual classroom board.
// Points are screen pixels, ordered top-left, top-right, bottom-right, bottom-left.
export function screenMatrix(points,w=960,h=339){
 if(!Array.isArray(points)||points.length!==4||!(w>0&&h>0)||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null
 const [p0,p1,p2,p3]=points
 const dx1=p1.x-p2.x,dx2=p3.x-p2.x,dx3=p0.x-p1.x+p2.x-p3.x
 const dy1=p1.y-p2.y,dy2=p3.y-p2.y,dy3=p0.y-p1.y+p2.y-p3.y
 const det=dx1*dy2-dx2*dy1
 if(Math.abs(det)<1e-6)return null
 let g=(dx3*dy2-dx2*dy3)/det,k=(dx1*dy3-dx3*dy1)/det
 if([1+g,1+k,1+g+k].some(n=>n<.02||!Number.isFinite(n)))return null
 const a=p1.x-p0.x+g*p1.x,b=p3.x-p0.x+k*p3.x,d=p1.y-p0.y+g*p1.y,e=p3.y-p0.y+k*p3.y
 return [a/w,d/w,0,g/w,b/h,e/h,0,k/h,0,0,1,0,p0.x,p0.y,0,1]
}

// Clip the virtual board in homogeneous camera space before dividing by W.
// This preserves the visible portion even when a corner passes behind the
// camera or leaves the viewport. UVs travel with the clipped vertices so the
// browser player is masked to exactly the visible part of its original plane.
export function projectClippedScreen(corners,viewportW,viewportH,surfaceW=960,surfaceH=339){
 if(corners?.length!==4||!(viewportW>0&&viewportH>0&&surfaceW>0&&surfaceH>0)||corners.some(p=>![p.x,p.y,p.z,p.w].every(Number.isFinite)))return null
 const uv=[[0,0],[1,0],[1,1],[0,1]]
 const original=corners.map((p,i)=>({x:p.x,y:p.y,z:p.z,w:p.w,u:uv[i][0],v:uv[i][1]}))
 const planes=[p=>p.w-.0001,p=>p.w+p.z,p=>p.w-p.z,p=>p.w+p.x,p=>p.w-p.x,p=>p.w+p.y,p=>p.w-p.y]
 let poly=original
 for(const value of planes){
  if(!poly.length)return null
  const next=[]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],fa=value(a),fb=value(b),ia=fa>=0,ib=fb>=0
   if(ia)next.push(a)
   if(ia!==ib){const t=fa/(fa-fb),p={};for(const k of ['x','y','z','w','u','v'])p[k]=a[k]+(b[k]-a[k])*t;next.push(p)}
  }
  poly=next
 }
 if(poly.length<3)return null
 const screen=poly.map(p=>({x:(p.x/p.w+1)*viewportW/2,y:(1-p.y/p.w)*viewportH/2}))
 const area=Math.abs(screen.reduce((sum,p,i)=>{const q=screen[(i+1)%screen.length];return sum+p.x*q.y-q.x*p.y},0))/2
 if(!Number.isFinite(area)||area<4)return null
 // Move CSS transform origin into the visible clipped polygon. This gives
 // the matrix a positive homogeneous origin even if an original corner is
 // behind the camera, avoiding browser perspective singularities.
 const ox=poly.reduce((n,p)=>n+p.u,0)/poly.length*surfaceW,oy=poly.reduce((n,p)=>n+p.v,0)/poly.length*surfaceH
 const screenH=p=>({x:(p.x+p.w)*viewportW/2,y:(p.w-p.y)*viewportH/2,w:p.w})
 const [p0,p1,,p3]=original.map(screenH)
 const a=(p1.x-p0.x)/surfaceW,b=(p3.x-p0.x)/surfaceH,c=p0.x
 const d=(p1.y-p0.y)/surfaceW,e=(p3.y-p0.y)/surfaceH,f=p0.y
 const g=(p1.w-p0.w)/surfaceW,k=(p3.w-p0.w)/surfaceH,l=p0.w
 const base=g*ox+k*oy+l
 if(!Number.isFinite(base)||base<=0)return null
 const matrix=[(a-ox*g)/base,(d-oy*g)/base,0,g/base,(b-ox*k)/base,(e-oy*k)/base,0,k/base,0,0,1,0,(a*ox+b*oy+c-ox*base)/base,(d*ox+e*oy+f-oy*base)/base,0,1]
 if(matrix.some(n=>!Number.isFinite(n)))return null
 const polygon=pts=>'polygon('+pts.map(p=>p.x.toFixed(3)+'px '+p.y.toFixed(3)+'px').join(',')+')'
 return {matrix,origin:[ox,oy],clip:polygon(screen),surfaceClip:polygon(poly.map(p=>({x:p.u*surfaceW,y:p.v*surfaceH}))),area,points:screen}
}
