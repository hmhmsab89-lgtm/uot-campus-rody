import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const s=html.indexOf('  <div class="overlay" id="smartScreen"'),e=html.indexOf('  <div class="overlay" id="lesson"',s)
assert(s>0&&e>s)
const fixture=new URL('../smart-screen-test.html',import.meta.url)
writeFileSync(fixture,'<!doctype html><html><style>body{background:#202d34;color:white}.overlay{display:grid;position:fixed;inset:0}</style>'+html.slice(s,e)+
'<script type="module">import {createSmartScreen,youtubeId} from "/src/smartScreen.js";window.parse=youtubeId;window.calls=0;const x=createSmartScreen();document.getElementById("smartScreen").hidden=false;x.open({show(){window.calls++},reset(){window.calls=0}},"مختبر تجريبي","test");window.closeTest=()=>x.close();</script>')
// Two page minimal original PDF (no external content).
const chunks=['%PDF-1.4\n'],offsets=[0]
const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 5 0 R >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 6 0 R >>']
for(const c of ['0 0 1 rg 30 30 90 100 re f','1 0 0 rg 120 40 80 90 re f'])objs.push('<< /Length '+c.length+' >>\nstream\n'+c+'\nendstream')
for(let i=0;i<objs.length;i++){offsets.push(chunks.join('').length);chunks.push((i+1)+' 0 obj\n'+objs[i]+'\nendobj\n')}
const xref=chunks.join('').length
chunks.push('xref\n0 7\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
const pdf=Buffer.from(chunks.join(''))
let server,browser
try{
 server=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{host:'127.0.0.1',port:23412,strictPort:true}});await server.listen()
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
 const context=await browser.newContext({viewport:{width:390,height:844}})
 // Only test embed construction; do not request or play external videos.
 await context.route('https://www.youtube-nocookie.com/**',route=>route.fulfill({body:'<html>fixture player</html>',contentType:'text/html'}))
 const page=await context.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message))
 await page.goto('http://127.0.0.1:23412/smart-screen-test.html')
 await page.waitForFunction(()=>!!window.parse)
 assert.equal(await page.evaluate(()=>window.parse('https://youtu.be/AbCdEf12345')),'AbCdEf12345')
 assert.equal(await page.evaluate(()=>window.parse('https://youtube.com.evil.test/watch?v=AbCdEf12345')),null)
 await page.locator('#smartChoose').setInputFiles({name:'fixture.pdf',mimeType:'application/pdf',buffer:pdf})
 await page.waitForFunction(()=>window.calls===1,{timeout:20000})
 assert.equal(await page.locator('#smartPage').textContent(),'1 / 2')
 assert(await page.locator('#smartPdfCanvas').isVisible())
 await page.locator('#smartNext').click();await page.waitForFunction(()=>window.calls===2)
 assert.equal(await page.locator('#smartPage').textContent(),'2 / 2')
 await page.locator('#smartYoutubeTab').click();await page.locator('#smartURL').fill('https://youtu.be/AbCdEf12345')
 await page.locator('#smartVideoForm button').click()
 const src=await page.locator('#smartVideo iframe').getAttribute('src');assert(src.includes('youtube-nocookie.com/embed/AbCdEf12345'))
 await page.evaluate(()=>window.closeTest());assert.equal(await page.locator('#smartVideo iframe').count(),0)
 await page.locator('#smartRestore').click();assert.equal(await page.evaluate(()=>window.calls),0)
 assert.deepEqual(errs,[])
 console.log('PASS: actual browser renders a local two-page PDF, mirrors both pages, validates YouTube embed, stops player and restores original board on mobile')
}finally{await browser?.close();await server?.close();unlinkSync(fixture)}
