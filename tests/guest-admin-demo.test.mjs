import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {guestDemoReport,demoMembersPage,updateDemoMember} from '../guest-admin-demo.js';
import {setCatalogDemoScope,savedProductMasters,saveProductMaster} from '../data.js';
import {setDemoAuditScope,readExportAuditHistory,createExportAudit,recordExportAudit} from '../export-audit.js';
test('guest demo matches the authorized server demo for full and filtered data without any service connection', async()=>{
 const code=await readFile(new URL('../backend/apps-script/Code.gs',import.meta.url),'utf8');
 const start=code.indexOf('function analyticsSummary_'),end=code.indexOf('function analyticsDemo_(actor');
 const server=vm.createContext({hubRequireTool_:()=>{},hubError_:(_,msg)=>new Error(msg)});
 vm.runInContext(code.slice(start,end),server);
 const now=Date.parse('2026-12-25T08:00:00Z');
 for(const filters of [{from:'2026-10-01',to:'2026-12-25'},{from:'2026-11-01',to:'2026-11-30'},{from:'2026-10-01',to:'2026-12-25',bu:'DEMO BU • Writing'}]){
   const expected=JSON.parse(JSON.stringify(server.analyticsSummary_(null,{},filters,server.analyticsDemoSource_(now))));
   assert.deepEqual(JSON.parse(JSON.stringify(guestDemoReport(filters,now))),expected);
 }
 assert.equal(guestDemoReport({from:'2026-10-01',to:'2026-12-25'},now).totals.jobs,100);
 assert.throws(()=>guestDemoReport({from:'2024-01-01',to:'2026-12-25'},now));
});
test('demo members cannot elevate any account or change Admin and Owner',()=>{
 assert.equal(updateDemoMember('owner','Sales'),false);
 assert.equal(updateDemoMember('admin','Designer'),false);
 assert.equal(updateDemoMember('sales','Admin'),false);
 assert.equal(updateDemoMember('sales','Owner'),false);
 assert.equal(updateDemoMember('sales','Designer'),true);
 assert.match(demoMembersPage(),/DEMO Owner[\s\S]*Protected \/ Locked/);
 assert.equal((demoMembersPage().match(/Protected \/ Locked/g)||[]).length,2);
});
test('demo catalog and export audit never overwrite standard keys',()=>{
 const map=new Map(),prior=globalThis.localStorage;
 globalThis.localStorage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 try{
  const real={id:'REAL',brand:'Quantum',model:'REAL',variants:[{id:'blue'}]};
  saveProductMaster(real);const original=map.get('sccustom-product-masters-v2');
  recordExportAudit(createExportAudit({id:'REAL'},'test'));const auditOriginal=map.get('sccustom-export-audit-v1');
  setCatalogDemoScope(true);setDemoAuditScope(true);
  assert.deepEqual(savedProductMasters(),[]);assert.deepEqual(readExportAuditHistory(),[]);
  saveProductMaster({...real,id:'DEMO'});
  recordExportAudit(createExportAudit({id:'DEMO'},'test'));
  assert.equal(savedProductMasters()[0].id,'DEMO');assert.equal(readExportAuditHistory()[0].jobId,'DEMO');
  assert.equal(map.get('sccustom-product-masters-v2'),original);assert.equal(map.get('sccustom-export-audit-v1'),auditOriginal);
 }finally{setCatalogDemoScope(false);setDemoAuditScope(false);globalThis.localStorage=prior;}
});
