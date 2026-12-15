import test from 'node:test';
import assert from 'node:assert/strict';
import {newJob,escapeHtml} from '../data.js';
import {actualFrame,penRows,customerProofMarkup,SHEET_MM} from '../artwork-sheet.js';
import {canExportProduction} from '../exporter.js';
import {draftProofPlan,draftPdfBlob,SHEET_SCALE,renderDraft} from '../draft-proof.js';

test('text-only review works without brand/customer/outline, keeps selected colours and allows direct production export',()=>{
  const job=newJob();
  job.artworkMode='text';
  job.logo={sourceType:'text',vector:false,aspect:4,notes:[],palette:['#181b21']};
  job.textArtwork.text='ทดสอบชื่อผู้สั่งซื้อ';
  for(const id of Object.keys(job.variants))job.variants[id].enabled=id==='mint';
  job.variants.mint.qty=37;
  const before=structuredClone(job),draft=draftProofPlan(job);
  assert.match(draft.name,/-DRAFT$/);
  assert.deepEqual(draft.rows.map(r=>r.id),['mint']);
  assert.ok(draft.rows.every(r=>!('qty' in r)));
  assert.match(draft.focus.artwork,/ทดสอบชื่อผู้สั่งซื้อ/);
  assert.equal('total' in draft,false);
  assert.equal(canExportProduction(job),true);
  assert.deepEqual(job,before);
  job.variants.mint.enabled=false;
  assert.throws(()=>draftProofPlan(job),/เลือกสีด้าม/);
});

test('raster A4 PDF has valid byte offsets and embeds the original JPEG bytes',async()=>{
  const jpeg=Uint8Array.of(255,216,0,113,255,217),blob=draftPdfBlob(jpeg,1440,1020);
  assert.equal(blob.type,'application/pdf');
  const raw=Buffer.from(await blob.arrayBuffer()),s=raw.toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'));
  const xref=+s.match(/startxref\n(\d+)/)[1];
  assert.equal(s.slice(xref,xref+4),'xref');
  const offsets=Array.from(s.matchAll(/^(\d{10}) 00000 n /gm),m=>+m[1]);
  assert.equal(offsets.length,5);
  offsets.forEach((n,i)=>assert.equal(s.slice(n,n+7),(i+1)+' 0 obj'));
  assert.ok(raw.includes(jpeg));
  assert.match(s,/MediaBox \[0 0 595\.28 841\.89\]/);
});


test('reference artwork layout has separate header fields, no quantity, and one row per selected colour',()=>{
  const job=newJob();job.customer='Artwork customer';job.representative='Sales representative';job.po='PO-01';job.ext='REF-01';
  for(const id of Object.keys(job.variants))job.variants[id].qty=987654;
  const plan=draftProofPlan(job);
  assert.equal(plan.customer,job.customer);
  assert.equal(plan.representative,job.representative);
  assert.ok(plan.rows.every(r=>!('qty' in r)));
  const rows=penRows(plan);
  assert.equal(rows.length,6);
  assert.ok(rows.every((row,i)=>i===0||row.y>rows[i-1].y));
  const f=actualFrame(plan);
  assert.equal(f.w,plan.size.frameWidth);
  assert.equal(f.h,plan.size.frameHeight);
  const html=customerProofMarkup({...plan,brand:{url:'https://example.test/logo.svg',name:'Brand'}},escapeHtml,x=>x);
  assert.match(html,/ARTWORK FOR SILKSCREEN/);
  for(const field of ['Customer Name','Representative','P.O.#','EXT.#','Product','Size','Colour Process','Actual Size 1:1'])assert.ok(html.includes(field),field);
  assert.equal((html.match(/class="art-pen-row"/g)||[]).length,6);
  assert.doesNotMatch(html,/987654|Total Quantity|>Qty<|ด้าม \/ 6/);
});
test('full A4 JPEG PDF is placed edge-to-edge so actual-size measurements are not shrunk',async()=>{
  const jpeg=Uint8Array.of(255,216,255,217);
  const blob=draftPdfBlob(jpeg,SHEET_MM.width*SHEET_SCALE,SHEET_MM.height*SHEET_SCALE);
  const content=Buffer.from(await blob.arrayBuffer()).toString('latin1');
  assert.match(content,/q 595\.280 0 0 841\.890 0\.000 0\.000 cm \/Im0 Do Q/);
});
test('draft rendering includes header, actual-size band and one product photo per selected colour without quantities',async()=>{
  const job=newJob();job.customer='Customer A';job.representative='Sales B';job.variants.sky.qty=987654;
  const plan={...draftProofPlan(job),stickerPreviewNote:'บางสี/รุ่นยังไม่มีภาพลอกสติ๊กเกอร์ · แสดงภาพต้นฉบับ โปรดตรวจสินค้าจริง'},labels=[],draws=[];
  const oldImage=globalThis.Image,oldDocument=globalThis.document;
  globalThis.Image=class {naturalWidth=970;naturalHeight=151;set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
  const canvas={getContext:()=>({fillRect(){},fillText(v){labels.push(v);},drawImage(...args){draws.push(args);}})};
  globalThis.document={baseURI:'https://example.test/',createElement:()=>canvas};
  try{
    const result=await renderDraft(plan,'png');
    assert.equal(result.width,2520);assert.equal(result.height,3564);
    assert.ok(labels.includes('Customer A'));assert.ok(labels.includes('Sales B'));
    assert.ok(labels.includes('Actual Size / ขนาดโลโก้ (mm)'));
    assert.ok(!labels.some(t=>t.includes('987654')));
    assert.ok(!labels.some(t=>/บางสี\/รุ่นยังไม่มีภาพลอกสติ๊กเกอร์|ฉบับร่าง • สำหรับตรวจแบบ|จุดกึ่งกลาง X|รอยืนยันขนาดจริง/.test(t)));
    const html=customerProofMarkup({...plan,brand:{url:'test.svg',name:'Test'}},escapeHtml,x=>x);
    assert.doesNotMatch(html,/<footer class="art-footer"|บางสี\/รุ่นยังไม่มีภาพลอกสติ๊กเกอร์/);
    assert.equal(draws.filter(([img])=>img.url.includes('/assets/pen-')).length,6);
  }finally{globalThis.Image=oldImage;globalThis.document=oldDocument;}
});
