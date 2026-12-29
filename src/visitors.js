import {createPeople} from './people.js'

// Wardrobe references from the lobby, opening ceremony and lab footage.
// No image files or names are needed to place a visitor.
export const styles = Object.freeze({
  navySuit:6, charcoalSuit:7, graySuit:8, blueBlazer:9, tealBlazer:10,
  oliveTee:11, pinstripe:12, roseBlouse:13, blackTee:14
})

export function createVisitors(scene,placements=[]) {
  const crowd = createPeople(scene)
  for (const {x,z,yaw=0,style,path,speed=1.06,offset=0} of placements) {
    if(path) crowd.walk(path,speed,style,offset)
    else crowd.stand(x,z,yaw,style)
  }
  return time=>crowd.update(time)
}
