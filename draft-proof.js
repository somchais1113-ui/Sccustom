import {PRODUCT,activeVariants,ink,position,relFile,safeFilename,variantInks} from './data.js';
import {artworkSvg,svgDataUri} from './vector.js';
import {downloadBlob} from './exporter.js';

export const DRAFT_NOTICE='ฉบับร่าง • สำหรับตรวจแบบ • ไม่ใช่ไฟล์ผลิต';

export function draftProofPlan(job){
  const variants=activeVariants(job);
  if(!variants.length)throw Error('เลือกสีด้ามอย่างน้อย 1 สีก่อนดาวน์โหลดฉบับร่าง');
  const layout=position(job);
  const rows=variants.map(v=>({
    id:v.id,color:v.name,qty:Number(job.variants[v.id].qty)||0,photo:v.photo,
    inks:variantInks(job,v.id).map(id=>ink(id).short).join(' + '),
    artwork:layout.parts.length?artworkSvg(job,v.id):null,
  }));
  return {
    name:safeFilename(job.id)+'-R'+safeFilename(job.revision)+'-DRAFT',
    id:job.id,revision:job.revision,product:PRODUCT.name,location:layout.safe.locationLabel,
    barrel:layout.safe.locationId==='barrel',sample:layout.parts.some(p=>p.asset.sourceType==='demo'),
    complete:layout.parts.length===(layout.mode==='both'?2:1),
    rows,focus:rows.find(r=>r.id===job.selectedVariant)||rows[0],
    total:rows.reduce((sum,r)=>sum+r.qty,0),
  };
}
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

async function renderDraft(plan){
  const rows=await Promise.all(plan.rows.map(async row=>{
    const [photo,art]=await Promise.all([loadImage(relFile(row.photo)),row.artwork?loadImage(svgDataUri(row.artwork)):null]);
    return {...row,photo,art};
  }));
  const focus=rows.find(row=>row.id===plan.focus.id),canvas=document.createElement('canvas');
  const w=1440,columns=rows.length>1?2:1,band=174,card=(w-132)/columns;
  const h=492+Math.ceil(rows.length/columns)*band;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('เบราว์เซอร์ไม่สามารถสร้างภาพฉบับร่างได้');
  const block=(x,y,width,height,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,width,height);};
  const line=(value,x,y,{size=27,color='#253f59',weight=400,max=w-112}={})=>{
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial, Tahoma, sans-serif';
    ctx.fillText(String(value),x,y,max);
  };
  block(0,0,w,h,'#fff');block(0,0,w,16,'#123b61');
  line('SCCUSTOM / ARTWORK REVIEW',56,67,{size:24,weight:700});
  line(DRAFT_NOTICE,56,134,{size:47,weight:700,color:'#815013'});
  line(plan.product+'   |   '+plan.id+' / Rev. '+plan.revision,56,185,{size:31,weight:700});
  line(plan.location+'   |   '+rows.length+' สี   |   รวม '+plan.total.toLocaleString('en-US')+' ด้าม',56,226);
  block(56,250,w-112,151,'#eef3f8');
  line('ภาพขยายแบบ · '+focus.color,75,285,{weight:700});
  if(focus.art)contained(ctx,focus.art,92,298,w-184,78);
  else line('ยังไม่มีแบบให้แสดง',76,354);
  const note=plan.sample?'มีอาร์ตเวิร์กตัวอย่าง':!plan.complete?'ยังใส่อาร์ตเวิร์กไม่ครบ':'';
  const placement=plan.barrel?'ตำแหน่งบนด้ามเป็นภาพจำลอง':'รูปสินค้าไม่แสดงตำแหน่งนี้ ให้ดูภาพขยายด้านบน';
  line([placement,note,'ไม่ใช่ขนาดจริงหรือสีจริง'].filter(Boolean).join('  •  '),56,445,{size:26,color:'#52667b'});
  rows.forEach((row,i)=>{
    const x=56+i%columns*(card+20),y=466+Math.floor(i/columns)*band;
    block(x,y,card,152,'#f4f7fa');
    line(row.color+'  ·  '+row.qty.toLocaleString('en-US')+' ด้าม',x+18,y+33,{weight:700,max:card-36});
    line(row.inks,x+18,y+61,{size:20,max:card-36});
    const [px,py,pw,ph]=contained(ctx,row.photo,x+26,y+68,card-52,76);
    if(plan.barrel&&row.art)ctx.drawImage(row.art,px+pw*.406,py+ph*.37,pw*.228,ph*.23);
  });
  return canvas;
}

// An A4 review sheet with a single RGB JPEG, not a vector/scale-accurate production PDF.
export function draftPdfBlob(jpeg,width,height){
  const W=595.28,H=841.89,margin=28;
  const scale=Math.min((W-2*margin)/width,(H-2*margin)/height);
  const iw=(width*scale).toFixed(3),ih=(height*scale).toFixed(3);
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
  const plan=draftProofPlan(job),canvas=await renderDraft(plan);
  const blob=format==='png'?await toBlob(canvas,'image/png'):
    draftPdfBlob(new Uint8Array(await (await toBlob(canvas,'image/jpeg',.94)).arrayBuffer()),canvas.width,canvas.height);
  downloadBlob(blob,plan.name+'.'+format);
}
