import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const css=readFileSync(new URL('../dist/assets/'+readdirSync(new URL('../dist/assets/',import.meta.url)).find(f=>f.endsWith('.css')),import.meta.url),'utf8')
const hud=html.slice(html.indexOf('<div id="hud"'),html.indexOf('<div id="phone"'))
assert(hud.includes('id="contextActions"'))
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chromium'}),headless:true})
try{
 for(const [width,height,touch] of [[768,1024,true],[1024,768,true],[820,1180,true],[1180,820,true],[1024,1366,true],[1366,1024,true],[390,844,true],[844,390,true],[360,640,true],[1366,768,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1})
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><body class="playing">'+hud+'</body>')
  await page.evaluate(()=>{
   document.querySelector('#launch').hidden=true
   for(const id of ['socialActions','socialWave','socialClap','use'])document.getElementById(id).hidden=false
   document.querySelector('#use span').textContent='اختيار مقطوعة · رودي'
   window.clicked=[];for(const id of ['socialWave','socialClap','use'])document.getElementById(id).onclick=()=>window.clicked.push(id)
  })
  const rects=await page.evaluate(()=>{
   const b=id=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}}
   return {wave:b('socialWave'),clap:b('socialClap'),use:b('use'),stick:b('stick'),run:b('run'),jump:b('jump')}
  })
  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
  for(const id of ['wave','clap','use']){
   const a=rects[id]
   assert(a.left>=0&&a.top>=0&&a.right<=width&&a.bottom<=height,[width,height,id,JSON.stringify(a)].join(' '))
   assert(a.height>=44,'Touch target too short')
   for(const other of ['wave','clap','use','stick','run','jump'])if(id!==other&&rects[other].width>0)assert(!overlap(a,rects[other]),[width,height,id,other,JSON.stringify(rects)].join(' '))
  }
  assert(rects.use.top-Math.max(rects.wave.bottom,rects.clap.bottom)>=6)
  for(const id of ['socialWave','socialClap','use']) await page.locator('#'+id).click({timeout:3000})
  assert.deepEqual(await page.evaluate(()=>window.clicked),['socialWave','socialClap','use'])
  await page.evaluate(()=>{document.getElementById('socialActions').hidden=true})
  assert.equal(await page.locator('#socialActions').count(),1)
  assert.equal(await page.locator('#use').isVisible(),true)
  console.log(width,height,'no overlap; all three buttons clickable')
  await page.close()
 }
}finally{await browser.close()}
