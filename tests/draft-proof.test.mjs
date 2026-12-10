import test from 'node:test';
import assert from 'node:assert/strict';
import {newJob} from '../data.js';
import {canExportProduction} from '../exporter.js';
import {draftProofPlan,draftPdfBlob,DRAFT_NOTICE} from '../draft-proof.js';

test('text-only review works without brand/customer/outline, keeps selected colours and leaves production locked',()=>{
  const job=newJob();
  job.artworkMode='text';
  job.logo={sourceType:'text',vector:false,aspect:4,notes:[],palette:['#181b21']};
  job.textArtwork.text='ทดสอบชื่อผู้สั่งซื้อ';
  for(const id of Object.keys(job.variants))job.variants[id].enabled=id==='mint';
  job.variants.mint.qty=37;
  const before=structuredClone(job),draft=draftProofPlan(job);
  assert.match(DRAFT_NOTICE,/ไม่ใช่ไฟล์ผลิต/);
  assert.match(draft.name,/-DRAFT$/);
  assert.deepEqual(draft.rows.map(r=>[r.id,r.qty]),[['mint',37]]);
  assert.match(draft.focus.artwork,/ทดสอบชื่อผู้สั่งซื้อ/);
  assert.equal(draft.total,37);
  assert.equal(canExportProduction(job),false);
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
