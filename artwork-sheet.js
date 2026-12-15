import {hasFreePlacement,artworkCentre} from './pen-area.js';
import {stickerPhoto,stickerPhotoSummary,stickerPhotoMessage,printSideLabel,printSide} from './sticker-photo.js?v=20261215-product-layout';
import {PRODUCT,productDisplayName,activeVariants,ink,position,safeFilename,variantInks,isEngraving,productionMethod,stickerHandlingLabel,printInkSummary,variantDisplayName} from './data.js';
import {artworkSvg} from './vector.js';
import {penOverlayFrame,validPrintArea} from './print-layout.js';
import {documentBrandName,brandLogoForJob} from './brand-logos.js?v=20261214-brand-sheet01';

// Customer-supplied document master: A4, two outlined header boxes, ruled fields,
// red actual-size band, then one horizontal product image per selected colour.
export const SHEET_MM={width:210,height:297};
export const ACTUAL_PANEL={x:5,y:101,w:200,h:42,bar:9};
export const PEN_AREA={x:18,y:156,w:174,h:128};
export function artworkSheetPlan(job){
  const variants=activeVariants(job);
  if(!variants.length)throw Error('เลือกสีด้ามอย่างน้อย 1 สีก่อนดาวน์โหลดฉบับร่าง');
  const layout=position(job), engraving=isEngraving(job);
  const barrel=['barrel','barrel-standard'].includes(layout.safe.locationId);
  const flipPhoto=printSide(job)==='standard';
  const rows=variants.map(v=>({
    id:v.id,color:v.name,code:variantDisplayName(v),label:productDisplayName(PRODUCT)+' · '+variantDisplayName(v),photo:stickerPhoto(job,PRODUCT,v),flipPhoto,
    inks:engraving?[]:variantInks(job,v.id).map(id=>{const c=ink(id);return {name:c.name,short:c.short,hex:c.hex};}),
    artwork:layout.parts.length?artworkSvg(job,v.id):null,
  }));
  const inkGroups=[];
  for(const row of engraving?[]:rows){
    const key=row.inks.map(c=>c.name).join('|');
    const found=inkGroups.find(g=>g.key===key);
    if(found)found.colors.push(row.color);
    else inkGroups.push({key,colors:[row.color],inks:row.inks});
  }
  const focus=rows.find(r=>r.id===job.selectedVariant)||rows[0];
  return {
    name:safeFilename(job.id)+'-R'+safeFilename(job.revision)+'-DRAFT',
    id:job.id,revision:job.revision,brand:brandLogoForJob(job),brandName:documentBrandName(job),
    customer:job.customer||'',representative:job.representative||'',po:job.po||'',ext:job.ext||'',
    product:productDisplayName(PRODUCT),productLines:productCodeLines(rows.map(r=>r.code)),stickerHandling:stickerHandlingLabel(job),stickerPreviewNote:stickerPhotoMessage(stickerPhotoSummary(job,PRODUCT,variants)),process:productionMethod(job),inkCount:engraving?0:job.inkCount,inkCheck:printInkSummary(job),engraving,
    location:barrel?printSideLabel(job):layout.safe.locationLabel,barrel,flipPhoto,previewOnly:PRODUCT.previewOnly===true||hasFreePlacement(job)||validPrintArea(job.printAreaOverride,PRODUCT),
    sample:layout.parts.some(p=>p.asset.sourceType==='demo'),
    complete:layout.parts.length===(layout.mode==='both'?2:1),
    size:{width:layout.width,height:layout.height,x:layout.x,y:layout.y,frameWidth:layout.safe.outerWidth,frameHeight:layout.safe.outerHeight},
    rows,focus,inkGroups,overlay:penOverlayFrame(layout.safe,PRODUCT.lengthMm,job),placement:artworkCentre(layout,job),penLength:PRODUCT.lengthMm,
  };
}
// Keep every selected SKU/colour in the Product field, without truncation.
export function productCodeLines(codes,maxChars=76){
  const lines=[];let line='';
  for(const code of codes){
    if(line&&(line+' · '+code).length>maxChars){lines.push(line);line='';}
    line+=(line?' · ':'')+code;
  }
  if(line)lines.push(line);
  return lines;
}
export function sheetLayout(plan){
  const count=plan.productLines?.length||0;
  const lineH=count?Math.min(4.2,28/count):4.2,shift=count*lineH;
  return {lineH,shift,actual:{...ACTUAL_PANEL,y:ACTUAL_PANEL.y+shift},pens:{...PEN_AREA,y:PEN_AREA.y+shift,h:PEN_AREA.h-shift}};
}
export const mmLabel=n=>Number(n).toFixed(2).replace(/\.?0+$/,'');
export function actualFrame(plan){
  const {size}=plan;
  // Centre the actual artwork bounding box rather than its enclosing print-area SVG.
  return {x:98-size.width/2-size.x,y:126+sheetLayout(plan).shift-size.height/2-size.y,w:size.frameWidth,h:size.frameHeight};
}
export function penRows(plan){
  const area=sheetLayout(plan).pens,rowH=Math.min(31,area.h/plan.rows.length);
  // For 1–4 colours keep full-width pen images; scale gently for larger sets.
  const start=area.y+(area.h-rowH*plan.rows.length)/2;
  return plan.rows.map((row,i)=>({...row,x:area.x,y:start+i*rowH,w:area.w,h:rowH}));
}

// Branded Customer Proof preserves vector/SVG geometry at physical A4 size.
export function customerProofMarkup(plan,escapeHtml,relFile){
  const e=escapeHtml,layout=sheetLayout(plan),p=layout.actual,f=actualFrame(plan),s=plan.size;
  const field=(label,value)=>`<div class="art-field"><b>${e(label)}</b><span>${e(value)}</span></div>`;
  const groups=plan.inkGroups.map(g=>`<div class="art-ink-group"><b>${e(plan.inkGroups.length===1?plan.process+' · '+plan.inkCheck.label:g.colors.join(', ')+' · '+plan.inkCheck.label)}</b>${g.inks.map(c=>`<span class="art-ink"><i style="background:${e(c.hex)}"></i>${e(c.name)}</span>`).join('')}</div>`).join('');
  const actual=plan.focus.artwork? `<div class="art-actual-svg" style="left:${f.x-p.x}mm;top:${f.y-p.y}mm;width:${f.w}mm;height:${f.h}mm">${plan.focus.artwork}</div>
    <div class="art-dimension-x" style="left:${f.x+s.x-p.x}mm;top:${f.y+s.y-p.y-7}mm;width:${s.width}mm">${mmLabel(s.width)} mm</div>
    <div class="art-dimension-y" style="left:${f.x+s.x+s.width-p.x+3}mm;top:${f.y+s.y-p.y}mm;height:${s.height}mm">${mmLabel(s.height)} mm</div>`:'<div class="art-missing">Artwork not supplied</div>';
  const photos=penRows(plan).map(row=>`<div class="art-pen-row" style="top:${row.y}mm;height:${row.h}mm"><div class="art-pen-frame"><img style="max-height:${Math.max(1,row.h-4.8)}mm${row.flipPhoto?';transform:scaleY(-1)':''}" src="${e(relFile(row.photo))}" alt="${e(row.color)}">${plan.barrel&&row.artwork?`<div class="art-pen-mark" style="width:${plan.overlay?.widthPct||22.8}%;aspect-ratio:${plan.overlay?.aspect||6};transform:translate(${-50+(plan.overlay?.shiftXPct||0)}%,${-50+(plan.overlay?.shiftYPct||0)}%)">${row.artwork}</div>`:''}</div><div class="art-pen-label">${e(row.label||row.color)}</div></div>`).join('');
  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>Customer Proof — ${e(plan.id)}</title><style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,Tahoma,sans-serif;color:#111;background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}.art-sheet{width:210mm;height:297mm;position:relative;overflow:hidden;background:#fff}.art-header{position:absolute;left:8mm;right:8mm;top:8mm;height:27mm;display:grid;grid-template-columns:64mm 1fr;gap:5mm}.art-brand,.art-heading{border:.35mm solid #111;display:flex;align-items:center;justify-content:center;padding:3mm}.art-brand{position:relative;padding:0;overflow:hidden;border:0;outline:.35mm solid #111}.art-brand img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.art-heading{font-weight:800;font-size:19pt;text-align:center;line-height:1.1}.art-meta{position:absolute;left:8mm;right:8mm;top:39mm;display:grid;grid-template-columns:1fr 1fr;gap:3mm 4mm}.art-field{display:flex;align-items:baseline;gap:1mm;min-width:0;font-size:10pt;height:5mm;line-height:1.1}.art-field b{white-space:nowrap;font-size:11pt}.art-field span{flex:1;min-width:0;border-bottom:.2mm solid #111;min-height:4.5mm;overflow-wrap:anywhere;font-size:9pt}.art-product{grid-column:1/-1}.art-product-codes{display:grid;line-height:1;gap:0;margin-left:19mm}.art-product-codes span{display:block;height:${layout.lineH}mm;font-size:${Math.min(9,layout.lineH*2.3)}pt;white-space:nowrap}.art-process{position:absolute;left:8mm;right:8mm;top:${73+layout.shift}mm;height:27mm;overflow:hidden}.art-process>strong{font-size:14pt;display:block;margin-bottom:1mm}.art-ink-group{display:flex;align-items:center;gap:2mm;font-size:${plan.inkGroups.length>2?'7pt':'10pt'};line-height:1.2;min-width:0;margin:.7mm 0}.art-ink-group b{min-width:52mm;font-weight:400;max-width:54mm;overflow-wrap:anywhere}.art-ink{display:inline-flex;gap:1.3mm;align-items:center;min-width:0;overflow-wrap:anywhere}.art-ink i{flex:none;width:11mm;height:4mm;border:.15mm solid #777}.art-actual{position:absolute;left:${p.x}mm;top:${p.y}mm;width:${p.w}mm;height:${p.h}mm;outline:.3mm solid #111}.art-actual h2{margin:0;height:${p.bar}mm;display:grid;place-items:center;font-size:13pt;font-weight:500;color:white;background:#a41624}.art-actual-svg{position:absolute;${plan.focus.inks.some(c=>c.hex.toLowerCase()==='#ffffff')?'background:#d1d5db;':''}}.art-actual-svg>svg{display:block;width:100%;height:100%}.art-dimension-x{position:absolute;text-align:center;font-size:8pt;white-space:nowrap;height:5mm;border-left:.15mm solid #111;border-right:.15mm solid #111}.art-dimension-y{position:absolute;min-height:3mm;width:13mm;display:flex;align-items:center;white-space:nowrap;border-top:.15mm solid #111;border-bottom:.15mm solid #111;font-size:8pt}.art-missing{position:absolute;top:22mm;left:0;right:0;text-align:center;font-size:11pt}.art-pen-row{position:absolute;left:18mm;right:18mm;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:.5mm}.art-pen-label{font-size:8pt;text-align:center;line-height:1.1;max-width:100%;overflow-wrap:anywhere}.art-pen-frame{position:relative;display:inline-block;max-width:100%}.art-pen-frame img{display:block;width:auto;height:auto;max-width:174mm;object-fit:contain}.art-pen-mark{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}.art-pen-mark svg{width:100%;height:100%;display:block}.art-footer{position:absolute;left:8mm;right:8mm;bottom:3mm;font-size:7pt;color:#444;text-align:center}.art-toolbar{position:fixed;right:15px;top:15px;z-index:5;padding:12px 18px;background:#102c47;color:white;border:0;border-radius:6px;font-weight:700;cursor:pointer}#proof-status{position:fixed;right:15px;top:55px;background:white;padding:12px;border:1px solid #a41624;z-index:5}@media print{.art-toolbar,#proof-status{display:none}.art-sheet{break-inside:avoid}}
</style></head><body><button id="proof-print" class="art-toolbar" disabled>Print / Save as PDF</button><p id="proof-status" role="status" hidden></p><main class="art-sheet"><header class="art-header"><div class="art-brand"><img src="${e(plan.brand.url)}" alt="${e(plan.brand.name)}" class="brand-img"></div><div class="art-heading">ARTWORK FOR ${e(String(plan.process).toUpperCase())}</div></header><section class="art-meta">${field('Customer Name :',plan.customer)}${field('Representative :',plan.representative)}${field('P.O.#',plan.po)}${field('EXT.#',plan.ext)}${field('Size :',s.width?mmLabel(s.width)+' × '+mmLabel(s.height)+' mm':'—')}${field('Sticker :',plan.stickerHandling)}<div class="art-product">${field('Product :',plan.product)}<div class="art-product-codes">${(plan.productLines||[]).map(line=>`<span>${e(line)}</span>`).join('')}</div></div></section><section class="art-process"><strong>${plan.engraving?'Production Method :' :'Colour Process :'}</strong>${plan.engraving?'<div class="art-ink-group">Engraving · No ink · Preview only, factory specification pending</div>':groups}</section><section class="art-actual"><h2>Actual Size 1:1 (ขนาดโลโก้ 1:1)</h2>${actual}</section>${photos}<footer class="art-footer">Print 100% / Actual Size · ภาพสีและตำแหน่งเป็นภาพจำลอง · ด้านที่พิมพ์: ${e(plan.location)}${plan.placement?' · X '+mmLabel(plan.penLength/2+plan.placement.x)+' / Y '+mmLabel(plan.placement.y)+' mm':''}${plan.flipPhoto?' · ภาพจำลองพลิกด้าม':''}${plan.sample?' · แบบตัวอย่าง':''} · ตรวจสอบก่อนผลิต${plan.stickerPreviewNote?' · '+e(plan.stickerPreviewNote):''}</footer></main></body></html>`;
}


