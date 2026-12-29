// Build the navigation grid from the same static obstacles that block the player.
// The door is automatic and traffic is dynamic, so neither is a permanent wall.
import {campusBounds,gate,sideGate,cafe} from './layout.js'
export function createGuide(obstacles,bounds=campusBounds,pitch=.32){
  const [west,north,east,south]=bounds, left=west-pitch*2, top=north-pitch*2
  const width=Math.ceil((east-left)/pitch)+3, height=Math.ceil((south-top)/pitch)+3, size=width*height
  const cellX=x=>Math.round((x-left)/pitch)
  const cellZ=z=>Math.round((z-top)/pitch)
  const cell=(x,z)=>cellZ(z)*width+cellX(x)
  const point=k=>[(k%width)*pitch+left,Math.floor(k/width)*pitch+top]
  const occupied=new Uint8Array(size)
  const next=new Int32Array(size),queue=new Int32Array(size)
  for(let i=0;i<size;i++){
    const [x,z]=point(i)
    if(x<west||x>east||z<north||z>south)occupied[i]=1
  }
  for(const {x,z,w,d} of obstacles){
    const left=Math.max(0,cellX(x-w/2-.32)),right=Math.min(width-1,cellX(x+w/2+.32))
    const top=Math.max(0,cellZ(z-d/2-.32)),bottom=Math.min(height-1,cellZ(z+d/2+.32))
    if(left>right||top>bottom)continue
    for(let row=top;row<=bottom;row++)occupied.fill(1,row*width+left,row*width+right+1)
  }
  let destination=null
  function flood(goal){
    destination=goal
    next.fill(-1)
    let count=0
    const target=cell(goal.x,goal.z)
    for(let r=0;r<=6&&!count;r++){
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
        const k=target+a*width+b
        if(occupied[k])continue
        next[k]=k;queue[count++]=k
      }
    }
    const dirs=[1,-1,width,-width,1+width,1-width,-1+width,-1-width]
    for(let head=0;head<count;head++){
      const here=queue[head]
      for(const dir of dirs){
        const i=here+dir
        if(next[i]!==-1||occupied[i])continue
        if(Math.abs(dir)>width-2&&Math.abs(dir)!==width){
          const across=dir>0?width:-width
          if(occupied[here+across]||occupied[i-across])continue
        }
        next[i]=here;queue[count++]=i
      }
    }
  }
  function clear(a,b){
    const x=a%width,z=Math.floor(a/width),dx=b%width-x,dz=Math.floor(b/width)-z
    const steps=2*Math.max(Math.abs(dx),Math.abs(dz))
    for(let step=1;step<steps;step++){
      const t=step/steps
      if(occupied[Math.round(x+dx*t)+width*Math.round(z+dz*t)])return false
    }
    return true
  }
  return (player,goal)=>{
    if(!goal)return []
    if(destination!==goal)flood(goal)
    const origin=cell(player.x,player.z)
    let k=origin
    for(let r=1;r<=4&&next[k]<0;r++){
      let nearest=Infinity
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
        const i=origin+a+b*width
        if(next[i]>=0&&a*a+b*b<nearest){k=i;nearest=a*a+b*b}
      }
    }
    if(next[k]<0)return []
    const path=[k]
    while(next[k]!==k){k=next[k];path.push(k)}
    const line=[[player.x,player.z]]
    for(let i=0;i<path.length-1;){
      let j=path.length-1
      while(j>i+1&&!clear(path[i],path[j]))j--
      line.push(point(path[j]));i=j
    }
    line.push([goal.x,goal.z])
    return line
  }
}
// Route the two approaches through their own openings. Ordinary shortest
// paths from the crosswalk would otherwise run down a live traffic lane
// and enter through the little garden gate instead of the arch.
export function createCampusGuide(blocks,entrance,exit){
  const grid=createGuide(blocks)
  const corner={x:.48,z:gate.z}, crossing={x:25.71,z:gate.z}
  const underRoof={x:22.12,z:sideGate.z}, bend={x:22.12,z:8.57}, end={x:0,z:8.57}
  const alley={x:21.03,z:.18}, rear={x:21.27,z:cafe.z}, doorway={x:19.42,z:cafe.z}
  const median={x:39,z:gate.z}, far={x:52.73,z:gate.z}
  const cache=new Map()
  function join(p,through){
    const line=[[p.x,p.z]]
    let start=p
    for(const next of through){
      if(start===p&&Math.hypot(p.x-next.x,p.z-next.z)<.15)continue
      const id=[start.x,start.z,next.x,next.z].join('/')
      const path=start===p?grid(start,next):cache.get(id)||grid(start,next)
      if(start!==p)cache.set(id,path)
      if(path.length<2)return grid(p,through.at(-1))
      line.push(...path.slice(1));start=next
    }
    return line
  }
  return (p,goal)=>{
    if(!goal)return []
    const {x,z}=p
    if(goal===cafe){
      if(z< -16.15&&x<19.48)return grid(p,goal)
      const prefix=z>9.44&&x>=23.25&&x<27&&z<43?[underRoof,bend]:z>10?[bend]:[]
      return join(p,[...prefix,...(z>1?[alley]:[]),...(z> -17.8?[rear]:[]),doorway,goal])
    }
    if(goal===entrance){
      if(x>=27.2&&(z>=43||x>37.9)){
        const first=x>51.1?[far]:x>38.1&&x<39.9?[median]:[]
        return join(p,[...first,crossing,corner,goal])
      }
      if(x>2.35&&z>52.8)return join(p,[corner,goal])
      if(x>=23.25&&z>=43)return join(p,[crossing,corner,goal])
      if(x>=23.25&&z<43)return join(p,[underRoof,bend,end,goal])
      if(x>20.62&&z>10.13&&z<32.33)return join(p,[bend,end,goal])
      if(x>2.52&&x<23.25&&Math.abs(z-8.57)<1.43)return join(p,[end,goal])
    }
    if(goal===exit&&x<gate.x&&z<52.55)return join(p,[corner,goal])
    return grid(p,goal)
  }
}
