import {escapeHtml as e} from './data.js';
import {artworkFontMenu,artworkFontName,artworkTypeface,localArtworkFont} from './artwork-fonts.js?v=20261214-sleeve-font01';
import {outlineWithTypeface} from './text-outline.js?v=20261214-sleeve-font01';

const GROUP_SIZE=10;
const GROUPS_PER_PAGE=4;
const mm=n=>Number(n.toFixed(2));
const pagesOf=(rows,size)=>Array.from({length:Math.ceil(rows.length/size)},(_,i)=>rows.slice(i*size,(i+1)*size));

export function rosterSettings(value){
  return {names:typeof value?.names==='string'?value.names:'',family:typeof value?.family==='string'?value.family:'Prompt',
    weight:[400,500,700].includes(Number(value?.weight))?Number(value.weight):400};
}
export function rosterNames(text){
  return String(text??'').split(/\r\n?|\n/).map(name=>name.trim()).filter(Boolean);
}
export function groupRoster(rows){
  return pagesOf(rows,GROUP_SIZE).map((entries,i)=>({from:i*GROUP_SIZE+1,to:i*GROUP_SIZE+entries.length,entries}));
}

export async function prepareRoster(spec,product){
  const names=rosterNames(spec.names);
  if(!names.length)throw Error('กรุณาใส่รายชื่ออย่างน้อย 1 ชื่อ');
  if(!(product.width>0&&product.height>0&&product.length>0))throw Error('ไม่พบขนาดพื้นที่ Engraving ของสินค้านี้');
  if(spec.family.startsWith('SCFont')&&!localArtworkFont(spec.family))throw Error('กรุณาเพิ่มไฟล์ฟอนต์เดิมในเบราว์เซอร์นี้');
  const face=await artworkTypeface(spec.family,spec.weight);
  let dimensionScale=Infinity;
  const outlines=new Map();
  const entries=names.map((name,i)=>{
    let outline=outlines.get(name);
    if(!outline){
      try{outline=outlineWithTypeface(face,name);}
      catch(error){throw Error('ชื่อที่ '+(i+1)+' '+name+' · '+error.message);}
      outlines.set(name,outline);
    }
    const [, ,w,h]=outline.viewBox.split(' ').map(Number);
    dimensionScale=Math.min(dimensionScale,product.width/w,product.height/h);
    return {outline,w,h};
  });
  const rows=entries.map(({outline,w,h})=>({...outline,width:mm(w*dimensionScale),height:mm(h*dimensionScale)}));
  return {...product,rows,groups:groupRoster(rows),sample:rows[0],fontName:face.family};
}
function svg(row,attrs='',metal=false){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${row.viewBox}" ${attrs} role="img" aria-label="${e(row.text)}">${metal?row.markup.replaceAll('fill="#000000"','fill="#8a5b30"'):row.markup}</svg>`;
}
function rosterHero(plan){
  const {sample}=plan;
  const areaWidth=plan.width/plan.length*100;
  const markWidth=areaWidth*sample.width/plan.width;
  return `<div class="roster-actual">
    <strong>Actual Size 1:1</strong><div><span class="roster-measure-x">${sample.width} mm</span>${svg(sample,`style="width:${sample.width}mm;height:${sample.height}mm"`)}<span class="roster-measure-y">${sample.height} mm</span></div>
  </div><div class="roster-product"><div class="roster-length"><span>${plan.length} mm</span></div>
    <div class="roster-pen"><img src="${e(plan.photo)}" alt="${e(plan.model)}" ${plan.flip?'class="roster-flip"':''}>${svg(sample,`class="roster-pen-name" style="width:${markWidth}%;max-width:38%"`,true)}</div>
  </div>`;
}
function rosterGroups(groups){
  return `<div class="roster-groups">${groups.map(group=>`<section class="roster-group"><h3>${group.from}–${group.to}</h3><ul>${group.entries.map(row=>`<li>${svg(row,`style="width:${row.width*1.6}mm;height:${row.height*1.6}mm"`)}</li>`).join('')}</ul></section>`).join('')}</div>`;
}
const proofCss=`
.roster-proof-page{background:white;color:#172538;padding:20px;min-width:0}
.roster-proof-header{display:flex;align-items:flex-start;justify-content:space-between;gap:8px 16px;border-bottom:1px solid #d9e1e9;padding-bottom:10px;margin-bottom:15px;flex-wrap:wrap}
.roster-proof-header h2{font:750 20px Arial,sans-serif;margin:0 0 4px}.roster-proof-header p{margin:0;color:#4e6076;font-size:12px}
.roster-actual{border:1px solid #7a919e;text-align:center;margin-bottom:15px}
.roster-actual strong{display:block;background:#922033;color:white;padding:6px;font-size:14px}
.roster-actual>div{position:relative;display:grid;justify-content:center;justify-items:center;gap:7px;padding:8px 0 10px}
.roster-measure-x{font-size:12px;border-top:1px solid #49586b;padding:3px 5px}.roster-measure-y{position:absolute;left:calc(50% + 22mm);bottom:8px;font-size:11px}
.roster-product{margin:0 auto 15px;width:90%}.roster-length{text-align:center;position:relative;color:#354960;font-size:12px;margin:0 0 4px}
.roster-length:before{content:"";position:absolute;top:50%;left:0;right:0;border-top:1px solid #8593a2}.roster-length span{position:relative;background:white;padding:0 8px}
.roster-pen{position:relative}.roster-pen img{display:block;width:100%;max-height:18mm;object-fit:contain}.roster-flip{transform:scaleY(-1)}
.roster-pen-name{position:absolute;left:56%;top:46%;height:28%}
.roster-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px}
.roster-group{min-width:0;break-inside:avoid}.roster-group h3{font:800 25px/1 Arial,sans-serif;margin:0 0 6px;border-bottom:1px solid #d9e1e9;padding-bottom:4px}
.roster-group ul{list-style:none;margin:0;padding:0}.roster-group li{min-height:6mm;display:flex;align-items:center}.roster-group svg{display:block;max-width:100%;max-height:6mm}
.roster-proof-footer{font:11px/1.4 Arial,sans-serif;margin:12px 0 0;color:#53677c}
`;
export function rosterProof(plan){
  const pages=pagesOf(plan.groups,GROUPS_PER_PAGE);
  return pages.map((groups,i)=>`<article class="roster-proof-page">
    <header class="roster-proof-header"><div><h2>ENGRAVING · ${e(plan.customer||'Customer names')}</h2><p>${e(plan.model)} · ${e(plan.variant)} · ${e(plan.fontName)}</p></div><p>${e(plan.jobId)} · ${plan.rows.length} ชื่อ · ${i+1}/${pages.length}</p></header>
    ${i===0?rosterHero(plan):''}${rosterGroups(groups)}
    <p class="roster-proof-footer">Customer Proof · พิมพ์ PDF ที่ Actual Size / 100% · ภาพบนด้ามเป็นภาพจำลอง กรุณายืนยันพื้นที่แกะสลักกับโรงงาน</p>
  </article>`).join('');
}
export function rosterWorkspace(job,product,plan){
  const spec=rosterSettings(job.engravingRoster);
  return `<main class="content-page production-addon" data-roster-workspace>
    <div class="addon-heading"><div><h1>รายชื่อ Engraving</h1><p>${e(product.model)} · ใช้ปากกาตัวอย่าง 1 ด้าม · จัดรายชื่อกลุ่มละ 10</p></div><div class="addon-actions"><button class="outline-btn" data-action="return-from-roster">กลับไปจัดแบบ</button><button class="primary-btn" data-action="print-roster"${plan?'':' disabled'}>พิมพ์ / บันทึก PDF</button></div></div>
    <div class="addon-workspace">
      <section class="panel addon-controls"><h2>รายชื่อลูกค้า</h2>
        <label>หนึ่งชื่อต่อบรรทัด<textarea data-roster-input="names" rows="12" placeholder="ตัวอย่าง\nSomchai S.\nNarin P.">${e(spec.names)}</textarea></label>
        <p class="small-footnote" data-roster-count>${rosterNames(spec.names).length} รายชื่อ</p>
        ${artworkFontMenu(spec.family,{scope:'roster',weight:spec.weight})}
        <label>น้ำหนัก <select data-roster-input="weight"${localArtworkFont(spec.family)?' disabled':''}>${[400,500,700].map((value,i)=>`<option value="${value}"${value===spec.weight?' selected':''}>${['ปกติ','กลาง','หนา'][i]}</option>`).join('')}</select></label>
        <input id="outline-font-file" type="file" accept=".ttf,.otf,font/ttf,font/otf" hidden>
        <button class="outline-btn" data-action="outline-font" type="button">เพิ่มฟอนต์ TTF / OTF จากเครื่อง</button>
        <button class="primary-btn" data-action="prepare-roster" type="button">สร้างตัวอย่างใบรายชื่อ</button><p class="addon-status" data-roster-status role="status"></p>
      </section>
      <section class="panel addon-preview roster-preview" data-roster-preview><style>${proofCss}</style>
        ${plan?rosterProof(plan):'<p>ใส่รายชื่อแล้วกดสร้างตัวอย่างใบรายชื่อ</p>'}
      </section>
    </div>
  </main>`;
}
export function printRoster(plan){
  const html=`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>Engraving · ${e(plan.jobId)}</title><style>${proofCss}
    @page{size:A4;margin:10mm}*{box-sizing:border-box}body{margin:0;background:#edf0f3;font-family:Arial,Tahoma,sans-serif}
    .roster-proof-page{width:190mm;margin:12px auto;padding:7mm}
    @media print{body{background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}.roster-proof-page{margin:0;padding:0;break-after:page}.roster-proof-page:last-child{break-after:auto}button{display:none}}
    button{position:fixed;top:15px;right:14px;background:#922033;color:white;border:0;border-radius:7px;padding:12px 15px;font-weight:bold;cursor:pointer}
    </style></head><body><button id="print-roster" disabled>Print / Save as PDF</button>${rosterProof(plan)}
    <script>
      const printButton=document.getElementById('print-roster');
      Promise.allSettled(Array.from(document.images,img=>img.decode())).then(()=>{printButton.disabled=false;});
      printButton.addEventListener('click',()=>window.print());
    </script></body></html>`;
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const popup=window.open(url,'_blank');
  if(!popup){URL.revokeObjectURL(url);throw Error('อนุญาต Pop-ups เพื่อเปิดใบรายชื่อ');}
  popup.opener=null;
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
