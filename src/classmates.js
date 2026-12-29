import {createPeople, seatedStudent} from './people.js'

// [side, column, row]. Keep the aisle, the player's front-right desk and the
// sightline to the board clear. The laptop room has only one left column.
const places = {
  desktop:[[-1,0,0],[1,1,0],[-1,1,1],[1,0,2]],
  laptop:[[1,1,0],[-1,0,1],[1,0,2]],
  robot:[[-1,1,0],[1,0,1],[-1,0,2]],
  exam:[[-1,1,0],[-1,0,1],[1,1,2],[-1,1,3]]
}
const styles = [11,4,12,3,14,0,13,2]
const lecturers = {'101':0,'204':3,'304':2,'401':5}
const still = ()=>{}

export function populateClass(unit,room) {
  const exam = room.type === 'exam'
  const offset = (room.floor + room.id.charCodeAt(room.id.length-1)) % styles.length
  places[room.type].forEach(([side,column,row],i)=>{
    const x = side*(1.42+column*(exam?1.14:.968))
    const z = exam ? -2.32+row*1.34 : -.98+row*1.93
    const student = seatedStudent(styles[(offset+i)%styles.length])
    student.position.set(x,room.type==='laptop'?.016:0,z)
    student.rotation.y = Math.PI + (exam?-.10:.032*side)
    unit.add(student)
  })
  const instructor = lecturers[room.id]
  if(instructor===undefined) return still
  // Behind the teaching desk, within its collision footprint. The standing
  // animation already includes a subtle conversational hand gesture.
  const staff = createPeople(unit)
  staff.stand(-2.824,-4.235,.48,instructor)
  return time=>staff.update(time)
}
