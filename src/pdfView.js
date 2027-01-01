// Shared PDF viewport matches the virtual wide classroom screen. The source
// PDF stays local; only the selected rendered viewport is sent to classmates.
export const PDF_STAGE=Object.freeze({width:2560,height:900})
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const defaultPdfView=()=>({mode:'contain',zoom:1,panX:0,panY:0})
export function pdfRect(pageWidth,pageHeight,stageWidth=PDF_STAGE.width,stageHeight=PDF_STAGE.height,view=defaultPdfView()){
 if(!(pageWidth>0&&pageHeight>0&&stageWidth>0&&stageHeight>0))return null
 const base=view.mode==='width'?stageWidth/pageWidth:Math.min(stageWidth/pageWidth,stageHeight/pageHeight)
 const zoom=clamp(Number(view.zoom)||1,.5,3),dw=pageWidth*base*zoom,dh=pageHeight*base*zoom
 const overflowX=Math.max(0,(dw-stageWidth)/2),overflowY=Math.max(0,(dh-stageHeight)/2)
 return {x:(stageWidth-dw)/2-clamp(view.panX||0,-1,1)*overflowX,y:(stageHeight-dh)/2-clamp(view.panY||0,-1,1)*overflowY,width:dw,height:dh,overflowX,overflowY}
}
export function panPdfView(view,rect,dx,dy){return {...view,panX:rect?.overflowX?clamp((view.panX||0)-dx/rect.overflowX,-1,1):0,panY:rect?.overflowY?clamp((view.panY||0)-dy/rect.overflowY,-1,1):0}}
export function zoomPdfView(view,zoom){return {...view,zoom:clamp(Number(zoom)||1,.5,3)}}
export function drawPdfViewport(source,canvas,view){
 if(canvas.width!==PDF_STAGE.width)canvas.width=PDF_STAGE.width
 if(canvas.height!==PDF_STAGE.height)canvas.height=PDF_STAGE.height
 const r=pdfRect(source.width,source.height,canvas.width,canvas.height,view);if(!r)return null
 const g=canvas.getContext('2d')
 g.fillStyle='#102330';g.fillRect(0,0,canvas.width,canvas.height)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(source,r.x,r.y,r.width,r.height)
 return r
}

// Render the selected PDF vector region directly into the full-resolution
// board viewport. Zoomed glyphs are redrawn by PDF.js, not enlarged pixels.
export function renderSharpPdf(page,canvas,view){
 canvas.width=PDF_STAGE.width;canvas.height=PDF_STAGE.height
 const base=page.getViewport({scale:1}),r=pdfRect(base.width,base.height,canvas.width,canvas.height,view)
 const g=canvas.getContext('2d');g.fillStyle='#102330';g.fillRect(0,0,canvas.width,canvas.height)
 g.save();g.beginPath();g.rect(Math.max(0,r.x),Math.max(0,r.y),Math.max(0,Math.min(canvas.width,r.x+r.width)-Math.max(0,r.x)),Math.max(0,Math.min(canvas.height,r.y+r.height)-Math.max(0,r.y)));g.clip()
 const vp=page.getViewport({scale:r.width/base.width})
 const task=page.render({canvasContext:g,viewport:vp,transform:[1,0,0,1,r.x,r.y],background:'#fff'})
 return {task,promise:task.promise.finally(()=>g.restore()),rect:r}
}
export const PDF_IMAGE_CAP=360000
export function encodePdfViewport(source,createCanvas=()=>document.createElement('canvas'),cap=PDF_IMAGE_CAP){
 const c=createCanvas()
 for(const size of [2560,2304,2048,1800,1600,1400,1200,1000,800]){
   const scale=Math.min(1,size/Math.max(source.width,source.height))
   c.width=Math.max(1,Math.round(source.width*scale));c.height=Math.max(1,Math.round(source.height*scale))
   const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(source,0,0,c.width,c.height)
   // Lossless PNG first for document text; high-quality WebP and then JPEG
   // retain much more detail than heavily compressed small JPEG previews.
   for(const [type,quality] of [['image/png',1],['image/webp',.96],['image/jpeg',.95],['image/webp',.91],['image/jpeg',.89]]){
     const image=c.toDataURL(type,quality)
     if(image.startsWith('data:'+type+';base64,')&&image.length<=cap)return image
   }
 }
 return null
}
