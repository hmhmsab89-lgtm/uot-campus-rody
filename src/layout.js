// The small pedestrian gate by the palm and the arched entrance by the
// sports ground are distinct openings in the same street fence.
export const gate=Object.freeze({x:23.85,z:57.6,width:10.2})
export const sideGate=Object.freeze({x:gate.x,z:30.85,width:3.48})
export const playerRadius=.264
export const campusBounds=[-14,-22.79,54.68,66.9]
export const fenceSections=[
  [-65,sideGate.z-sideGate.width/2],
  [sideGate.z+sideGate.width/2,gate.z-gate.width/2],
  [gate.z+gate.width/2,95]
]
export const yousef=Object.freeze({x:7.55,z:40.9,yaw:2.13})
export const rody=Object.freeze({x:6.25,z:41.65,yaw:2.13})
export const murtadha=Object.freeze({x:-3.46,z:17.1,yaw:Math.PI/2})
export const cafe=Object.freeze({x:15.45,z:-19.44,y:1.23})
export const technician=Object.freeze({x:3.1,z:30.54,y:1.29})
export const inCafe=({x,z})=>x>12.1&&x<19.44&&z> -22.68&&z< -16.2
export const onLane=({x,z})=>x>=27&&x<=51&&(x<38.1||x>39.9)
