import './study.css'
import {lessons,rooms,labels,stairs} from './floors.js'
const $=id=>document.getElementById(id)
const studyKey='uot.campus.attendance.v1'
export const visited=new Set()
let attended=''
try{
  const completed=JSON.parse(localStorage.getItem(studyKey))
  if(Array.isArray(completed?.visited))for(const r of lessons)if(completed.visited.includes(r.id))visited.add(r.id)
  if(visited.has(completed?.attended))attended=completed.attended
}catch{}
function save(){
  try{localStorage.setItem(studyKey,JSON.stringify({visited:[...visited],attended}))}catch{}
}
export function checkIn(id){attended=id;save()}
export function clearStudy(){visited.clear();checkIn('')}
export const exitTarget={x:0,z:2.6,y:1.35}
const destinations = {
  register:['REG','قدّم طلبك في التسجيل',2],
  pay:['FIN','سدّد الرسوم في المالية',3],
  collect:['FIN','استلم وصل الدفع',4],
  return:['REG','سلّم الوصل في التسجيل',5]
}
export function mission(reg,floor,entrance){
  const enrolled=reg.done
  const [id,title,step]=enrolled?[reg.course.room,'احضر محاضرة '+reg.course.room,6]:destinations[reg.state]
  const room=rooms.find(r=>r.id===id)
  if(enrolled&&attended===id)return {title:'أكملت يومك الأول',label:'الحضور',count:visited.size+' / '+lessons.length}
  let target,goal=title
  if(floor===null){
    target=entrance
    goal=step===2?entrance.title:'ادخل الكلية · '+title
  }else if(room.floor!==floor){
    const up=room.floor>floor
    target={x:up?stairs.up:stairs.down,z:stairs.landing,y:up?2.9:-.9,stairs:up?1:-1}
    goal=(up?'اصعد':'انزل')+' للطابق '+labels[room.floor]+' · '+(room.office?room.name:'قاعة '+id)
  }else target={x:room.x,z:room.z+(room.office?.8:1.6),y:1.25}
  const n=step===2&&floor===null?1:step
  return {title:goal,label:'يومك الأول',count:'0'+n+' / 06',target}
}

export function lesson(room,onAnswer){
  $('subject').textContent=room.name+'   ·   '+room.id
  $('question').textContent=room.prompt
  $('answers').replaceChildren()
  $('result').textContent=''
  $('stand').textContent='مغادرة المقعد'
  for(const [i,text] of room.options.entries()){
    const button=document.createElement('button')
    button.textContent=text
    button.onclick=()=>{
      button.disabled=true
      if(i!==room.correct){
        button.dataset.checked='no'
        $('result').textContent='جرّب اختياراً آخر.'
        return
      }
      button.dataset.checked='yes'
      for(const other of $('answers').children)other.disabled=true
      $('result').textContent='أحسنت! '+room.note
      $('stand').textContent='تمّ الحضور · مغادرة المقعد'
      visited.add(room.id);save();onAnswer()
    }
    $('answers').append(button)
  }
}
