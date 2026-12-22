import {PRODUCT,ink,position,escapeHtml,variantInks,isEngraving,printInkSummary,sourceInkSlot,rasterLogoMode} from './data.js';
import {printableText,printableRows} from './print-layout.js';

const VECTOR_TAGS=new Set(['svg','g','path','rect','circle','ellipse','polygon','polyline','line']);
const SHAPE_TAGS=new Set(['path','rect','circle','ellipse','polygon','polyline','line']);
const ATTRS=new Set(['d','x','y','x1','y1','x2','y2','width','height','rx','ry','cx','cy','r','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','fill-rule','clip-rule','transform','opacity','fill-opacity','stroke-opacity','viewBox','preserveAspectRatio']);
function normColor(c){
  c=String(c||'').trim().toLowerCase();
  if(!c||c==='none') return c||'none';
  const named={black:'#000000',white:'#ffffff',red:'#ff0000',blue:'#0000ff',green:'#008000',yellow:'#ffff00',gray:'#808080',grey:'#808080',orange:'#ffa500',purple:'#800080',navy:'#000080',teal:'#008080',aqua:'#00ffff',cyan:'#00ffff',magenta:'#ff00ff',fuchsia:'#ff00ff',lime:'#00ff00',silver:'#c0c0c0',maroon:'#800000',olive:'#808000'};
  if(Object.hasOwn(named,c))return named[c];
  const m=c.match(/^#([a-f0-9]{3}|[a-f0-9]{6})$/i);
  if(m) return c.length===4?'#'+[...c.slice(1)].map(x=>x+x).join(''):c;
  const rgb=c.match(/^rgb\(\s*(\d+(?:\.\d+)?%?)[, ]+\s*(\d+(?:\.\d+)?%?)[, ]+\s*(\d+(?:\.\d+)?%?)\s*\)$/);
  if(rgb)return '#'+rgb.slice(1).map(n=>Math.round(Math.max(0,Math.min(255,parseFloat(n)*(n.endsWith('%')?2.55:1)))).toString(16).padStart(2,'0')).join('');
  throw Error('พบสีหรือเอฟเฟกต์ที่ยังไม่รองรับ: '+c+' กรุณาแปลงเป็นสีทึบ RGB/HEX และ Vector Paths');
}
// Illustrator often emits class-based solid fills inside defs/style. Inline only
// a restricted CSS subset; never copy untrusted CSS or external references.
const PRESENTATION=new Set(['fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','fill-rule','clip-rule','opacity','fill-opacity','stroke-opacity','display','visibility','color','clip-path']);
function declarations(raw){
  const out={};
  for(const entry of raw.split(';')){
    const at=entry.indexOf(':');if(at<0)continue;
    const key=entry.slice(0,at).trim(),value=entry.slice(at+1).trim();
    if(PRESENTATION.has(key)){
      if(/!important|[<>]|javascript:|data:|https?:/i.test(value))throw Error('SVG มี CSS ที่ไม่รองรับ');
      out[key]=value;
    }else if(/^(mask|filter|mix-blend-mode|stroke-dasharray|transform|background)/.test(key))throw Error('SVG มีเอฟเฟกต์ CSS ที่ต้อง Expand ก่อน');
  }
  return out;
}
export function parseSafeSvg(svgText,{maxColors=64}={}){
  if(/<!DOCTYPE|<!ENTITY/i.test(svgText))throw Error('SVG มี DTD/Entity ที่ไม่รองรับ');
  const doc=new DOMParser().parseFromString(svgText,'image/svg+xml');
  if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg')throw Error('ไฟล์ SVG ไม่ถูกต้อง');
  const root=doc.documentElement;
  const rules=[],clips=new Map(),neededClips=new Set();
  for(const el of root.querySelectorAll('*')){
    if(['script','foreignObject','iframe','object','image','use','a','animate','set'].includes(el.localName)||[...el.attributes].some(a=>/^on/i.test(a.name)||/^(?:xlink:)?href$/i.test(a.name)))throw Error('SVG มีองค์ประกอบหรือ reference ที่ไม่ปลอดภัย/ไม่รองรับ');
    if(el.localName==='style'){
      const css=(el.textContent||'').replace(/\/\*[\s\S]*?\*\//g,'');
      if(/@|url\s*\(/i.test(css))throw Error('SVG มี stylesheet ภายนอกหรือ paint server ที่ไม่รองรับ');
      const re=/([^{}]+)\{([^{}]*)\}/g;
      for(const match of css.matchAll(re))for(const selector of match[1].split(',')){
        const sel=selector.trim();
        if(!/^(?:[a-zA-Z][\w-]*)?(?:[.#][\w-]+)+$|^[a-zA-Z][\w-]*$/.test(sel))throw Error('SVG มี CSS selector ที่ยังไม่รองรับ');
        rules.push({sel,spec:(sel.match(/#/g)||[]).length*100+(sel.match(/\./g)||[]).length*10+(/^[a-z]/i.test(sel)?1:0),style:declarations(match[2])});
      }
    }
    if(el.localName==='clipPath'){
      const id=el.getAttribute('id');
      if(!id||clips.has(id))throw Error('SVG มี clipPath ID ไม่ถูกต้อง');
      clips.set(id,{el,id:'sc-clip-'+clips.size});
    }
  }
  rules.sort((a,b)=>a.spec-b.spec);
  function props(el){
    const out={};
    for(const a of [...el.attributes])if(PRESENTATION.has(a.name))out[a.name]=a.value.trim();
    for(const r of rules)if(el.matches(r.sel))Object.assign(out,r.style);
    return Object.assign(out,declarations(el.getAttribute('style')||''));
  }
  let shapeCount=0;const palette=[];
  const clean=(source,inherited={fill:'#000000',stroke:'none',color:'#000000'},clipping=false,rootNode=false)=>{
    const tag=source.localName;
    if(['defs','style','title','desc','metadata'].includes(tag))return '';
    if(!VECTOR_TAGS.has(tag))throw Error('SVG มี '+tag+' ที่ยังไม่รองรับ กรุณา Expand Appearance / Convert Fonts to Outlines');
    const own=props(source);
    if(own.display==='none'||own.visibility==='hidden')return '';
    if([...source.attributes].some(a=>['mask','filter','stroke-dasharray','mix-blend-mode'].includes(a.name)))throw Error('SVG มี mask/filter หรือ dashed stroke กรุณา Expand/Flatten ก่อน');
    const inheritedNext={...inherited,...own};
    const color=normColor(inheritedNext.color);
    const fill=normColor(inheritedNext.fill==='currentColor'?color:inheritedNext.fill);
    const stroke=normColor(inheritedNext.stroke==='currentColor'?color:inheritedNext.stroke);
    let attrs='';
    for(const attr of [...source.attributes]){
      const name=attr.name,val=attr.value.trim();
      if(!ATTRS.has(name)||PRESENTATION.has(name)||(rootNode&&['viewBox','width','height','preserveAspectRatio','x','y'].includes(name)))continue;
      if(/url\s*\(|javascript:|data:|http:|https:|[<>]/i.test(val))throw Error('SVG มี reference ที่ไม่รองรับ');
      attrs+=' '+name+'="'+escapeHtml(val)+'"';
    }
    for(const [name,val] of Object.entries(own)){
      if(['fill','stroke','display','visibility','color','clip-path'].includes(name))continue;
      if(/url\s*\(|[<>]/i.test(val))throw Error('SVG มีเอฟเฟกต์ที่ยังไม่รองรับ');
      if(['opacity','fill-opacity','stroke-opacity'].includes(name)&&!['1','1.0','100%'].includes(val))throw Error('SVG มีความโปร่งใส กรุณาแปลงเป็นสีทึบก่อนสกรีน');
      attrs+=' '+name+'="'+escapeHtml(val)+'"';
    }
    if(own['clip-path']&&own['clip-path']!=='none'){
      const m=own['clip-path'].match(/^url\(\s*#([\w.-]+)\s*\)$/);
      if(clipping||!m||!clips.has(m[1]))throw Error('SVG มี clipping reference ที่ยังไม่รองรับ');
      neededClips.add(m[1]);attrs+=' clip-path="url(#'+clips.get(m[1]).id+')"';
    }
    if(SHAPE_TAGS.has(tag)){
      if(!clipping){
        shapeCount++;
        const effectiveFill=tag==='line'?'none':fill;
        attrs+=' fill="'+effectiveFill+'" stroke="'+stroke+'"';
        for(const c of [effectiveFill,stroke])if(c!=='none'&&!palette.includes(c))palette.push(c);
      }
      // Clip geometry is not ink and has no fill/stroke attributes to remap.
    }else if(!clipping){
      for(const name of ['stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','fill-rule','clip-rule'])if(!Object.hasOwn(own,name)&&inheritedNext[name])attrs+=' '+name+'="'+escapeHtml(inheritedNext[name])+'"';
    }
    const outTag=rootNode?'g':tag;
    return '<'+outTag+attrs+'>'+[...source.children].map(child=>clean(child,inheritedNext,clipping)).join('')+'</'+outTag+'>';
  };
  const vb=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);
  const hasVb=vb.length===4&&vb.every(Number.isFinite)&&vb[2]>0&&vb[3]>0;
  const width=hasVb?vb[2]:parseFloat(root.getAttribute('width')),height=hasVb?vb[3]:parseFloat(root.getAttribute('height'));
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('SVG ต้องมี viewBox หรือ width/height ที่อ่านค่าได้');
  const body=clean(root,undefined,false,true);
  const defs=[...neededClips].map(key=>{
    const {el,id}=clips.get(key),units=el.getAttribute('clipPathUnits')||'userSpaceOnUse',transform=el.getAttribute('transform');
    if(!['userSpaceOnUse','objectBoundingBox'].includes(units)||transform&&/[^a-zA-Z0-9.,()+\s-]/.test(transform))throw Error('SVG clipPath ไม่ถูกต้อง');
    return '<clipPath id="'+id+'" clipPathUnits="'+units+'"'+(transform?' transform="'+escapeHtml(transform)+'"':'')+'>'+[...el.children].map(child=>clean(child,undefined,true)).join('')+'</clipPath>';
  }).join('');
  if(!shapeCount||!palette.length)throw Error('SVG ไม่มี Vector Paths ที่มีสีทึบ');
  if(palette.length>maxColors)throw Error('SVG มีสีต้นฉบับมากเกิน '+maxColors+' สี กรุณาลดจำนวนสีใน Illustrator ก่อน');
  return {sourceType:'svg',name:'',markup:(defs?'<defs>'+defs+'</defs>':'')+body,viewBox:hasVb?vb.join(' '):'0 0 '+width+' '+height,aspect:width/height,palette,vector:true,notes:[]};
}
function coloredMarkup(asset,inks,layer,kind,job){
  // parseSafeSvg and text outlines produce explicit solid fills and strokes.
  return (asset.markup||'').replace(/<(path|rect|circle|ellipse|polygon|polyline|line)\b([^>]*)>/g,(full,tag,attrs)=>{
    const next=attrs.replace(/\b(fill|stroke)="(#[a-fA-F0-9]{6}|none)"/g,(part,attr,color)=>{
      if(color==='none')return part;
      const slot=sourceInkSlot(job,kind,color.toLowerCase(),asset);
      const nextColor=layer>=0&&slot!==layer?'none':inks[slot]?.hex||color;
      return attr+'="'+nextColor+'"';
    });
    return '<'+tag+next+'>';
  });
}
// A live SVG mask keeps the source image intact and preserves anti-aliased alpha.
// White-matte mode is optional for a dark logo on an opaque white background.
export function rasterInkMarkup(asset,bounds,hex,mode){
  const imageBody='<image '+bounds+' href="'+escapeHtml(asset.data)+'" preserveAspectRatio="xMidYMid meet"';
  if(!/^#[0-9a-f]{6}$/i.test(hex||'')||!['alpha','white'].includes(mode))return imageBody+'/>';
  const matte=mode==='white'?'<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.2126 -0.7152 -0.0722 0 1" result="darkness"/><feComposite in="darkness" in2="SourceAlpha" operator="in" result="inkMask"/>':'';
  return '<defs><filter id="sc-raster-ink" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">'+matte+'<feFlood flood-color="'+hex+'" result="inkColor"/><feComposite in="inkColor" in2="'+(mode==='white'?'inkMask':'SourceAlpha')+'" operator="in"/></filter></defs>'+imageBody+' filter="url(#sc-raster-ink)"/>';
}
function partSvg(part,job,inks,layer){
  const {asset,kind,x,y,width,height}=part;
  if(width<=0||height<=0)return '';
  const bounds=`x="${x}" y="${y}" width="${width}" height="${height}"`;
  const currentText=kind!=='text'||!printableText(job.textArtwork).trim()||asset.text===printableText(job.textArtwork)&&(asset.trackingEm||0)===(job.textArtwork?.trackingEm||0)&&printableRows(job.textArtwork).every((row,i)=>row.size===(asset.lineSizes?.[i]??100));
  if(asset.vector&&currentText&&['svg','text'].includes(asset.sourceType)){
    return `<svg ${bounds} viewBox="${escapeHtml(asset.viewBox)}" preserveAspectRatio="xMidYMid meet" overflow="hidden">${coloredMarkup(asset,inks,layer,kind,job)}</svg>`;
  }
  if(layer>=0)return '';
  if(kind==='text'){
    const rows=printableText(job.textArtwork).split('\n');
    const family=escapeHtml(job.textArtwork?.family||'sans-serif');
    const weight=[400,500,700].includes(+job.textArtwork?.weight)?+job.textArtwork.weight:700;
    const tracking=Math.max(0,Math.min(.35,Number(job.textArtwork?.trackingEm)||0));
    const content=rows.map((row,i)=>{
      const y=asset.lineBaselines?.[i]??(i+.72)/rows.length;
      const h=asset.lineHeights?.[i]??1/rows.length;
      return `<tspan x="50%" y="${y*100}%" font-size="${height*.70*h}">${escapeHtml(row)}</tspan>`;
    }).join('');
    return `<svg ${bounds} overflow="hidden"><text text-anchor="middle" font-size="${height*.70/rows.length}" font-family="${family},sans-serif" font-weight="${weight}" letter-spacing="${tracking}em" fill="${inks[sourceInkSlot(job,'text',null,asset)]?.hex||'#111111'}">${content}</text></svg>`;
  }
  if(asset.data)return rasterInkMarkup(asset,bounds,inks[sourceInkSlot(job,'logo',null,asset)]?.hex,rasterLogoMode(job,asset));
  return `<svg ${bounds} viewBox="0 0 50 10"><text x="25" y="7.8" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.3" font-weight="800" fill="${inks[0]?.hex||'#111111'}">MARDOZIA</text></svg>`;
}
export function artworkSvg(job,variantId,layer=-1,opts={}){
  const p=position(job);
  const w=p.safe.outerWidth,h=p.safe.outerHeight;
  const engraving=isEngraving(job);
  const inks=engraving?[{hex:'#505a67'}]:variantInks(job,variantId).map(ink);
  const content=p.parts.map(part=>partSvg(part,job,inks,layer)).join('');
  const {x,y,width,height}=p.safe;
  const guides=opts.guides?`<g data-layout-guides="true">
    <rect x="0.025" y="0.025" width="${Math.max(0,w-.05)}" height="${Math.max(0,h-.05)}" fill="none" stroke="#64748b" stroke-width=".05"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="#087bb7" stroke-width=".07" stroke-dasharray=".35 .2"/>
    </g>`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><title>${escapeHtml(job.id)} / ${escapeHtml(variantId)} / ${layer>=0?'Separation '+(layer+1):'Composite'}</title><desc>${engraving?'Engraving appearance preview only. Confirm factory dimensions and substrate before manufacture.':escapeHtml('1:1 (mm) · '+printInkSummary(job).label+' · '+(layer>=0?inks[layer]?.name||'':inks.map(i=>i.name).join(' / '))+' · RGB preview only; verify physical ink and separations.')}</desc>${content}${guides}</svg>`;
}
export function svgDataUri(s){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);}
export function fileFromInput(file){
  return new Promise((resolve,reject)=>{
    if(!file)return reject(Error('ไม่พบไฟล์'));
    if(file.size>2_500_000)return reject(Error('ไฟล์ต้องมีขนาดไม่เกิน 2.5 MB เพื่อรองรับการบันทึกบนเบราว์เซอร์'));
    const reader=new FileReader(); reader.onerror=()=>reject(Error('อ่านไฟล์ไม่ได้'));
    reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file);
  });
}
const PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
async function loadPdfJs(){const lib=await import(PDFJS+'pdf.mjs');lib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.mjs';return lib;}
export function suggestRasterMask(px,width,height){
  if(!px?.length||width<1||height<1)return 'original';
  let transparent=false,dark=false;
  for(let i=0;i<px.length;i+=4){
    if(px[i+3]<32)transparent=true;
    if(px[i+3]>128&&Math.min(px[i],px[i+1],px[i+2])<160)dark=true;
  }
  if(transparent)return 'alpha';
  const corners=[0,(width-1)*4,((height-1)*width)*4,(width*height-1)*4];
  return dark&&corners.every(i=>px[i+3]>=240&&Math.min(px[i],px[i+1],px[i+2])>=245)?'white':'original';
}
export async function processAiPreview(file,loadPdf=loadPdfJs){
  const data=new Uint8Array(await file.arrayBuffer());
  if(!new TextDecoder().decode(data.slice(0,8)).startsWith('%PDF-'))throw Error('AI ต้อง Save As พร้อม Create PDF Compatible File หรือ Export SVG (Outline Fonts)');
  let pdf,task;
  try{
    const lib=await loadPdf();
    task=lib.getDocument({data,isEvalSupported:false,enableXfa:false,disableFontFace:true});
    pdf=await task.promise;
    if(pdf.numPages!==1)throw Error('AI ต้องมี Artboard เดียว (เลือก Export SVG หากมีหลาย Artboard)');
    const page=await pdf.getPage(1),base=page.getViewport({scale:1});
    const vp=page.getViewport({scale:Math.min(4,1200/Math.max(base.width,base.height))});
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(vp.width));canvas.height=Math.max(1,Math.ceil(vp.height));
    const ctx=canvas.getContext('2d');
    await page.render({canvasContext:ctx,viewport:vp,background:'rgba(0,0,0,0)'}).promise;
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let l=canvas.width,t=canvas.height,r=-1,b=-1,light=false;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const i=(y*canvas.width+x)*4;if(pixels[i+3]<16)continue;
      l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
      if(pixels[i+3]>=128&&pixels[i]>=220&&pixels[i+1]>=220&&pixels[i+2]>=220)light=true;
    }
    if(r<l)throw Error('AI ไม่มี Artwork ที่มองเห็นได้');
    const crop=document.createElement('canvas');crop.width=r-l+1;crop.height=b-t+1;
    crop.getContext('2d').drawImage(canvas,l,t,crop.width,crop.height,0,0,crop.width,crop.height);
    return {sourceType:'raster',originalFormat:'ai',name:file.name,data:crop.toDataURL('image/png'),markup:null,aspect:crop.width/crop.height,palette:[],hasLightArtwork:light,previewMask:suggestRasterMask(pixels,canvas.width,canvas.height),vector:false,notes:['AI (PDF-compatible) ใช้ดูแบบเท่านั้น · ส่งออก SVG Outline สำหรับแยกสีผลิต']};
  }catch(error){throw Error('เปิด AI ไม่สำเร็จ: '+(error?.message||'กรุณา Export SVG'));}
  finally{if(task)await task.destroy();}
}
export async function processLogo(file){
  if(file.size>2_500_000)throw Error('ไฟล์ต้องมีขนาดไม่เกิน 2.5 MB');
  if(/\.ai$/i.test(file.name))return processAiPreview(file);
  if(/\.svg$/i.test(file.name)||file.type==='image/svg+xml'){
    const raw=await file.text();return {...parseSafeSvg(raw),name:file.name};
  }
  if(!/image\/(png|jpeg|webp)/.test(file.type))throw Error('รองรับโลโก้ SVG, AI (PDF-compatible), PNG, JPEG หรือ WEBP');
  const data=await fileFromInput(file);
  let hasLightArtwork,previewMask;
  const dimensions=await new Promise((res,rej)=>{const img=new Image();img.onload=()=>{try{const c=document.createElement('canvas'),ratio=Math.min(1,240/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);const px=ctx.getImageData(0,0,c.width,c.height).data;previewMask=suggestRasterMask(px,c.width,c.height);hasLightArtwork=false;for(let i=0;i<px.length;i+=4)if(px[i]>=220&&px[i+1]>=220&&px[i+2]>=220&&px[i+3]>=128){hasLightArtwork=true;break;}}catch{}res([img.naturalWidth,img.naturalHeight]);};img.onerror=()=>rej(Error('เปิดรูปไม่ได้'));img.src=data;});
  return {sourceType:'raster',name:file.name,data,markup:null,hasLightArtwork,previewMask,aspect:dimensions[0]/dimensions[1],palette:['#181b21'],vector:false,notes:[`Raster ${dimensions[0]} × ${dimensions[1]} px — ใช้ทำ Proof เท่านั้น ไม่สามารถส่งผลิตแบบเวกเตอร์ได้`]};
}

