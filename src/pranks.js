import './pranks.css'
import {secrets,matches,findItem} from './secrets.js'
import {createPrankGame} from './prankGame.js'

const $=id=>document.getElementById(id)
const money=n=>n.toLocaleString('en-US')+' د.ع'
const art={
  blaster:'<rect x="25" y="11" width="41" height="16" rx="8" fill="#e0f9ff"/><path fill="#168cbb" d="M25 16h41v8H25z"/><path fill="#41ddcf" d="M13 25h64v21H65l-7 19H43l5-19H13z"/><path fill="#ff8852" d="M7 23h11v25H7zM31 41h12v13H31zM63 25h9v21h-9z"/>',
  popper:'<path fill="#bd89ff" d="M18 21h54v22H60l6 20H49l-8-20H18z"/><path fill="#ffcc4d" d="M9 14l20 6v24L9 50zM46 21l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/>',
  pistol:'<path fill="#a5c7f1" d="M12 16h62v17H12z"/><path fill="#5487ca" d="M18 33h54v7H60l7 23H50L40 40H18z"/><path fill="#ff9941" d="M6 16h10v18H6zM45 23h22v5H45zM51 42h7l4 15h-8z"/>',
  bomb:'<g fill="none" stroke="#ffd154" stroke-width="4"><circle cx="35" cy="10" r="6"/><circle cx="48" cy="10" r="6"/><path d="M41 12v14"/></g><circle cx="42" cy="43" r="23" fill="#a188ff"/><path d="M20 39q21 8 44 0v8q-22 8-44 0Z" fill="#64ebdc"/><circle cx="35" cy="29" r="5" fill="#e6d4ff"/>',
  lock:'<rect x="26" y="28" width="32" height="28" rx="5" fill="#506475"/><path d="M32 30V20a10 10 0 1 1 20 0v10" stroke="#8099a6" fill="none" stroke-width="4"/><circle fill="#152333" cx="42" cy="42" r="4"/>'
}
const icon=item=>'<svg class="kit-icon" viewBox="0 0 84 70" fill="none" aria-hidden="true">'+art[item]+'</svg>'

export function createPranks({student,show,close,notice,mobile,canPlay,canEquip=()=>true,...world}){
  const game=createPrankGame({...world,notice,changed:refresh})
  function refresh(){
    const item=findItem(game.held)
    document.body.classList.toggle('armed',!!item)
    $('kitBar').hidden=!student.gearCount
    $('held').textContent=game.armed&&item?.item==='bomb'?'جاهزة للتفجير':item?.title??'الحقيبة'
    $('trigger').hidden=!item
    $('trigger').textContent=item?.item==='bomb'?game.armed?'فجّر':'ضعها':'إطلاق'
    $('ducks').hidden=!item
    $('ducks').textContent='🦆 '+game.ducks.count+' / '+game.ducks.total
  }
  function select(item){
    if(item&&!student.owns(item))return
    if(item&&!canEquip()){close();notice('استخدم تحدي الألوان أثناء اللعب الجماعي');return}
    game.equip(item)
    close()
    if(item)notice((item==='bomb'?'ضع القنبلة ثم فجّرها':'جرّب تصيب البطّات')+(mobile?' · من زر اليمين':' · كلك يسار أو T'))
  }
  function chat(s){
    const p=world.player,dx=s.x-p.x,dz=s.z-p.z
    $('whisper').classList.toggle('otherSide',dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw)<-.17)
    show('whisper')
    const female=s.id==='taiba'
    $('who').textContent=female?'طالبة بالكلية':'طالب بالكلية'
    $('aside').textContent='سوالف الاستراحة'
    $('reply').textContent=s.intro
    $('say').hidden=false;$('offer').hidden=true
    $('say').querySelector('label').textContent=female?'شنو تگوللها؟':'شنو تگوله؟'
    $('word').value=''
    $('word').focus({preventScroll:true})
    let tries=0
    $('say').onsubmit=e=>{
      e.preventDefault()
      if(!matches($('word').value,s)){
        $('reply').textContent=s.wrong[tries++%s.wrong.length]
        $('word').select()
        return
      }
      $('word').blur();$('word').value=''
      $('say').hidden=true;$('offer').hidden=false
      $('who').textContent=s.name
      $('aside').textContent='بيناتنا · انكشفت الهويّة'
      $('reply').textContent=s.reveal
      const owned=student.owns(s.item),poor=!owned&&student.cafeCredit<s.price
      const value=owned?'بالحقيبة':s.price?money(s.price):'هدية'
      $('offerCard').innerHTML=icon(s.item)+'<span><b>'+s.title+'</b><small>'+value+'</small></span>'
      $('credit').textContent=poor?'رصيد المقالب ما يكفي. فلوس التسجيل محجوزة.':
        owned?'موجودة بحقيبتك. ما ينخصم شي.':s.price?'المتاح بعد حجز رسوم التسجيل  ·  '+money(student.cafeCredit):'تنحفظ بالحقيبة وتگدر تستخدمها أكثر من مرّة.'
      const buy=$('getItem')
      buy.disabled=poor
      buy.textContent=poor?'الرصيد ما يكفي':owned?'جهّزها':s.price?'اشتري وجهّز':'استلم الهدية'
      buy.onclick=()=>{
        if(!student.owns(s.item)&&!student.buy(s.item))return
        select(s.item)
      }
      if(!poor)buy.focus({preventScroll:true})
    }
  }
  function bag(){
    if(!student.gearCount)return
    show('satchel')
    $('contents').replaceChildren()
    $('found').textContent='اكتشفت '+student.gearCount+' من '+secrets.length
    secrets.forEach((s,i)=>{
      const b=document.createElement('button'),known=student.owns(s.item)
      b.className='slot';b.disabled=!known
      b.innerHTML='<kbd>'+(i+1)+'</kbd>'+icon(known?s.item:'lock')+'<b>'+(known?s.title:'سرّ بعده مخفي')+'</b><small>'+(known?s.name:'؟ ؟ ؟')+'</small>'
      if(known){
        b.classList.toggle('using',game.held===s.item)
        b.dataset.item=s.item;b.onclick=()=>select(s.item)
      }
      $('contents').append(b)
    })
    $('howTo').textContent='دوّر على خمس بطّات لابسات قبّعات التخرّج بالساحات. '+(mobile?'استخدم زر الإطلاق.':'كلك يسار أو T للإطلاق.')+' القنبلة بضغطة تنحط وبالثانية تنفجر. ابتعد عنها!'
    $('rebound').hidden=game.held!=='pistol'
    $('again').hidden=game.ducks.count<game.ducks.total
    $('kitOptions').hidden=false;$('leaveRound').hidden=true
    $('holster').disabled=!game.held
  }
  $('gear').onclick=()=>{if(canPlay())bag()}
  $('holster').onclick=()=>select(null)
  $('again').onclick=()=>{game.ducks.reset();refresh();close()}
  $('rebound').onclick=()=>{$('leaveRound').hidden=false;$('kitOptions').hidden=true;$('stay').focus()}
  $('stay').onclick=()=>{$('leaveRound').hidden=true;$('kitOptions').hidden=false;$('rebound').focus()}
  $('out').onclick=()=>{close();game.rebound()}
  $('trigger').onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    if(canPlay())game.fire()
  }
  function key(code){
    if(!student.gearCount||!canPlay()||game.ending)return
    if(code==='KeyQ')bag()
    if(code==='KeyT')game.fire()
    if(code==='Digit0')select(null)
    if(/^Digit[1-4]$/.test(code))select(secrets[+code[5]-1].item)
  }
  refresh()
  return {game,chat,bag,key,reset(){game.equip(null);game.ducks.reset();game.clear()}}
}
