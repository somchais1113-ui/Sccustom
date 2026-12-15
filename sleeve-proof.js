import {escapeHtml as e} from './data.js';

const sheetStyles=`
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{font:12px Arial,Tahoma,sans-serif;margin:0;color:#171c24;background:#edf1f6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:210mm;min-height:297mm;background:white;padding:8mm 7mm;margin:14px auto 30px}
.toolbar{display:flex;justify-content:center;gap:12px;align-items:center;margin:14px;color:#24364c}
.toolbar button{padding:10px 16px;font:inherit;font-weight:bold;color:white;background:#153669;border:0;border-radius:6px;cursor:pointer}
.head{display:grid;grid-template-columns:64mm minmax(0,1fr);gap:4mm}
.head>div{height:27mm;min-width:0;border:1.5px solid #23272f;display:grid;place-items:center}
.head .brand:has(img){position:relative;overflow:hidden;border:0;outline:1px solid #23272f}
.head img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.heading{padding:0 2mm;text-align:center}
.heading strong{font-size:clamp(16px,3vw,25px);letter-spacing:.035em;overflow-wrap:anywhere}
.heading small{display:block;font-size:10px;color:#526279;margin-top:6px;text-transform:uppercase;letter-spacing:.12em}
.meta{display:grid;grid-template-columns:1fr 1fr;gap:2mm 5mm;margin:4mm 0}
.meta div{display:flex;gap:6px;min-width:0;align-items:baseline}
.meta b{white-space:nowrap}
.meta span{flex:1;min-width:0;border-bottom:1px solid #acb7c6;min-height:4mm;overflow-wrap:anywhere}
.art{margin:2mm 0}
.art img{display:block;margin:auto;object-fit:contain}
.legend{display:flex;flex-wrap:wrap;gap:5px 13px;justify-content:center;color:#55667c;font-size:10px}
.legend b{color:#273c57}
.spec{border-top:1px solid #ccd5df;margin-top:4mm;padding-top:3mm;display:grid;gap:2mm}
.spec b{margin-right:5px}
.inks{display:flex;flex-wrap:wrap;gap:1.5mm 4mm;align-items:center}
.ink{display:inline-flex;align-items:center;gap:5px}
.ink i{display:inline-block;width:4mm;height:4mm;border:1px solid #a7b1bd}
.foot{margin:3mm 0 0;color:#506070;font-size:10px}
.draft-stamp{margin:0 0 3mm;padding:1.3mm 3mm;text-align:center;background:#fff3e3;color:#734215;border:1px solid #d5a66c;font-weight:bold}
.sheet-preview{background:white;overflow:hidden}
.sheet-preview .sheet{margin:0}
@media print{.toolbar{display:none}.sheet{margin:0}}
`;

const printControls=`<div class="toolbar"><button id="print-sleeve-proof" disabled>พิมพ์ / บันทึก PDF</button><span>เลือก Actual Size / 100% ในหน้าพิมพ์</span></div>`;
const printScript=`<script>
  const print=document.getElementById('print-sleeve-proof');
  Promise.allSettled(Array.from(document.images,image=>image.decode())).then(()=>{print.disabled=false;});
  print.addEventListener('click',()=>window.print());
</script>`;

function inks(spec,palette){
  if(spec.color.mode==='CMYK'){
    const samples=['#00a6da','#d8007f','#f8e200','#252525'];
    return ['C','M','Y','K'].map((name,index)=>({name:`${name} ${spec.color.percent[index]}%`,color:samples[index]}));
  }
  return spec.color.references.map((name,index)=>({name,color:palette[index]||(index===0?spec.color.preview:null)}));
}

export function sleeveProofMarkup({spec,metadata,logo,artwork,palette=[]},mode='customer'){
  const {customer,representative,po,ext,process,jobId}=metadata;
  const isPreview=mode==='preview',isDraft=mode==='draft';
  const documentType=isDraft?'Draft Proof':'Customer Proof';
  const proofWidth=spec.flat.width+2*spec.flat.bleed+22;
  const proofHeight=spec.flat.height+2*spec.flat.bleed+22;
  const scale=Math.min(1,196/proofWidth,170/proofHeight);
  const field=(label,value)=>`<div><b>${label}</b><span>${e(value||'—')}</span></div>`;
  const samples=inks(spec,palette);
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${documentType} · ${e(jobId||'ปลอกสวมกล่อง')}</title>
  <style>${sheetStyles}</style></head><body${isPreview?' class="sheet-preview"':''}>${isPreview?'':printControls}
  <main class="sheet">
    ${isDraft?'<p class="draft-stamp">DRAFT · ฉบับร่างสำหรับตรวจแบบ</p>':''}
    <header class="head"><div class="brand">${logo?`<img src="${e(logo.url)}" alt="${e(logo.name)}">`:'<strong>SCCUSTOM</strong>'}</div><div class="heading"><div><strong>ARTWORK FOR ${e(process.toUpperCase())}</strong><small>Box sleeve · ${documentType} ${e(jobId||'')}</small></div></div></header>
    <section class="meta">
      ${field('Customer Name',customer)}${field('Representative',representative)}
      ${field('P.O.#',po)}${field('EXT.#',ext)}
      ${field('Product','ปลอกสวมกล่อง')}${field('Size',`${spec.dimensions.length} × ${spec.dimensions.width} × ${spec.dimensions.height} mm`)}
    </section>
    <figure class="art">
      <img src="${e(artwork)}" alt="แบบคลี่พร้อมขนาดและแนวพับ" style="width:${proofWidth*scale}mm;height:${proofHeight*scale}mm">
      <figcaption class="legend"><b>${scale===1?'Actual Size 1:1':`แสดงแบบที่ ${Math.round(scale*100)}% · อ้างอิงขนาดจริงจากตัวเลขกำกับ`}</b><span>แบบคลี่ ${spec.flat.width} × ${spec.flat.height} mm</span><span>ตัดตก ${spec.flat.bleed} mm</span><span>เส้นทึบ = ตัด · เส้นประ = พับ</span></figcaption>
    </figure>
    <section class="spec" aria-label="สเปกการพิมพ์">
      <div><b>Colour Process</b> ${e(process)} · ${spec.color.mode==='PMS'?`PMS · ${samples.length} สี`:'CMYK'}</div>
      <div class="inks">${samples.map(ink=>`<span class="ink">${ink.color?`<i style="background:${e(ink.color)}"></i>`:''}${e(ink.name)}</span>`).join('')}</div>
      <div><b>Paper</b> ${e([spec.paper.type,spec.paper.texture,spec.paper.code,`${spec.paper.weightGsm} g/m²`].filter(Boolean).join(' · '))}</div>
    </section>
    <p class="foot">ภาพและแถบสีในใบปรู๊ฟเป็น RGB สำหรับตรวจแบบ ใช้ค่าสีที่ระบุเพื่อเทียบหมึกพิมพ์</p>
  </main>${isPreview?'':printScript}</body></html>`;
}

export function openSleeveProof(plan,mode){
  const url=URL.createObjectURL(new Blob([sleeveProofMarkup(plan,mode)],{type:'text/html;charset=utf-8'}));
  const popup=window.open(url,'_blank');
  if(!popup){URL.revokeObjectURL(url);throw Error('อนุญาตให้เว็บเปิดหน้าปรู๊ฟในแท็บใหม่');}
  popup.opener=null;
  setTimeout(()=>URL.revokeObjectURL(url),60_000);
}
