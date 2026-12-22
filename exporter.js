import {artworkCentre,photoStyle} from './pen-area.js';
import {stickerPhoto,printSideLabel,printSide} from './sticker-photo.js?v=20261215-product-layout';
import {artworkParts,layoutFingerprint,printableRows,printableText,textLineCount} from './print-layout.js';
import { brandLogoForJob, documentBrandName } from './brand-logos.js?v=20261214-brand-sheet01';
import {PRODUCT,productDisplayName,activeVariants,escapeHtml,ink,variantInks,safeFilename,relFile,position,isEngraving,stickerHandlingLabel,printInkSummary,inkAssignmentStatus} from './data.js';
import {artworkSvg} from './vector.js';
import {artworkSheetPlan,customerProofMarkup} from './artwork-sheet.js?v=20261215-product-layout';
import {createExportAudit,recordExportAudit,exportAuditPayload,embedSvgExportAudit,auditFileEntries} from './export-audit.js';

export function preflight(job){
  const issues=[];
  const active=activeVariants(job);
  if(active.length===0)issues.push({level:'block',code:'variants',text:'ต้องเลือกสีด้ามอย่างน้อย 1 สี'});
  if(!(job.customer||'').trim())issues.push({level:'warn',text:'ยังไม่ได้ระบุชื่อลูกค้า'});
  const layout=position(job), engraving=isEngraving(job);
  const parts=artworkParts(job);
  if(engraving||!layout.safe.verified)issues.push({level:'warn',code:'profile',text:'พื้นที่พิมพ์อ้างอิงจากการจัดวางปัจจุบัน ยังไม่ใช่สเปกที่โรงงานรับรอง'});
  const actual=layout.parts.filter(p=>p.asset.sourceType!=='demo'&&p.width>0&&p.height>0&&(p.asset.vector&&p.asset.markup||p.asset.data||p.kind==='text'&&printableText(job.textArtwork).trim()));
  if(!actual.length)issues.push({level:'block',code:'artwork',text:'ใส่โลโก้หรือข้อความก่อนส่งออก'});
  else if(layout.mode==='both'&&actual.length!==2)issues.push({level:'warn',code:'artwork',text:'ส่งออกเฉพาะ Artwork ที่มีอยู่'});
  if(parts.some(p=>!p.asset.vector))issues.push({level:'warn',code:'vector',text:'SVG จะมีภาพฝังหรือข้อความที่ยังแก้ไขได้ตามต้นฉบับ'});
  if(parts.some(p=>p.kind==='text'&&p.asset.vector&&
    (p.asset.text!==printableText(job.textArtwork)||(p.asset.trackingEm||0)!==(job.textArtwork?.trackingEm||0))))
    issues.push({level:'warn',code:'vector',text:'ข้อความหรือช่องไฟไม่ตรงกับเส้นเวกเตอร์ กรุณาแปลงเป็นเส้นใหม่'});
  const rowSizes=printableRows(job.textArtwork).map(row=>row.size);
  if(parts.some(p=>p.kind==='text'&&p.asset.vector&&rowSizes.some((size,i)=>size!==(p.asset.lineSizes?.[i]??100)))){
    issues.push({level:'warn',code:'vector',text:'ขนาดฟอนต์ไม่ตรงกับเส้นเวกเตอร์ กรุณาแปลงเป็นเส้นใหม่'});
  }
  if(parts.some(p=>p.kind==='text')&&textLineCount(job.textArtwork)===3)
    issues.push({level:'warn',code:'text-lines',text:'ข้อความ 3 บรรทัดอาจเล็กมาก เสี่ยงสกรีนแล้วอ่านยาก กรุณาตรวจตัวอย่างที่ขนาดจริง'});
  if(parts.some(p=>p.asset.originalFormat==='ai'&&!p.asset.vector))issues.push({level:'block',code:'ai-preview',text:'AI ใช้ดูแบบเท่านั้น กรุณา Export SVG แบบ Outline ก่อนส่งไฟล์ผลิต'});
  const inkCheck=printInkSummary(job);
  if(!engraving&&(![1,2].includes(job.inkCount)||inkAssignmentStatus(job).unassigned.length))issues.push({level:'block',code:'ink-mapping',text:'กำหนดสีต้นฉบับให้ครบใน Ink 1 หรือ Ink 2 ก่อนส่งออกผลิต (สูงสุด 2 สี)'});
  if(inkCheck.kind==='review')issues.push({level:'warn',code:'inks',text:inkCheck.detail});
  if(job.designReview?.status==='pending')issues.push({level:'warn',code:'design',text:'Design Review ยังไม่เสร็จ'});
  if(job.customerApproved&&job.approvalLayoutKey!==layoutFingerprint(job,PRODUCT))
    issues.push({level:'warn',code:'approval',text:'Artwork เปลี่ยนจาก Revision ที่อนุมัติ'});
  if(active.some(v=>(Number(job.variants[v.id].qty)||0)<=0))issues.push({level:'warn',text:'สีด้ามที่เลือกบางสีมีจำนวน 0'});
  if(!engraving&&active.some(v=>variantInks(job,v.id).includes('white')))issues.push({level:'warn',text:'ตัวอย่างปากการุ่นนี้มีพื้นที่พิมพ์สีขาว — หมึกสีขาวอาจมองไม่เห็น ควรตรวจวัสดุและสีผิวจริง'});
  return issues;
}
export function canExportProduction(job){return preflight(job).every(x=>x.level!=='block');}
export function canSeparateProduction(job){return !isEngraving(job)&&printInkSummary(job).kind==='matched'&&!preflight(job).some(i=>['vector','artwork'].includes(i.code));}
function requireArtwork(job){const blocker=preflight(job).find(i=>i.level==='block');if(blocker)throw Error(blocker.text);}
function toBytes(value){return value instanceof Uint8Array?value:new TextEncoder().encode(value);}
function u16(arr,pos,n){arr[pos]=n&255;arr[pos+1]=(n>>>8)&255;}
function u32(arr,pos,n){arr[pos]=n&255;arr[pos+1]=(n>>>8)&255;arr[pos+2]=(n>>>16)&255;arr[pos+3]=(n>>>24)&255;}
const crcTable=(()=>{const tab=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;tab[n]=c>>>0;}return tab;})();
function crc32(data){let c=0xffffffff;for(let i=0;i<data.length;i++)c=crcTable[(c^data[i])&255]^(c>>>8);return(c^0xffffffff)>>>0;}
export function zipFile(entries){
  let offset=0; const local=[],central=[];
  for(const [filename,content] of entries){
    const name=toBytes(filename),data=toBytes(content),crc=crc32(data);
    const head=new Uint8Array(30+name.length);u32(head,0,0x04034b50);u16(head,4,20);u16(head,6,0x0800);u16(head,8,0);u32(head,14,crc);u32(head,18,data.length);u32(head,22,data.length);u16(head,26,name.length);head.set(name,30);
    local.push(head,data);
    const cent=new Uint8Array(46+name.length);u32(cent,0,0x02014b50);u16(cent,4,20);u16(cent,6,20);u16(cent,8,0x0800);u32(cent,16,crc);u32(cent,20,data.length);u32(cent,24,data.length);u16(cent,28,name.length);u32(cent,38,filename.endsWith('/')?16:0);u32(cent,42,offset);cent.set(name,46);central.push(cent);
    offset+=head.length+data.length;
  }
  const centralLen=central.reduce((n,a)=>n+a.length,0);
  const tail=new Uint8Array(22);u32(tail,0,0x06054b50);u16(tail,8,entries.length);u16(tail,10,entries.length);u32(tail,12,centralLen);u32(tail,16,offset);
  return new Blob([...local,...central,tail],{type:'application/zip'});
}
export function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function downloadText(text,name,type='image/svg+xml'){downloadBlob(new Blob([text],{type}),name);}
export function createProductionSvgFile(job){
  requireArtwork(job);
  const active=activeVariants(job);const variant=active.find(v=>v.id===job.selectedVariant)||active[0];
  if(!variant)throw Error('ยังไม่ได้เลือกสีด้าม');
  const audit=createExportAudit(job,'production-svg',{variantId:variant.id});
  const blob=new Blob([embedSvgExportAudit(artworkSvg(job,variant.id),audit)],{type:'image/svg+xml'});
  return {blob,name:safeFilename(job.id)+'-'+variant.id+'-1to1.svg',audit};
}
export function exportSvg(job){
  const {blob,name,audit}=createProductionSvgFile(job);
  downloadBlob(blob,name);
  recordExportAudit(audit);
}
export function createProductionZipFile(job){
  requireArtwork(job);
  const groups=new Map();
  for(const v of activeVariants(job)){
    const keys=isEngraving(job)?[]:variantInks(job,v.id);const signature=keys.join('__');
    if(!groups.has(signature))groups.set(signature,{inks:keys,variants:[]});
    groups.get(signature).variants.push(v);
  }
  const audit=createExportAudit(job,'production-zip');
  const entries=[];
  const separable=canSeparateProduction(job);
  let num=0;
  const summary=[];
  for(const [,group] of groups){
    ++num;const groupId='INK-GROUP-'+String(num).padStart(2,'0');
    const exemplar=group.variants[0].id;
    entries.push([groupId+'/ARTWORK-COMPOSITE-1to1.svg',artworkSvg(job,exemplar)]);
    if(separable)group.inks.forEach((inkId,i)=>entries.push([groupId+`/SEPARATION-${i+1}-${safeFilename(ink(inkId).short)}-1to1.svg`,artworkSvg(job,exemplar,i)]));
    summary.push({group:groupId,barrelColours:group.variants.map(v=>v.en),inks:group.inks.map(id=>ink(id).name),separationsIncluded:separable});
  }
  const manifest={system:'SCCUSTOM Smart Artwork Studio',job:job.id,revision:job.revision,customer:job.customer,model:PRODUCT.model,process:PRODUCT.printProcess,printSide:printSideLabel(job),inkCount:printInkSummary(job).count,stickerHandling:stickerHandlingLabel(job),printAreaMm:[position(job).safe.outerWidth,position(job).safe.outerHeight],artworkSizeMm:[position(job).width,position(job).height],artworkCentreFromPenMidpointMm:artworkCentre(position(job),job),safeLayout:{location:position(job).safe.locationId,profileRevision:position(job).safe.version,clearances:position(job).safe.margins,gapMm:position(job).gap},quantity:activeVariants(job).reduce((sum,v)=>sum+Number(job.variants[v.id].qty||0),0),approvalRecordedAt:job.approvedAt||null,profileVerified:position(job).safe.verified,customerApproved:!!job.customerApproved&&job.approvalLayoutKey===layoutFingerprint(job,PRODUCT),separationsIncluded:separable,sourceInkMap:isEngraving(job)?[]:inkAssignmentStatus(job).groups.map(g=>({source:g.key,ink:g.slot===null?null:g.slot+1})),inkGroups:summary,notes:preflight(job).map(i=>i.text)};
  manifest.exportAuditId=audit.auditId;
  manifest.exportedAtUtc=audit.exportedAtUtc;
  manifest.exportedAtBangkok=audit.exportedAtBangkok;
  entries.push(['JOB-MANIFEST.json',JSON.stringify(manifest,null,2)]);
  entries.push(['IMPORTANT-READ-ME.txt','SCCUSTOM Artwork Export\n\nSVG dimensions: '+position(job).safe.outerWidth+' × '+position(job).safe.outerHeight+' mm. Print at 100%.\n'+(separable?'Composite and separations use RGB preview equivalents, not native spot colours.':isEngraving(job)?'Engraving layout; no ink separations.':'Composite artwork included; ink separations not generated because vector paths or matching ink slots are unavailable.')+'\nExport is independent of approval. Dimensions and materials are not certified by this application.\n']);
  entries.push(['AUDIT-LOG.json',exportAuditPayload(audit,auditFileEntries(entries))]);
  return {blob:zipFile(entries),name:safeFilename(job.id)+'-production-rev'+job.revision+'.zip',audit,entries};
}
export function exportProductionZip(job){
  const {blob,name,audit}=createProductionZipFile(job);
  downloadBlob(blob,name);recordExportAudit(audit);
}
export function designReviewEntries(job){
  const first=activeVariants(job).find(v=>v.id===job.selectedVariant)||activeVariants(job)[0]||PRODUCT.variants[0];
  const p=position(job);
  return [
    ['DESIGN-REVIEW.txt',[
      'ส่งให้ Design ตรวจเท่านั้น — ไม่ใช่ไฟล์ผลิต',
      'งาน '+job.id+' / Revision '+job.revision,
      'สินค้า '+PRODUCT.id+' / '+PRODUCT.printProcess+' / '+p.safe.locationLabel,
      'ฉลากสินค้า: '+stickerHandlingLabel(job),
      'สเปกกรอบ '+(p.safe.version||'ยังไม่ตั้ง')+' / '+(p.safe.verified?'ยืนยันแล้ว':'ยังไม่ยืนยัน'),
      'กรอบใน '+p.safe.width+' × '+p.safe.height+' mm / ระยะระหว่างชิ้น '+p.gap+' mm',
      'สิ่งที่ขอให้ตรวจ: '+(job.designReview?.note||'เส้นบาง ช่องว่างในตัวอักษร หรือรายละเอียดเล็ก'),
      'เปิด PROJECT.json ด้วย SCCUSTOM เพื่อแก้การจัดวาง หรือขอไฟล์ต้นฉบับจากลูกค้าเพื่อแก้รายละเอียดโลโก้',
    ].join('\n')],
    ['DESIGN-PREVIEW.svg',artworkSvg(job,first.id,-1,{guides:true})],
    ['PROJECT.json',JSON.stringify({app:'SCCUSTOM',version:1,project:job},null,2)]
  ];
}
export function exportDesignReview(job){
  const audit=createExportAudit(job,'design-review-zip');
  const entries=designReviewEntries(job);
  entries.push(['AUDIT-LOG.json',exportAuditPayload(audit,auditFileEntries(entries))]);
  downloadBlob(zipFile(entries),safeFilename(job.id)+'-design-review.zip');
  recordExportAudit(audit);
}
function brandHeader(job){
  const logo=brandLogoForJob(job);
  if(!logo)return '<div class="brand-wordmark">'+escapeHtml(documentBrandName(job))+'</div>';
  return `<img src="${escapeHtml(logo.url)}" alt="${escapeHtml(logo.name)}" class="brand-img"/>`;
}
function penLine(v,job,overlay){const raw=artworkSvg(job,v.id),f=photoStyle(v.photoFrame),w=Math.min(84,9.5*f.aspect);return `<div class="pen-line"><div class="pen-photo" style="width:${w}mm;height:${w/f.aspect}mm"><div class="spec-photo-crop"><img style="width:${f.widthPct}%;left:${f.leftPct}%${printSide(job)==='standard'?';transform:scaleY(-1)':''}" src="${escapeHtml(relFile(stickerPhoto(job,PRODUCT,v)))}" alt="${escapeHtml(v.en)}"/></div><div class="mark-overlay" style="left:50%;top:50%;width:${overlay.widthPct}%;height:auto;aspect-ratio:${overlay.aspect};transform:translate(${-50+overlay.shiftXPct}%,${-50+overlay.shiftYPct}%)">${['barrel','barrel-standard'].includes(position(job).safe.locationId)?raw:''}</div></div><span class="pen-name"><b>${escapeHtml(v.name)}</b> (${escapeHtml(v.en)})</span><span class="pen-qty">${Number(job.variants[v.id].qty||0).toLocaleString('en-US')} ด้าม</span></div>`;}
function inkLegend(job){return activeVariants(job).map(v=>`<tr><td><span class="dot" style="background:${v.swatch}"></span>${escapeHtml(v.name)} / ${escapeHtml(v.en)}</td><td>${variantInks(job,v.id).map(x=>escapeHtml(ink(x).name)).join(' + ')}</td><td>${escapeHtml(job.variants[v.id].qty)}</td></tr>`).join('');}
function printTemplate(job,mode){
  const active=activeVariants(job),first=active.find(v=>v.id===job.selectedVariant)||active[0];
  if(!first)throw Error('ต้องเลือกสีด้ามก่อน');
  const layout=position(job);
  const actual=artworkSvg(job,first.id),proof=mode==='proof',overlay=artworkSheetPlan(job).overlay;
  const date=new Date().toLocaleDateString('th-TH');
  const amount=active.reduce((t,v)=>t+Number(job.variants[v.id].qty||0),0);
  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${proof?'Customer Proof':'Production Specification'} — ${escapeHtml(job.id)}</title>
<style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,Tahoma,sans-serif;color:#1d2836;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:white}.sheet{width:210mm;min-height:297mm;padding:6mm 10mm 6mm;position:relative}.top{display:flex;border:1px solid #d5dfe8;border-radius:8px;overflow:hidden;min-height:17mm}.brand{width:64mm;height:27mm;align-self:center;flex:none}.brand-img{display:block;width:100%;height:100%;object-fit:contain}.brand-wordmark{font-style:italic;font-weight:900;font-size:20pt;color:#132f4b;letter-spacing:-1px}.heading{flex:1;padding:6mm 7mm}.heading strong{font-size:17pt;display:block;letter-spacing:.1px}.heading small{font-size:9pt;color:#63748a}.darkstrip{background:#112f4c;height:2mm}.meta{margin:2mm 0 1mm;display:grid;grid-template-columns:1fr 1fr;gap:3mm 5mm}.meta>div{border-bottom:1px solid #e1e6ec;padding:.5mm 0 1mm;font-size:8.3pt}.label{color:#6d7b8c;font-size:8pt;display:block;margin-bottom:1mm}.h{font-weight:800;margin:2mm 0 1mm;font-size:11pt;border-bottom:1px solid #ced9e5;padding-bottom:2mm}.actual{background:#f0f3f6;padding:2mm 5mm;border-radius:5px;text-align:center;min-height:16mm}.actual svg{display:block;margin:4mm auto 2mm;max-width:none;max-height:none}.actual .sz{font-weight:700;font-size:9pt}.actual .remark{font-size:7.4pt;color:#5d7183}.pens{display:grid;grid-template-columns:1fr 1fr;gap:1.5mm}.pen-line{border:1px solid #e2e9f0;border-radius:5px;padding:.7mm 2mm;min-width:0}.pen-photo{position:relative;width:100%;height:9.5mm;display:flex;align-items:center}.pen-photo{margin:auto}.spec-photo-crop{position:absolute;inset:0;overflow:hidden}.spec-photo-crop img{position:absolute;top:0;height:100%;object-fit:fill}.pen-photo .mark-overlay{position:absolute;width:20.5%;height:25%;left:43%;top:38%;display:flex;align-items:center;justify-content:center}.pen-photo .mark-overlay svg{width:100%;height:100%}.pen-name{font-size:7.5pt}.pen-qty{float:right;font-size:7.5pt;color:#64748b}.table{width:100%;border-collapse:collapse;font-size:8pt}.table td,.table th{border-bottom:1px solid #e3e9ee;padding:1.2mm;text-align:left}.table th{background:#eff3f8;color:#38506a}.dot{display:inline-block;width:2.5mm;height:2.5mm;border-radius:3px;margin-right:2mm;border:1px solid #999;vertical-align:middle}.notices{background:#f5f7fa;border-radius:4px;padding:2mm 3mm;font-size:6.8pt;line-height:1.55;color:#405469}.notices div{margin:1mm 0}.signrow{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:2mm}.sign{border:1px solid #cbd5e1;border-radius:4px;min-height:10mm;padding:2mm 3mm;font-size:8pt}.sign .dash{border-bottom:1px solid #a9b6c6;margin:3mm 5mm 1mm}.foot{position:absolute;bottom:6mm;left:10mm;right:10mm;display:flex;justify-content:space-between;border-top:1px solid #dce4ec;padding-top:2mm;color:#718096;font-size:7pt}button{position:fixed;right:18px;top:15px;padding:12px 18px;background:#0d3762;color:white;border:0;border-radius:6px;cursor:pointer;font:600 14px Arial;z-index:10}@media print{button,#proof-status{display:none}.sheet{page-break-after:always}}
</style></head><body><button id="proof-print" disabled>Print / Save as PDF</button><p id="proof-status" role="status" hidden></p><main class="sheet"><div class="top"><div class="brand">${brandHeader(job)}</div><div class="heading"><strong>${proof?'ARTWORK FOR '+escapeHtml(String(PRODUCT.printProcess).toUpperCase()):'PRODUCTION SPECIFICATION'}</strong><small>${proof?'CUSTOMER ARTWORK APPROVAL':'TECHNICAL DETAILS'}</small></div></div><div class="darkstrip"></div>
<section class="meta"><div><span class="label">Customer Name</span>${escapeHtml(job.customer)||'—'}</div><div><span class="label">Representative</span>${escapeHtml(job.representative)||'—'}</div><div><span class="label">P.O. Number</span>${escapeHtml(job.po)||'—'}</div><div><span class="label">EXT. / Reference</span>${escapeHtml(job.ext)||'—'}</div><div><span class="label">Product / Model</span>${escapeHtml(productDisplayName(PRODUCT))} · ${active.map(v=>escapeHtml((v.sku||v.sourceCode||'รอยืนยันรหัส')+'_'+v.name)).join(' · ')}</div><div><span class="label">Job / Revision / Date</span>${escapeHtml(job.id)} / Rev.${job.revision} / ${date}</div><div><span class="label">Print Process / Colours</span>${escapeHtml(PRODUCT.printProcess)} / ${escapeHtml(printInkSummary(job).label)}</div><div><span class="label">ด้านที่ต้องการพิมพ์</span>${escapeHtml(printSideLabel(job))}</div><div><span class="label">Sticker / ฉลากสินค้า</span>${escapeHtml(stickerHandlingLabel(job))}</div><div><span class="label">Total Quantity</span>${amount.toLocaleString('en-US')} ด้าม / ${active.length} variants</div></section>
<h3 class="h">ACTUAL SIZE 1:1 — ARTWORK</h3><div class="actual"><div class="sz">${layout.safe.outerWidth} × ${layout.safe.outerHeight} mm (Maximum Print Area) · Safe ${layout.safe.width} × ${layout.safe.height} mm${layout.safe.verified?'':' (Current layout estimate)'}</div>${actual}<div class="remark">Artwork area above uses mm dimensions in printed output at 100%. Do not use Fit to Page.</div></div>
${printSide(job)==='standard'?'<p class="remark">ภาพจำลองพลิกด้าม · ตรวจตำแหน่งกับชิ้นงานจริงก่อนผลิต</p>':''}<h3 class="h">PRODUCT PREVIEW — ${active.length} BARREL COLOUR${active.length>1?'S':''}</h3><div class="pens">${active.map(v=>penLine(v,job,overlay)).join('')}</div>
<h3 class="h">PRINT COLOUR & QUANTITY MAP</h3><table class="table"><thead><tr><th>Barrel colour</th><th>Ink colour(s) / Named reference</th><th>Qty</th></tr></thead><tbody>${inkLegend(job)}</tbody></table>
<h3 class="h">PRINT DETAILS</h3><div class="notices">Artwork: ${layout.width.toFixed(2)} × ${layout.height.toFixed(2)} mm · Pen: ${PRODUCT.lengthMm} mm · Centre from pen midpoint: X ${artworkCentre(layout,job).x.toFixed(2)} / Y ${artworkCentre(layout,job).y.toFixed(2)} mm · ${layout.safe.verified?'Configured profile':'Current layout estimate'}</div>
<div class="foot"><span>SCCUSTOM • Smart Artwork Studio</span><span>${escapeHtml(job.id)} · Rev.${job.revision} · ${proof?'Customer proof':'Production spec'} · Page 1/1</span></div></main></body></html>`;
}
export function openPdfPrint(job,mode){
  requireArtwork(job);
  const audit=createExportAudit(job,mode==='proof'?'customer-proof-pdf':'production-spec-pdf');
  const source=mode==='proof'?customerProofMarkup(artworkSheetPlan(job),escapeHtml,relFile):printTemplate(job,mode);
  // Place provenance outside product/artwork geometry and keep it faint when printed.
  const printStyle='<style>.sc-export-audit{position:fixed;bottom:.8mm;left:8mm;right:8mm;'+
    'font:5.3pt Arial,Tahoma,sans-serif;color:#999;text-align:center;pointer-events:none;z-index:1}'+
    '@media screen{.sc-export-audit{display:none}}</style>';
  const html=source.replace('</head>',printStyle+'</head>').replace('</body>',
    '<div class="sc-export-audit">Export '+audit.auditId+' · '+audit.exportedAtBangkok.replace('T',' ')+' ICT</div></body>');
  const popup=window.open('','_blank');
  if(!popup)throw Error('เบราว์เซอร์บล็อกหน้าต่าง PDF กรุณาอนุญาต Pop-ups สำหรับเว็บไซต์นี้');
  popup.document.open();popup.document.write(html);popup.document.close();popup.focus();
  const logo=popup.document.querySelector('.brand-img');
  const button=popup.document.getElementById('proof-print');
  const status=popup.document.getElementById('proof-status');
  // Allow a missing logo to fall back to its real brand name, not a fake logo.
  const fallback=()=>{if(logo){const name=popup.document.createElement('strong');name.className='brand-wordmark';name.textContent=documentBrandName(job);logo.replaceWith(name);}button.disabled=false;status.hidden=true;};
  button.disabled=false;
  if(logo){
    logo.addEventListener('error',fallback,{once:true});
    if(logo.complete&&!logo.naturalWidth)fallback();
  }
  button.addEventListener('click',()=>{recordExportAudit(audit);popup.print();});
}




