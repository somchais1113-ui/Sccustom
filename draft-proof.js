import {prepareStickerPhotos,stickerPhotoSummary} from './sticker-photo.js?v=20261215-product-layout';
import {relFile,PRODUCT,activeVariants} from './data.js';
import {svgDataUri} from './vector.js';
import {downloadBlob} from './exporter.js?v=20261215-product-layout';
import {createExportAudit,recordExportAudit,embedPngExportAudit} from './export-audit.js';
import {artworkSheetPlan,actualFrame,penRows,mmLabel,sheetLayout,SHEET_MM} from './artwork-sheet.js?v=20261215-product-layout';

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
function contained(ctx,img,x,y,w,h,flipY=false){
  const s=Math.min(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth*s,ih=img.naturalHeight*s;
  const left=x+(w-iw)/2,top=y+(h-ih)/2;
  if(flipY){
    ctx.save();
    ctx.translate(0,top*2+ih);
    ctx.scale(1,-1);
  }
  ctx.drawImage(img,left,top,iw,ih);
  if(flipY)ctx.restore();
  return [left,top,iw,ih];
}

export async function renderDraft(plan,format='pdf',audit=null,k=SHEET_SCALE){
  const [brand,rows]=await Promise.all([
    plan.brand?loadImage(plan.brand.url):null,
    Promise.all(penRows(plan).map(async row=>{
      const [photo,art]=await Promise.all([loadImage(relFile(row.photo)),row.artwork?loadImage(svgDataUri(row.artwork.replace(/width="[^"]+" height="[^"]+" viewBox=/,`width="${plan.size.frameWidth*k*2}" height="${plan.size.frameHeight*k*2}" viewBox=`))):null]);
      return {...row,photo,art};
    }))
  ]);
  const focus=rows.find(row=>row.id===plan.focus.id),canvas=document.createElement('canvas');
  canvas.width=SHEET_MM.width*k;canvas.height=SHEET_MM.height*k;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('เบราว์เซอร์ไม่สามารถสร้างภาพฉบับร่างได้');
  const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x*k,y*k,w*k,h*k);};
  const rule=(x,y,w,h=.24,color='#171717')=>block(x,y,w,h,color);
  const box=(x,y,w,h)=>{rule(x,y,w);rule(x,y+h,w);rule(x,y,.24,h);rule(x+w,y,.24,h);};
  const text=(value,x,y,{size=3.4,color='#111',weight=400,max=190,align='left'}={})=>{
    ctx.fillStyle=color;ctx.font=weight+' '+size*k+'px Arial, Tahoma, sans-serif';
    ctx.textAlign=align;ctx.fillText(String(value),x*k,y*k,max*k);ctx.textAlign='left';
  };
  const picture=(img,x,y,w,h,flipY)=>contained(ctx,img,x*k,y*k,w*k,h*k,flipY);
  block(0,0,210,297,'#fff');
  // Separate outlined logo and title, matching the supplied example.
  if(brand)picture(brand,8,8,64,27);
  box(8,8,64,27);box(78,8,124,27);
  if(!brand)text(plan.brandName||'',40,24.5,{size:8.6,weight:800,align:'center',max:57});
  text('ARTWORK FOR '+String(plan.process||'SILKSCREEN').toUpperCase(),140,24.5,{size:7,weight:800,align:'center',max:116});
  const field=(label,value,x,y,labelW,w)=>{
    text(label,x,y,{size:4.1,weight:700,max:labelW-1});
    text(value,x+labelW+1,y-.35,{size:3.6,max:w-labelW-2});
    rule(x+labelW,y+.55,w-labelW,.18);
  };
  field('Customer Name :',plan.customer,8,45,38,94);
  field('Representative :',plan.representative,106,45,38,96);
  field('P.O.#',plan.po,8,53,14,94);field('EXT.#',plan.ext,106,53,16,96);
  field('Size :',plan.complete||plan.size.width?mmLabel(plan.size.width)+' × '+mmLabel(plan.size.height)+' mm':'—',8,61,14,94);
  field('Sticker :',plan.stickerHandling,106,61,20,96);
  field('Product :',plan.product,8,69,20,194);
  const sheet=sheetLayout(plan);
  (plan.productLines||[]).forEach((line,i)=>text(line,29,69+sheet.lineH*(i+1),{size:Math.min(3.1,sheet.lineH*.78),max:173}));
  text(plan.engraving?'Production Method :':'Colour Process :',8,78+sheet.shift,{size:4.9,weight:700});
  if(plan.engraving)text('Engraving · No ink · Preview only / Factory specification pending',8,85+sheet.shift,{size:4.0,max:188});
  const process=plan.process==='Silkscreen'?'Silk Screen':plan.process;
  const groups=plan.inkGroups,groupH=Math.min(7,15/Math.max(1,groups.length));
  groups.forEach((group,i)=>{
    const y=85+sheet.shift+i*groupH, label=groups.length===1?process+' · '+plan.inkCheck.label:group.colors.join(', ')+' · '+plan.inkCheck.label;
    text(label,8,y,{size:Math.min(4.4,groupH*.8),max:57});
    const cell=131/Math.max(1,group.inks.length);
    group.inks.forEach((c,j)=>{const x=66+j*cell;const h=Math.min(3.8,groupH*.75);block(x,y-h,10,h,c.hex);box(x,y-h,10,h);text(c.name,x+12,y,{size:Math.min(3.5,groupH*.7),max:cell-13});});
  });
  const p=sheet.actual;
  box(p.x,p.y,p.w,p.h);block(p.x,p.y,p.w,p.bar,'#a41624');
  text(plan.previewOnly?'ขนาดอ้างอิงสำหรับจัดวาง · รอยืนยันสเปกพิมพ์':format==='pdf'?'Actual Size 1:1 (ขนาดโลโก้ 1:1)':'Actual Size / ขนาดโลโก้ (mm)',105,p.y+6.3,{size:4.5,color:'#fff',align:'center',max:190});
  if(focus.art&&plan.size.width>0&&plan.size.height>0){
    const f=actualFrame(plan),s=plan.size,x=f.x+s.x,y=f.y+s.y;
    if(focus.inks.some(c=>c.hex.toLowerCase()==='#ffffff'))block(x-.5,y-.5,s.width+1,s.height+1,'#d1d5db');
    ctx.drawImage(focus.art,f.x*k,f.y*k,f.w*k,f.h*k);
    const top=y-2;
    rule(x,top-5,.18,5);rule(x+s.width,top-5,.18,5);
    text(mmLabel(s.width)+' mm',x+s.width/2,top-1.5,{size:3,align:'center',max:Math.max(s.width,14)});
    rule(x+s.width+3,y,12,.18);rule(x+s.width+3,y+s.height,12,.18);
    text(mmLabel(s.height)+' mm',x+s.width+3,y+s.height/2+1,{size:2.8,max:18});
  }else text('Artwork not supplied',105,128,{size:3.8,align:'center'});
  if(plan.stickerPreviewNote)text(plan.stickerPreviewNote,105,149.5+sheet.shift,{size:2.8,color:'#555',align:'center',max:190});
  rows.forEach(row=>{
    const labelH=Math.min(4.7,row.h*.28);
    const [px,py,pw,ph]=picture(row.photo,row.x,row.y,row.w,Math.max(1,row.h-labelH),row.flipPhoto);
    if(plan.barrel&&row.art){const w=pw*(plan.overlay?.widthPct||22.8)/100,h=w/(plan.overlay?.aspect||6);ctx.drawImage(row.art,px+(pw-w)/2+w*(plan.overlay?.shiftXPct||0)/100,py+(ph-h)/2+h*(plan.overlay?.shiftYPct||0)/100,w,h);}
    text(row.label||row.color,105,row.y+row.h-.9,{size:Math.min(2.8,labelH*.65),color:'#263448',weight:600,align:'center',max:174});
  });
  // Minimal safety notice; no quantity, cards, SKU duplicates, or large dashboard footer.
  const notes=[DRAFT_NOTICE,plan.sample?'แบบตัวอย่าง':!plan.complete?'อาร์ตเวิร์กยังไม่ครบ':'','ด้านพิมพ์: '+plan.location,plan.flipPhoto?'ภาพจำลองพลิกด้าม':'',plan.placement?'จุดกึ่งกลาง X '+mmLabel(plan.penLength/2+plan.placement.x)+' / Y '+mmLabel(plan.placement.y)+' mm':'',plan.previewOnly?'รอยืนยันขนาดจริง':format==='pdf'?'Print 100% / Actual Size':'PNG: ใช้ขนาด mm ที่ระบุ'].filter(Boolean);
  text(notes.join(' · '),105,291.7,{size:2.55,color:'#494949',align:'center',max:194});
  if(audit)text('SCX Export '+audit.auditId+' · '+audit.exportedAtBangkok.replace('T',' ')+' ICT',105,295.2,{size:1.75,color:'#999',align:'center',max:194});
  return canvas;
}

// An A4 review sheet with a single RGB JPEG, not a vector production PDF. The full A4 canvas is placed without resizing.
export function draftPdfBlob(jpeg,width,height,audit=null){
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
  if(audit)obj(6,()=>add('<< /Producer (SCCUSTOM Smart Artwork Studio) /Subject (Export '+audit.auditId+
    ') /Keywords (UTC '+audit.exportedAtUtc+') >>'));
  const xref=length;
  add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(offset=>add(String(offset).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R'+(audit?' /Info 6 0 R':'')+' >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}

export async function createDraftFile(job,format){
  if(!['pdf','png'].includes(format))throw Error('ไฟล์ฉบับร่างรองรับ PDF หรือ PNG เท่านั้น');
  if(stickerPhotoSummary(job,PRODUCT,activeVariants(job))==='pending'){
    const productId=PRODUCT.id,handling=job.stickerHandling,revision=job.revision;
    await prepareStickerPhotos(job,{id:productId,variants:PRODUCT.variants.slice()},activeVariants(job));
    if(PRODUCT.id!==productId||job.stickerHandling!==handling||job.revision!==revision)throw Error('งานเปลี่ยนระหว่างเตรียมรูป กรุณาดาวน์โหลดใหม่');
  }
  const audit=createExportAudit(job,'draft-'+format);
  const plan=draftProofPlan(job),canvas=await renderDraft(plan,format,audit);
  const blob=format==='png'?await embedPngExportAudit(await toBlob(canvas,'image/png'),audit):
    draftPdfBlob(new Uint8Array(await (await toBlob(canvas,'image/jpeg',.94)).arrayBuffer()),canvas.width,canvas.height,audit);
  return {blob,name:plan.name+'.'+format,audit};
}

export async function downloadDraftProof(job,format){
  const {blob,name,audit}=await createDraftFile(job,format);
  downloadBlob(blob,name);
  recordExportAudit(audit);
}



