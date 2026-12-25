import test from 'node:test';
import assert from 'node:assert/strict';
import {executiveDashboard,executiveCsv,executiveXlsx,reportDates,demoReportDates,reportPeriod,reportPeriodSelection} from '../executive-dashboard.js';
import {analyticsSnapshot} from '../analytics-client.js';
test('dashboard does not invent numbers when central report is unavailable',()=>{
 const html=executiveDashboard(null,reportDates(),'error','<invalid>');
 assert.match(html,/ไม่ใช้ข้อมูลในเบราว์เซอร์/);
 assert.match(html,/&lt;invalid&gt;/);
 assert.doesNotMatch(html,/<invalid>/);
 assert.match(html,/Export CSV/);
 assert.match(html,/data-action="executive-csv" disabled/);
});
test('central report has correct real values and spreadsheet formula protection',()=>{
 const data={enabled:true,totals:{users:1,jobs:2,quantity:1234},users:[],bus:[],months:[],details:[{jobId:'TEST',user:'=HYPERLINK("x")',quantity:1234,approved:true}]};
 assert.match(executiveDashboard(data,reportDates(),'ready'),/1,234/);
 assert.match(executiveCsv(data),/"'=HYPERLINK/);
});
test('job metadata excludes artwork bytes and customer information; quantities are per enabled variant',()=>{
 const j={analyticsJobKey:'abc',id:'ART-2026-000001',revision:1,brandId:'Quantum',productId:'x',customer:'secret',logo:'secret',variants:{a:{enabled:true,qty:100},b:{enabled:false,qty:500},c:{enabled:true,qty:'200'}}};
 const s=analyticsSnapshot(j,{variants:[{id:'a'},{id:'b'},{id:'c'}]},'Silkscreen',true);
 assert.equal(s.quantity,300);assert.equal(s.artworkReady,true);
 assert.ok(!JSON.stringify(s).includes('secret'));
 assert.equal(analyticsSnapshot(j,{variants:[{id:'a'}]},'Folder',false).quantity,null);
});

test('actual Excel download is OpenXML with separate summary, users, BU and job sheets',async()=>{
  const data={from:'2026-12-01',to:'2026-12-25',totals:{jobs:1,quantity:1500},details:[{jobId:'ART-2026-000001',user:'=TEST',quantity:1500}]};
  const blob=executiveXlsx(data);
  const content=Buffer.from(await blob.arrayBuffer());
  assert.equal(content.subarray(0,2).toString(),'PK');
  assert.match(content.toString('utf8'),/xl\/worksheets\/sheet4.xml/);
  assert.match(content.toString('utf8'),/<c r="G2"><v>1500<\/v><\/c>/);
  assert.match(content.toString('utf8'),/t="inlineStr"><is><t xml:space="preserve">=TEST<\/t>/);
});

test('old broad cookie consent is not treated as informed operational analytics permission',async()=>{
 const {analyticsAllowed}=await import('../privacy-consent.js');
 let stored={version:1,analytics:true,preferences:true};
 const previous=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{getItem:()=>JSON.stringify(stored)}});
 try{
   assert.equal(analyticsAllowed(),false);
   stored={...stored,operationalVersion:1};
   assert.equal(analyticsAllowed(),true);
   stored={...stored,analytics:false};
   assert.equal(analyticsAllowed(),false);
 }finally{
   if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;
 }
});

test('year / month presets include full ICT calendar range, leap year and manual dates',()=>{
 assert.deepEqual(reportPeriod('2026','all'),{from:'2026-01-01',to:'2026-12-31'});
 assert.deepEqual(reportPeriod('2024','2'),{from:'2024-02-01',to:'2024-02-29'});
 assert.deepEqual(reportPeriod('2026','2'),{from:'2026-02-01',to:'2026-02-28'});
 assert.equal(reportPeriod('2026','13'),null);
 assert.equal(reportPeriod('2026','custom'),null);
 assert.equal(reportPeriodSelection('2026-01-01','2026-12-31').month,'all');
 assert.equal(reportPeriodSelection('2024-02-01','2024-02-29').month,'2');
 assert.equal(reportPeriodSelection('2026-12-01','2026-12-25',new Date('2026-12-24T18:00:00Z')).month,'12');
 assert.equal(reportPeriodSelection('2026-11-03','2026-12-25').month,'custom');
 const html=executiveDashboard({enabled:true,availableYears:['2020'],totals:{}},{from:'2024-02-01',to:'2024-02-29'},'ready');
 assert.match(html,/name="year".*value="2024" selected/);
 assert.match(html,/name="month".*value="2" selected/);
 assert.match(html,/value="2020"/);
 assert.match(html,/2024-02-01 ถึง 2024-02-29/);
});

test('demo is unmistakable in report, CSV and XLSX and has no member edit UI',async()=>{
 const d={demo:true,demoJobCount:100,enabled:false,scope:'DEMO ONLY',from:'2026-10-01',to:'2026-12-25',totals:{jobs:100},registered:[{email:'demo@example.invalid',name:'DEMO user'}],details:[{jobId:'DEMO-0001',user:'DEMO User 01'}]};
 assert.deepEqual(demoReportDates(new Date('2026-12-25T05:00:00Z')),{from:'2026-10-01',to:'2026-12-25',bu:'',brand:'',user:''});
 const html=executiveDashboard(d,demoReportDates(),'ready');
 assert.match(html,/DEMO MODE/);assert.match(html,/Reset Demo/);assert.match(html,/100 งาน/);
 assert.doesNotMatch(html,/id="executive-bu"/);assert.doesNotMatch(html,/ระบบบันทึกสถิติกลางยังไม่ได้เปิดใช้งาน/);
 assert.match(executiveCsv(d),/DEMO ONLY/);
 assert.match(Buffer.from(await executiveXlsx(d).arrayBuffer()).toString('utf8'),/DEMO ONLY/);
});

test('visual overview uses actual grouped monthly series, normalized approval donut and meaningful compare',()=>{
 const data={demo:true,demoJobCount:100,from:'2026-10-01',to:'2026-12-25',enabled:false,events:300,totals:{jobs:100,users:10,artworks:80,revisions:20,approved:53,firstPass:40,exports:60,quantity:44225},months:[{key:'2026-10',jobs:37,artworks:30,exports:24},{key:'2026-11',jobs:35,artworks:28,exports:21},{key:'2026-12',jobs:28,artworks:22,exports:15}],bus:[{key:'DEMO BU • Writing',jobs:30,artworks:25},{key:'DEMO BU • Office',jobs:20,artworks:15}],methods:{Silkscreen:25,Engraving:25,Folder:25,Sleeve:25},products:{'DEMO Product A':10,'DEMO Product B':8},formats:{'draft-png':20,'draft-pdf':20,'production-svg':20},users:[{key:'fake',name:'DEMO User 1',jobs:10,exports:7}],revisionCauses:{'Reopened after approval':20}};
 const html=executiveDashboard(data,{from:data.from,to:data.to},'ready');
 assert.match(html,/กราฟแท่งเปรียบเทียบงาน Artwork และ Export รายเดือน/);
 assert.match(html,/Oct 2026 · งาน 37/);
 assert.match(html,/stroke-dasharray="53 47"/);
 assert.match(html,/>53%<\/text>/);
 assert.match(html,/ไม่พบอนุมัติในช่วง/);
 assert.match(html,/Production mix/);
 assert.match(html,/Team workload comparison/);
 assert.match(html,/Month|Monthly workload/);
 assert.match(html,/DEMO MODE/);
 assert.match(html,/Demo|DEMO/);
});
test('empty/unavailable report has no chart bars or fabricated values',()=>{
 const html=executiveDashboard(null,reportDates(),'error','offline');
 assert.doesNotMatch(html,/class="exec-month-svg"/);
 assert.doesNotMatch(html,/class="exec-ring-point"/);
 assert.match(html,/ยังไม่สามารถโหลดข้อมูลกลางได้/);
});
