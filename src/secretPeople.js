import {createPeople,studentLooks} from './people.js'

const outfits = {
  karrar:studentLooks.karrar,
  taiba:studentLooks.taiba,
  hamza:studentLooks.hoodie,
  ahmed:studentLooks.ahmed
}

// These students share the crowd rig and texture. Only dialogue reveals
// their names. The unrotated rig faces +Z, with positive yaw towards +X.
export function createSecretPeople(scene,spots){
  const crowd=createPeople(scene)
  for(const {id,x,z,yaw=0} of spots)crowd.stand(x,z,yaw,outfits[id])
  return time=>crowd.update(time)
}
