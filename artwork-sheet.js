import {PRODUCT,activeVariants,ink,position,safeFilename,variantInks} from './data.js';
import {artworkSvg} from './vector.js';
import {brandLogos} from './brand-logos.js';

// Customer-supplied document master: A4, two outlined header boxes, ruled fields,
// red actual-size band, then one horizontal product image per selected colour.
export const SHEET_MM={width:210,height:297};
// Gemini HTML master: 15 mm side margins, 14 mm top, 62 mm brand box.
export const HEADER={x:15,y:14,w:180,h:22,brand:62,gap:4};
export const META={x:15,y:43,w:180,left:99,gap:8,row:8};
export const PROCESS={x:15,y:78,w:180,h:24};
export const ACTUAL_PANEL={x:15,y:104,w:180,h:39,bar:7};
export const PEN_AREA={x:15,y:153,w:180,h:132};
export const PROOF_RED='#9E1B24';
export function artworkSheetPlan(job){
  const variants=activeVariants(job);
  if(!variants.length)throw Error('เลือกสีด้ามอย่างน้อย 1 สีก่อนดาวน์โหลดฉบับร่าง');
  const layout=position(job);
  const rows=variants.map(v=>({
    id:v.id,color:v.name,photo:v.photo,
    inks:variantInks(job,v.id).map(id=>{const c=ink(id);return {name:c.name,short:c.short,hex:c.hex};}),
    artwork:layout.parts.length?artworkSvg(job,v.id):null,
  }));
  const inkGroups=[];
  for(const row of rows){
    const key=row.inks.map(c=>c.name).join('|');
    const found=inkGroups.find(g=>g.key===key);
    if(found)found.colors.push(row.color);
    else inkGroups.push({key,colors:[row.color],inks:row.inks});
  }
  const focus=rows.find(r=>r.id===job.selectedVariant)||rows[0];
  return {
    name:safeFilename(job.id)+'-R'+safeFilename(job.revision)+'-DRAFT',
    id:job.id,revision:job.revision,brand:brandLogos.get(job.brandId),
    customer:job.customer||'',representative:job.representative||'',po:job.po||'',ext:job.ext||'',
    product:PRODUCT.name,process:PRODUCT.printProcess,inkCount:job.inkCount,
    location:layout.safe.locationLabel,barrel:layout.safe.locationId==='barrel',
    sample:layout.parts.some(p=>p.asset.sourceType==='demo'),
    complete:layout.parts.length===(layout.mode==='both'?2:1),
    size:{width:layout.width,height:layout.height,x:layout.x,y:layout.y,frameWidth:layout.safe.outerWidth,frameHeight:layout.safe.outerHeight},
    rows,focus,inkGroups,
  };
}
export const mmLabel=n=>Number(n).toFixed(2).replace(/\.?0+$/,'');
export function actualFrame(plan){
  const {size}=plan;
  // Centre the actual artwork bounding box rather than its enclosing print-area SVG.
  const p=ACTUAL_PANEL;
  return {x:p.x+p.w/2-size.width/2-size.x,y:p.y+p.bar+(p.h-p.bar)/2-size.height/2-size.y,w:size.frameWidth,h:size.frameHeight};
}
export function penRows(plan){
  const rowH=Math.min(31,PEN_AREA.h/plan.rows.length);
  // For 1–4 colours keep full-width pen images; scale gently for larger sets.
  const start=PEN_AREA.y+(PEN_AREA.h-rowH*plan.rows.length)/2;
  return plan.rows.map((row,i)=>({...row,x:PEN_AREA.x,y:start+i*rowH,w:PEN_AREA.w,h:rowH}));
}

// Branded Customer Proof preserves vector/SVG geometry at physical A4 size.
export function customerProofMarkup(plan,escapeHtml,relFile){
  const e=escapeHtml,p=ACTUAL_PANEL,f=actualFrame(plan),s=plan.size;
  const field=(label,value)=>`<div class="art-field"><b>${e(label)}</b><span>${e(value)}</span></div>`;
  const groups=plan.inkGroups.map(g=>`<div class="art-ink-group"><b>${e(plan.inkGroups.length===1?plan.process+' '+plan.inkCount+' Colour'+(plan.inkCount===1?'':'s'):g.colors.join(', '))}</b>${g.inks.map(c=>`<span class="art-ink"><i style="background:${e(c.hex)}"></i>${e(c.name)}</span>`).join('')}</div>`).join('');
  const actual=plan.focus.artwork? `<div class="art-actual-svg" style="left:${f.x-p.x}mm;top:${f.y-p.y}mm;width:${f.w}mm;height:${f.h}mm">${plan.focus.artwork}</div>
 `:'<div class="art-missing">Artwork not supplied</div>';
  const photos=penRows(plan).map(row=>`<div class="art-pen-row" style="top:${row.y}mm;height:${row.h}mm"><div class="art-pen-frame"><img style="max-height:${row.h-1}mm" src="${e(relFile(row.photo))}" alt="${e(row.color)}">${plan.barrel&&row.artwork?`<div class="art-pen-mark">${row.artwork}</div>`:''}</div></div>`).join('');
  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>Customer Proof — ${e(plan.id)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=Sarabun:wght@400;500;600;700&display=swap"><style>
@page{size:A4 portrait;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Inter,Sarabun,Tahoma,sans-serif;color:#111;background:#f0f0f0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.art-sheet{width:210mm;height:297mm;position:relative;overflow:hidden;background:#fff;margin:10mm auto;box-shadow:0 4px 12px #0001}.art-header{position:absolute;left:${HEADER.x}mm;top:${HEADER.y}mm;width:${HEADER.w}mm;height:${HEADER.h}mm;display:grid;grid-template-columns:${HEADER.brand}mm 1fr;gap:${HEADER.gap}mm}.art-brand,.art-heading{border:.4mm solid #111;display:flex;align-items:center;justify-content:center;padding:2mm 3mm}.art-brand img{width:100%;height:100%;object-fit:contain}.art-heading{font-weight:700;font-size:21px;letter-spacing:.5px;text-align:center;line-height:1.15}.art-meta{position:absolute;left:${META.x}mm;top:${META.y}mm;width:${META.w}mm;display:grid;grid-template-columns:${META.left}mm 1fr;gap:2mm ${META.gap}mm;grid-auto-rows:6mm}.art-field{display:flex;align-items:baseline;gap:1.5mm;min-width:0;font-size:13.5px;line-height:1.12}.art-field b{white-space:nowrap;font-size:13.5px}.art-field span{flex:1;min-width:0;border-bottom:.25mm solid #222;min-height:4.5mm;font:500 12px/1.12 Sarabun,Tahoma,sans-serif;overflow-wrap:anywhere;padding:0 1mm .5mm}.art-product{grid-column:1/-1}.art-process{position:absolute;left:${PROCESS.x}mm;top:${PROCESS.y}mm;width:${PROCESS.w}mm;height:${PROCESS.h}mm;overflow:hidden}.art-process>strong{font-size:14px;display:block;margin-bottom:1mm}.art-ink-group{display:flex;align-items:center;gap:2.6mm;font-size:${plan.inkGroups.length>2?'8pt':'10.5pt'};line-height:1.15;min-width:0;margin:.6mm 0}.art-ink-group b{min-width:46mm;font-weight:400;max-width:46mm;overflow-wrap:anywhere}.art-ink{display:inline-flex;gap:1.3mm;align-items:center;min-width:0;overflow-wrap:anywhere}.art-ink i{flex:none;width:${plan.inkCount===1?18:8}mm;height:4.5mm;border:.15mm solid #777}.art-actual{position:absolute;left:${p.x}mm;top:${p.y}mm;width:${p.w}mm;height:${p.h}mm;outline:.3mm solid #111}.art-actual h2{margin:0;height:${p.bar}mm;display:grid;place-items:center;font-size:13.5px;font-weight:600;color:white;background:${PROOF_RED}}.art-actual-svg{position:absolute;${plan.focus.inks.some(c=>c.hex.toLowerCase()==='#ffffff')?'background:#d1d5db;':''}}.art-actual-svg>svg{display:block;width:100%;height:100%}.art-missing{position:absolute;top:22mm;left:0;right:0;text-align:center;font-size:11pt}.art-pen-row{position:absolute;left:${PEN_AREA.x}mm;right:${SHEET_MM.width-PEN_AREA.x-PEN_AREA.w}mm;display:flex;align-items:center;justify-content:center}.art-pen-frame{position:relative;display:inline-block;max-width:100%}.art-pen-frame img{display:block;width:auto;height:auto;max-width:${PEN_AREA.w*.92}mm;object-fit:contain}.art-pen-mark{position:absolute;left:40.6%;top:37%;width:22.8%;height:23%}.art-pen-mark svg{width:100%;height:100%;display:block}.art-footer{position:absolute;left:15mm;right:15mm;bottom:3mm;font-size:7pt;color:#444;text-align:center}.art-toolbar{position:fixed;right:15px;top:15px;z-index:5;padding:12px 18px;background:#102c47;color:white;border:0;border-radius:6px;font-weight:700;cursor:pointer}#proof-status{position:fixed;right:15px;top:55px;background:white;padding:12px;border:1px solid #a41624;z-index:5}@media print{.art-toolbar,#proof-status{display:none}body{background:white}.art-sheet{margin:0;box-shadow:none;break-inside:avoid}}
</style></head><body><button id="proof-print" class="art-toolbar" disabled>Print / Save as PDF</button><p id="proof-status" role="status" hidden></p><main class="art-sheet"><header class="art-header"><div class="art-brand"><img src="${e(plan.brand.url)}" alt="${e(plan.brand.name)}" class="brand-img"></div><div class="art-heading">ARTWORK FOR ${e(String(plan.process).toUpperCase())}</div></header><section class="art-meta">${field('Customer Name :',plan.customer)}${field('Representative :',plan.representative)}${field('P.O.#',plan.po)}${field('EXT.#',plan.ext)}<div class="art-product">${field('Product :',plan.product)}</div>${field('Size :',s.width?mmLabel(s.width)+' × '+mmLabel(s.height)+' mm':'—')}</section><section class="art-process"><strong>Colour Process :</strong>${groups}</section><section class="art-actual"><h2>Actual Size 1:1 (ขนาดโลโก้ 1:1)</h2>${actual}</section>${photos}<footer class="art-footer">Print 100% / Actual Size · ภาพสีและตำแหน่งเป็นภาพจำลอง${!plan.barrel?' · ตำแหน่งพิมพ์: '+e(plan.location):''}${plan.sample?' · แบบตัวอย่าง':''} · ตรวจสอบก่อนผลิต</footer></main></body></html>`;
}
