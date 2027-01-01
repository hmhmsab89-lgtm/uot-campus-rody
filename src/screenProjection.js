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
