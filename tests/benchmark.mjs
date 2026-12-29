import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'

// Use the same repeatable mouse sweeps on any two standalone builds.
const file=process.argv[2]||'UOT-Campus.html'
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader','--disable-frame-rate-limit','--disable-gpu-vsync']})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>console.error(e))
  await page.addInitScript(()=>{
    window.counters={calls:0,triangles:0}
    for(const name of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced']){
      const proto=WebGL2RenderingContext.prototype,original=proto[name]
      proto[name]=function(...args){
        counters.calls++
        if(args[0]===this.TRIANGLES)counters.triangles+=args[name.includes('Arrays')?2:1]*(name.endsWith('Instanced')?args.at(-1):1)/3
        return original.apply(this,args)
      }
    }
  })
  await page.goto(pathToFileURL(file).href)
  await page.locator('#loading[hidden]').waitFor({state:'attached'})
  // Match movement, projection and pixel density to the original release.
  if(await page.locator('#vertical').count()){
    await page.evaluate(()=>{
      for(const [key,val] of [['sense','100'],['fov','62'],['quality','high']]){
        const el=document.getElementById(key)
        el.value=val;el.dispatchEvent(new Event(key==='quality'?'change':'input'))
      }
    })
  }
  await page.locator('#volume').click()
  await page.locator('#play').click()
  await page.waitForFunction(()=>!!document.pointerLockElement)
  if(process.argv.includes('--indoor')){
    await page.keyboard.press('m')
    await page.locator('[data-floor="1"]').click()
    await page.waitForFunction(()=>!!document.pointerLockElement)
  }
  const stats=await page.evaluate(async()=>{
    const canvas=document.querySelector('#game'), gl=canvas.getContext('webgl2')
    const name=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const frame=()=>new Promise(requestAnimationFrame)
    const n=name.includes('SwiftShader')?30:360
    const turn=dx=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,movementY:0,bubbles:true}))
    const sweep=async()=>{
      const durations=[],yaw=Math.round(2*Math.PI/.00215/n)
      const start=performance.now()
      let prev=start, tris=0,calls=0
      for(let i=0;i<n;i++){
        turn(yaw);counters.calls=0;counters.triangles=0
        await frame()
        const now=performance.now()
        durations.push(now-prev);prev=now;tris+=counters.triangles;calls+=counters.calls
      }
      durations.sort((a,b)=>a-b)
      return {fps:+(1000*n/(prev-start)).toFixed(2),p95ms:+durations[Math.floor(n*.95)].toFixed(2),triangles:Math.round(tris/n),calls:Math.round(calls/n)}
    }
    await frame()
    await sweep()
    return {name,width:canvas.width,height:canvas.height,n,first:await sweep(),second:await sweep(),third:await sweep(),endWidth:canvas.width}
  })
  console.log(JSON.stringify(stats,null,2))
  if(process.argv[3]&&!process.argv[3].startsWith('--'))writeFileSync(process.argv[3],JSON.stringify(stats,null,2))
}finally{await browser.close()}
