import assert from 'node:assert/strict'
import {defaultPdfView,pdfRect,panPdfView,zoomPdfView,drawPdfViewport,encodePdfViewport,PDF_STAGE} from '../src/pdfView.js'
const {width:w,height:h}=PDF_STAGE
const base=defaultPdfView(),portrait={width:600,height:850}
const fit=pdfRect(portrait.width,portrait.height,w,h,base)
assert(Math.abs(fit.height-h)<1e-6);assert(fit.width<w);assert.equal(fit.overflowY,0)
const wide={...base,mode:'width'},fill=pdfRect(portrait.width,portrait.height,w,h,wide)
assert(Math.abs(fill.width-w)<1e-6);assert(fill.height>h)
const drag=panPdfView(wide,fill,0,-10000),bottom=pdfRect(portrait.width,portrait.height,w,h,drag);assert.equal(drag.panY,1);assert(Math.abs(bottom.y+bottom.height-h)<1e-6)
const z=zoomPdfView(base,2.5);assert.equal(z.zoom,2.5);assert(pdfRect(600,850,w,h,z).height>h)
assert.equal(zoomPdfView(base,9).zoom,3);assert.equal(zoomPdfView(base,.1).zoom,.5)
const calls=[],canvas={width:0,height:0,getContext(){return {fillRect(){},drawImage(...p){calls.push(p)}}}}
drawPdfViewport(portrait,canvas,wide);assert.equal(canvas.width,w);assert.equal(canvas.height,h);assert.equal(calls[0][3],w)
console.log('PASS: full page fit, fill screen width, zoom and bounded drag, shared board-ratio viewport')

const got=encodePdfViewport({width:2560,height:900},()=>({width:0,height:0,getContext(){return {fillRect(){},drawImage(){}}},toDataURL(type){return type==='image/png'?'data:image/png;base64,iVBORw0KGgoAAAA':'bad'}}));assert(got.startsWith('data:image/png;'));console.log('PASS: document text prefers lossless PNG before lossy encoding')
