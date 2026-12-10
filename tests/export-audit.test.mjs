import test from 'node:test';
import assert from 'node:assert/strict';
import {newJob} from '../data.js';
import {draftPdfBlob,SHEET_SCALE} from '../draft-proof.js';
import {SHEET_MM} from '../artwork-sheet.js';
import {
  createExportAudit,embedSvgExportAudit,exportAuditPayload,auditFileEntries,
  embedPngExportAudit,recordExportAudit,readExportAuditHistory
} from '../export-audit.js';

test('export event includes distinct id, UTC and Thailand timestamps without customer PII',()=>{
  const j=newJob();j.id='ART-2425';j.revision=3;j.customer='Customer secret';
  const e=createExportAudit(j,'production-zip',{at:new Date('2026-12-10T09:24:16.000Z')});
  assert.match(e.auditId,/^SCX-20261210092416-[A-Z0-9]{8}$/);
  assert.equal(e.exportedAtUtc,'2026-12-10T09:24:16.000Z');
  assert.equal(e.exportedAtBangkok,'2026-12-10T16:24:16+07:00');
  assert.equal(e.jobId,j.id);assert.equal(e.revision,3);
  assert.doesNotMatch(exportAuditPayload(e),/Customer secret/);
});

test('SVG metadata does not touch physical dimensions or drawing paths',()=>{
  const e=createExportAudit(newJob(),'production-svg');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="28.3mm" height="4.5mm" viewBox="0 0 28.3 4.5"><path d="M0 0H1"/></svg>';
  const stamped=embedSvgExportAudit(svg,e);
  assert.match(stamped,/width="28.3mm" height="4.5mm"/);
  assert.match(stamped,/metadata id="sccustom-audit"/);
  assert.match(stamped,/M0 0H1/);
  assert.match(stamped,new RegExp(e.auditId));
});

test('ZIP audit file manifests report byte size and CRC32',()=>{
  const rows=auditFileEntries([['demo.txt','ABC']]);
  assert.deepEqual(rows,[{name:'demo.txt',bytes:3,crc32:'a3830348'}]);
});

test('Optional draft PDF audit adds Info dictionary without changing page geometry',async()=>{
  const audit=createExportAudit(newJob(),'draft-pdf');
  const result=draftPdfBlob(Uint8Array.of(255,216,255,217),SHEET_MM.width*SHEET_SCALE,SHEET_MM.height*SHEET_SCALE,audit);
  const content=Buffer.from(await result.arrayBuffer()).toString('latin1');
  assert.match(content,/\/Info 6 0 R/);
  assert.ok(content.includes(audit.auditId));
  assert.match(content,/MediaBox \[0 0 595\.28 841\.89\]/);
});

test('PNG provenance inserts tEXt before IEND and preserves original bytes',async()=>{
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aYQAAAAASUVORK5CYII=','base64');
  const audit=createExportAudit(newJob(),'draft-png');
  const result=await embedPngExportAudit(new Blob([png],{type:'image/png'}),audit);
  const b=Buffer.from(await result.arrayBuffer());
  assert.ok(b.length>png.length);
  assert.equal(b.subarray(0,8).toString('hex'),png.subarray(0,8).toString('hex'));
  assert.ok(b.includes(Buffer.from(audit.auditId)));
  assert.ok(b.includes(Buffer.from('tEXtSCCUSTOM-AUDIT')));
  assert.equal(b.subarray(-12).toString('hex'),png.subarray(-12).toString('hex'));
});

test('local history records recent exports without modifying project data',()=>{
  const old=globalThis.localStorage;const values=new Map();
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  try{
    const j=newJob(),original=structuredClone(j),event=createExportAudit(j,'design-review-zip');
    assert.equal(recordExportAudit(event),true);
    assert.equal(readExportAuditHistory()[0].auditId,event.auditId);
    assert.deepEqual(j,original);
  }finally{globalThis.localStorage=old;}
});
