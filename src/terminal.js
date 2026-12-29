import './club.css'
const $=id=>document.getElementById(id)
// Fictional arcade switchboard. Each bit is one edge of a tile, clockwise
// from north. Link the two illuminated ports by rotating any tile.
const rotate=pipe=>((pipe<<1)&15)|(pipe>>3)
const switchboard=[12,9,6,9,10,3,3,9,12]
const offset=[-3,1,3,-1]
function flow(tiles){
  const powered=new Set()
  if(!(tiles[3]&8))return powered
  powered.add(3)
  for(const i of powered)for(let d=0;d<4;d++){
    if(!(tiles[i]&(1<<d)))continue
    const j=i+offset[d]
    if(j<0||j>=9||(d%2&&Math.floor(j/3)!==Math.floor(i/3)))continue
    if(tiles[j]&(1<<((d+2)%4)))powered.add(j)
  }
  return powered
}

export function createTerminal({get,show,close,notice,unlock,toggle}){
  const reset=()=>{tiles=switchboard.slice();moves=0;mode='menu'}
  let tiles,moves,mode
  reset()
  const title=$('terminalTitle'),copy=$('terminalText'),actions=$('terminalActions'),tilesBox=$('circuits')
  function button(label,handler){
    const b=document.createElement('button')
    b.textContent=label;b.onclick=handler;actions.append(b)
  }
  function draw(){
    const network=flow(tiles)
    if(network.has(5)&&(tiles[5]&2)){
      unlock();mode='menu';menu(true);return
    }
    $('moves').textContent='الحركات  '+moves
    tiles.forEach((tile,i)=>{
      const el=tilesBox.children[i]
      const edges=['12 0','24 12','12 24','0 12']
      const path=edges.map((point,d)=>tile&(1<<d)?'M12 12L'+point:'').join('')
      el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/><circle cx="12" cy="12" r="2.3"/></svg>'
      el.classList.toggle('powered',network.has(i))
      el.setAttribute('aria-label','دوّر القطعة '+(i+1)+(network.has(i)?' · متصلة':''))
    })
  }
  function puzzle(){
    mode='puzzle'
    $('circuitPanel').hidden=false;actions.replaceChildren()
    title.textContent='اختراق رادار القطط'
    copy.textContent='دوّر القطع بضغطة، ووصل السلك الأخضر من اليسار لليمين.'
    tilesBox.replaceChildren()
    for(let i=0;i<9;i++){
      const tile=document.createElement('button')
      tile.onclick=()=>{tiles[i]=rotate(tiles[i]);moves++;draw()}
      tilesBox.append(tile)
    }
    button('من البداية',()=>{reset();puzzle()})
    button('رجوع',()=>menu())
    draw()
  }
  function hint(){
    mode='hint'
    title.textContent='رسالة من كروب الدفعة'
    copy.textContent='«اثنين لابسين سويتر CS يم الحديقة. اسألهم عن جمع سلاح. صاحب النظّارة يم النافورة يريد شكل بستّة أضلاع. واللي بالأحمر يم الملعب عنده خبر يبدي بقاف!»'
    actions.replaceChildren()
    button('قريت الرسالة',()=>menu())
  }
  function menu(won=false){
    const s=get()
    mode='menu';$('circuitPanel').hidden=true
    title.textContent=won?'اتّصل الرادار!':'مرتضى · خدمات الاختراق'
    copy.textContent=won?'اشتغل الرادار بـ '+moves+' حركات. النقاط الفيروزية على الخريطة قطط بعدك ما مدلّلها.':
      s.access?'دلّلت '+s.met+' من '+s.count+' قطّة. شتريد أسوّيلك اليوم؟':
      'هلا، درجات ما أغيّر! أگدر أفتحلك رادار قطط الجامعة، وأفكّلك رسالة من كروب الدفعة.'
    actions.replaceChildren()
    if(s.access)button(s.radar?'طفّي رادار القطط':'شغّل رادار القطط',()=>{
      toggle();close();notice(s.radar?'انطفأ الرادار':'رادار القطط يشتغل على الخريطة')
    })
    else button('اختراق رادار القطط',puzzle)
    button('فكّ رسالة الدفعة',hint)
    button(s.radar?'خلّيني أدوّر على القطط':'أشوفك بعدين',close)
  }
  return {reset,open(){show('terminal');if(mode==='puzzle'&&!get().access)puzzle();else menu()}}
}
