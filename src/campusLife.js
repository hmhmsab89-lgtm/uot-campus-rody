import './campusLife.css'
import {cafe,technician,inCafe} from './layout.js'
const $=id=>document.getElementById(id)
const service={...technician,x:technician.x-.91}
const cost=value=>value.toLocaleString('en-US')+' د.ع'
const menu=[['استكان شاي عراقي',500],['قهوة',1000],['لفّة فلافل',1500]]
export function campusPrompt(p,student){
  if(Math.hypot(p.x-technician.x,p.z-technician.z)<2.34&&p.z<32)
    return {kind:'technician',label:student.tea==='carrying'?'سلّم الشاي':'احچِ ويا موظف الصيانة'}
  if(inCafe(p)&&Math.abs(p.z-cafe.z)<1.52&&p.x>14.5&&p.x<16.38)
    return {kind:'cafe',label:student.tea==='ordered'?'استلم الشاي من الكاونتر':'اطلب من الكافتريا'}
}
export function teaObjective(student){
  if(student.tea==='ordered')return {target:cafe,label:'استراحة الصيانة',count:'01 / 02',title:'استلم الشاي من الكافتريا'}
  if(student.tea==='carrying')return {target:service,label:'استراحة الصيانة',count:'02 / 02',title:'رجّع الشاي لموظف الصيانة'}
}

export function talk(kind,student,close,notify){
  const buttons=$('talkActions'),staff=kind==='technician'
  const set=(id,text)=>$(id).textContent=text
  function option(title,action,hint='',accent=false){
    const el=document.createElement('button')
    el.className=accent?'highlight':''
    const label=document.createElement('b'),info=document.createElement('span')
    label.textContent=title;info.textContent=hint
    el.append(label,info)
    el.onclick=()=>{el.disabled=true;action()}
    buttons.append(el)
    return el
  }
  function next(stage,message){
    student.tea=stage;close();notify(message)
  }
  buttons.replaceChildren()
  set('talkFooter','')
  if(staff){
    set('talkKicker','خدمات الكلية   /   الصيانة')
    set('talkTitle','موظف الصيانة')
    if(student.tea==='idle'){
      set('talkLine','هلا بيك! جاي أصلّح مروحة الكافتريا. ممكن تجيبلي استكان الشاي من الكاونتر؟ حاسب عليه آنِي.')
      option('أكيد، هسّه أجيبه',()=>next('ordered','طلب الشاي مدفوع · اتبع المسار الذهبي'),'←',true)
      option('مرّة ثانية',close)
    }else if(student.tea==='ordered'){
      set('talkLine','كمّل ورا الشجرة بين سياج الشارع وبناية الكلية. بآخر الممر على يسارك ادخل الباب مال الكافتريا.')
      option('تمام',close,'←',true)
      option('إلغاء مهمة الشاي',()=>next('idle','رجعت لمهمتك السابقة'))
    }else if(student.tea==='carrying'){
      set('talkLine','تسلم إيدك! هالشاي إجه بوكتِه.')
      option('سلّم الاستكان',()=>next('finished','أكملت مهمة استراحة الصيانة · عاشت إيدك!'),'✓',true)
    }else{
      set('talkLine','عاشت إيدك على الشاي. من هنا تگدر تروح للكلية باتجاه الحديقة، والبوابة الرئيسية يم الملعب.')
      option('تدلّل',close,'✓',true)
    }
    return
  }
  set('talkKicker','كافتريا الكلية   /   طلب من الكاونتر')
  set('talkTitle','شنو تحب تطلب؟')
  set('talkLine','رصيد المحفظة  ·  '+cost(student.balance))
  if(student.tea==='ordered')
    option('شاي موظف الصيانة',()=>next('carrying','استلمت الشاي · ارجع لموظف الصيانة'),'مدفوع مسبقاً',true)
  for(const [name,price] of menu){
    const buy=option(name,()=>{
      if(!student.spend(price))return
      buttons.replaceChildren()
      set('talkTitle','صحّة وعافية!')
      set('talkLine','استلمت '+name+' من الكاونتر.')
      set('talkFooter','المتبقي بالمحفظة  ·  '+cost(student.balance))
      option('العودة إلى الكافتريا',close,'✓',true)
    },cost(price))
    buy.disabled=student.cafeCredit<price
  }
  set('talkFooter',student.cafeCredit===0?'نفد المبلغ المخصص للكافتريا':student.balance>student.cafeCredit?
    'نحتفظ بمبلغ التسجيل. المتاح للطلب '+cost(student.cafeCredit):'الدفع من رصيد اللعبة فقط')
}
