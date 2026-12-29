// Camera orbit is visual only; it does not affect vehicle steering.
export function orbitView(s,azimuth=0,elevation=.42){
 const angle=s.yaw+azimuth,d=5.5+s.speed*.085,ring=Math.cos(elevation)*d;
 return {position:[s.x+Math.sin(angle)*ring,1.0+Math.sin(elevation)*d,s.z+Math.cos(angle)*ring],target:[s.x,1.0,s.z]}
}
export function driveLook(current,dx,dy,touch=false){const rate=touch?.008:.004;return {azimuth:((current.azimuth-dx*rate+Math.PI)% (Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI,elevation:Math.max(.12,Math.min(1.27,current.elevation+dy*rate))}}
