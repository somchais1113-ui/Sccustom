import {relFile} from './data.js';
import {svgDataUri} from './vector.js';
import {downloadBlob} from './exporter.js';
import {artworkSheetPlan,actualFrame,penRows,mmLabel,ACTUAL_PANEL,SHEET_MM,HEADER,META,PROCESS,PEN_AREA,PROOF_RED} from './artwork-sheet.js';

export const DRAFT_NOTICE='ฉบับร่าง • สำหรับตรวจแบบ • ไม่ใช่ไฟล์ผลิต';
export const draftProofPlan=artworkSheetPlan;
export const SHEET_SCALE=12; // pixels per millimetre; full A4 PDF placement restores physical dimensions.

function loadImage(src){
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(Error('โหลดภาพสำหรับฉบับร่างไม่สำเร็จ กรุณาตรวจรูปสินค้าและแบบ'));
    image.src=src;
  });
}
function toBlob(canvas,type,quality){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('สร้างไฟล์ฉบับร่างไม่สำเร็จ')),type,quality));
}
function contained(ctx,img,x,y,w,h){
  const s=Math.min(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth*s,ih=img.naturalHeight*s;
  ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
  return [x+(w-iw)/2,y+(h-ih)/2,iw,ih];
}

export async function renderDraft(plan,format='pdf'){
  // Prefer the supplied typography; offline browsers retain system fallbacks.
  if(globalThis.document?.fonts?.load)await Promise.allSettled([document.fonts.load('700 16px Inter'),document.fonts.load('500 16px Sarabun'),document.fonts.load('700 16px Sarabun')]);
  const [brand,rows]=await Promise.all([
    plan.brand?loadImage(plan.brand.url):null,
    Promise.all(penRows(plan).map(async row=>{
      const [photo,art]=await Promise.all([loadImage(relFile(row.photo)),row.artwork?loadImage(svgDataUri(row.artwork.replace(/width="[^"]+" height="[^"]+" viewBox=/,`width="${plan.size.frameWidth*SHEET_SCALE*2}" height="${plan.size.frameHeight*SHEET_SCALE*2}" viewBox=`))):null]);
      return {...row,photo,art};
    }))
  ]);
  const focus=rows.find(row=>row.id===plan.focus.id),canvas=document.createElement('canvas'),k=SHEET_SCALE;
  canvas.width=SHEET_MM.width*k;canvas.height=SHEET_MM.height*k;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('เบราว์เซอร์ไม่สามารถสร้างภาพฉบับร่างได้');
  const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x*k,y*k,w*k,h*k);};
  const rule=(x,y,w,h=.24,color='#171717')=>block(x,y,w,h,color);
  const box=(x,y,w,h)=>{rule(x,y,w);rule(x,y+h,w);rule(x,y,.24,h);rule(x+w,y,.24,h);};
  const text=(value,x,y,{size=3.4,color='#111',weight=400,max=190,align='left'}={})=>{
    ctx.fillStyle=color;ctx.font=weight+' '+size*k+'px Inter, Sarabun, Tahoma, sans-serif';
    ctx.textAlign=align;ctx.fillText(String(value),x*k,y*k,max*k);ctx.textAlign='left';
  };
  const picture=(img,x,y,w,h)=>contained(ctx,img,x*k,y*k,w*k,h*k);
  block(0,0,210,297,'#fff');
  // Match the supplied master in physical millimetres, with live job values.
  const h=HEADER,right=h.x+h.brand+h.gap,titleW=h.w-h.brand-h.gap;
  box(h.x,h.y,h.brand,h.h);box(right,h.y,titleW,h.h);
  if(brand)picture(brand,h.x+3,h.y+3,h.brand-6,h.h-6);
  else text('SCCUSTOM',h.x+h.brand/2,h.y+13,{size:5.8,weight:700,align:'center',max:h.brand-6});
  text('ARTWORK FOR '+String(plan.process||'SILKSCREEN').toUpperCase(),right+titleW/2,h.y+13,{size:5.55,weight:700,align:'center',max:titleW-6});
  const field=(label,value,x,y,labelW,w)=>{
    text(label,x,y,{size:3.57,weight:700,max:labelW-1});
    text(value,x+labelW+1,y-.25,{size:3.18,max:w-labelW-2});
    rule(x+labelW,y+.55,w-labelW,.24);
  };
  const mx=META.x,my=META.y+4.2,lw=META.left,rx=mx+lw+META.gap,rw=META.w-lw-META.gap;
  field('Customer Name :',plan.customer,mx,my,35,lw);
  field('Representative :',plan.representative,rx,my,34,rw);
  field('P.O.#',plan.po,mx,my+META.row,14,lw);field('EXT.#',plan.ext,rx,my+META.row,16,rw);
  field('Product :',plan.product,mx,my+META.row*2,19,META.w);
  field('Size :',plan.complete||plan.size.width?mmLabel(plan.size.width)+' × '+mmLabel(plan.size.height)+' mm':'—',mx,my+META.row*3,13,lw);
  text('Colour Process :',PROCESS.x,PROCESS.y+3.7,{size:3.7,weight:700});
  const process=plan.process==='Silkscreen'?'Silk Screen':plan.process;
  const groups=plan.inkGroups,groupH=Math.min(7,17/Math.max(1,groups.length));
  groups.forEach((group,i)=>{
    const y=PROCESS.y+9+i*groupH,label=groups.length===1?process+' '+plan.inkCount+' Colour'+(plan.inkCount===1?'':'s'):group.colors.join(', ');
    text(label,PROCESS.x,y,{size:Math.min(3.7,groupH*.8),max:45});
    const cell=(PROCESS.w-49)/Math.max(1,group.inks.length),sw=group.inks.length===1?18:8;
    group.inks.forEach((c,j)=>{const x=PROCESS.x+49+j*cell;const sh=Math.min(4.5,groupH*.75);block(x,y-sh,sw,sh,c.hex);box(x,y-sh,sw,sh);text(c.name,x+sw+2,y,{size:Math.min(3.5,groupH*.7),max:cell-sw-3});});
  });
  const p=ACTUAL_PANEL;
  box(p.x,p.y,p.w,p.h);block(p.x,p.y,p.w,p.bar,PROOF_RED);
  text(format==='pdf'?'Actual Size 1:1 (ขนาดโลโก้ 1:1)':'Actual Size / ขนาดโลโก้ (mm)',105,p.y+4.9,{size:3.57,color:'#fff',align:'center',max:190});
  if(focus.art&&plan.size.width>0&&plan.size.height>0){
    const f=actualFrame(plan),s=plan.size,x=f.x+s.x,y=f.y+s.y;
    if(focus.inks.some(c=>c.hex.toLowerCase()==='#ffffff'))block(x-.5,y-.5,s.width+1,s.height+1,'#d1d5db');
    ctx.drawImage(focus.art,f.x*k,f.y*k,f.w*k,f.h*k);
  }else text('Artwork not supplied',105,128,{size:3.8,align:'center'});
  rows.forEach(row=>{
    const [px,py,pw,ph]=picture(row.photo,row.x+row.w*.04,row.y,row.w*.92,row.h-1);
    if(plan.barrel&&row.art)ctx.drawImage(row.art,px+pw*.406,py+ph*.37,pw*.228,ph*.23);
  });
  // Minimal safety notice; no quantity, cards, SKU duplicates, or large dashboard footer.
  const notes=[DRAFT_NOTICE,plan.sample?'แบบตัวอย่าง':!plan.complete?'อาร์ตเวิร์กยังไม่ครบ':'',!plan.barrel?'ตำแหน่งพิมพ์: '+plan.location:'ภาพจำลองสี/ตำแหน่ง',format==='pdf'?'Print 100% / Actual Size':'PNG: ใช้ขนาด mm ที่ระบุ'].filter(Boolean);
  text(notes.join(' · '),105,292,{size:2.55,color:'#494949',align:'center',max:194});
  return canvas;
}

// An A4 review sheet with a single RGB JPEG, not a vector production PDF. The full A4 canvas is placed without resizing.
export function draftPdfBlob(jpeg,width,height){
  const W=595.28,H=841.89,exact=width===SHEET_MM.width*SHEET_SCALE&&height===SHEET_MM.height*SHEET_SCALE;
  const margin=exact?0:28;
  const scale=Math.min((W-2*margin)/width,(H-2*margin)/height);
  const iw=exact?W.toFixed(3):(width*scale).toFixed(3),ih=exact?H.toFixed(3):(height*scale).toFixed(3);
  const placement='q '+iw+' 0 0 '+ih+' '+((W-iw)/2).toFixed(3)+' '+(H-margin-ih).toFixed(3)+' cm /Im0 Do Q\n';
  const encoder=new TextEncoder(),chunks=[],offsets=[0];
  let length=0;
  const add=value=>{const bytes=typeof value==='string'?encoder.encode(value):value;chunks.push(bytes);length+=bytes.byteLength;};
  const obj=(id,body)=>{offsets[id]=length;add(id+' 0 obj\n');body();add('\nendobj\n');};
  add('%PDF-1.4\n');add(Uint8Array.of(37,226,227,207,211,10));
  obj(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3,()=>add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'));
  obj(4,()=>{add('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.byteLength+' >>\nstream\n');add(jpeg);add('\nendstream');});
  obj(5,()=>add('<< /Length '+placement.length+' >>\nstream\n'+placement+'endstream'));
  const xref=length;
  add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(offset=>add(String(offset).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}

export async function downloadDraftProof(job,format){
  if(!['pdf','png'].includes(format))throw Error('ไฟล์ฉบับร่างรองรับ PDF หรือ PNG เท่านั้น');
  const plan=draftProofPlan(job),canvas=await renderDraft(plan,format);
  const blob=format==='png'?await toBlob(canvas,'image/png'):
    draftPdfBlob(new Uint8Array(await (await toBlob(canvas,'image/jpeg',.94)).arrayBuffer()),canvas.width,canvas.height);
  downloadBlob(blob,plan.name+'.'+format);
}

