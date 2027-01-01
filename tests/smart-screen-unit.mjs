import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const src=read('src/smartScreen.js').replace("import './smartScreen.css'","").replace("from './screenProjection.js'","from '"+new URL('../src/screenProjection.js',import.meta.url).href+"'").replace("from './pdfView.js'","from '"+new URL('../src/pdfView.js',import.meta.url).href+"'")
const {youtubeId,youtubeEmbed}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
for(const v of ['AbCdEf12345','https://youtu.be/AbCdEf12345','https://youtube.com/watch?v=AbCdEf12345','https://m.youtube.com/shorts/AbCdEf12345'])assert.equal(youtubeId(v),'AbCdEf12345')
for(const v of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=AbCdEf12345','https://youtube.com/watch?v=bad','https://x@youtube.com/watch?v=AbCdEf12345'])assert.equal(youtubeId(v),null)
assert.equal(youtubeEmbed('AbCdEf12345'),'https://www.youtube-nocookie.com/embed/AbCdEf12345?playsinline=1&rel=0')
assert.equal(youtubeEmbed('invalid'),null)
assert(read('index.html').includes('id="smartOpen"'))
assert(read('src/main.js').includes("c==='Digit6'||c==='Numpad6'"))
assert(read('src/interior.js').includes('const board=lessonBoard(unit,m,r)'))
assert(src.includes('renderPdfView(activeBoard,true)')&&src.includes('isEvalSupported:false')&&src.includes('frameArea.replaceChildren()'))
console.log('PASS: strict YouTube URL validation, PDF privacy, classroom screen and keyboard wiring')
